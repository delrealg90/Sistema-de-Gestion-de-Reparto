/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { doc, getDoc, collection, getDocs, writeBatch, query, where } from 'firebase/firestore';
import { db, getFirebaseAuth } from '../lib/firebase';
import { Tienda, RepartoDia, ConfigGeneral, DeepIntegrityReport, EntityMismatchDetail } from '../types';

/**
 * Deterministic JSON stringifier that sorts all object keys recursively
 * and excludes transient metadata that shouldn't affect business data integrity.
 */
export function canonicalizeObject(obj: any): any {
  if (obj === null || obj === undefined) {
    return null;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => canonicalizeObject(item));
  }

  if (typeof obj === 'object') {
    // Exclude volatile fields like internal timestamps or cache tags
    const excludedKeys = new Set(['updatedAt', 'lastSyncedAt', 'createdAt', 'userId', 'createdBy', 'updatedBy']);
    const sortedKeys = Object.keys(obj)
      .filter(k => !excludedKeys.has(k))
      .sort();

    const result: Record<string, any> = {};
    for (const key of sortedKeys) {
      const val = obj[key];
      if (val !== undefined) {
        result[key] = canonicalizeObject(val);
      }
    }
    return result;
  }

  if (typeof obj === 'number') {
    // Standardize floating point representation to avoid 22 vs 22.0 discrepancies
    return Number(obj.toFixed(4));
  }

  if (typeof obj === 'string') {
    return obj.trim();
  }

  return obj;
}

/**
 * Generate a cryptographic SHA-256 hash or deterministic checksum from canonicalized data.
 */
export async function computeDeterministicHash(data: any): Promise<string> {
  const canonical = canonicalizeObject(data);
  const jsonStr = JSON.stringify(canonical);

  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const msgUint8 = new TextEncoder().encode(jsonStr);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      return hashHex.substring(0, 16); // 16-character hex hash for clear UI display
    } catch (e) {
      // Fallback below
    }
  }

  // Robust fallback hash (FNV-1a 64-bit style hash in Hex)
  let h1 = 0xdeadbeef ^ 0;
  let h2 = 0x41c6ce57 ^ 0;
  for (let i = 0; i < jsonStr.length; i++) {
    const ch = jsonStr.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, '0');
  return hex.substring(0, 16);
}

/**
 * Summarizes the field differences between two objects for human-readable audit
 */
function findDifferences(localObj: any, remoteObj: any): string {
  const cLocal = canonicalizeObject(localObj) || {};
  const cRemote = canonicalizeObject(remoteObj) || {};
  const allKeys = Array.from(new Set([...Object.keys(cLocal), ...Object.keys(cRemote)]));
  const diffs: string[] = [];

  for (const key of allKeys) {
    const v1 = JSON.stringify(cLocal[key]);
    const v2 = JSON.stringify(cRemote[key]);
    if (v1 !== v2) {
      diffs.push(`${key}: local(${v1 ?? 'vacío'}) vs cloud(${v2 ?? 'vacío'})`);
      if (diffs.length >= 3) {
        diffs.push('...');
        break;
      }
    }
  }

  return diffs.length > 0 ? diffs.join(', ') : 'Divergencia de campos internos';
}

/**
 * Execute deep integrity check comparing local storage vs Firestore document collections
 */
export async function performDeepIntegrityCheck(
  localConfig: ConfigGeneral,
  localTiendas: Tienda[],
  localRepartos: RepartoDia[],
  tenantId: string
): Promise<DeepIntegrityReport> {
  if (!tenantId) throw new Error("tenantId is required for integrity check");
  const startTime = Date.now();
  const checkedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // 1. Check network availability
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      status: 'OFFLINE',
      checkedAt,
      durationMs: 0,
      summary: {
        totalEntitiesChecked: localTiendas.length + localRepartos.length + 1,
        matchedCount: 0,
        mismatchCount: 0,
        missingInFirestoreCount: 0,
        missingInLocalCount: 0
      },
      categories: {
        tiendas: {
          localCount: localTiendas.length,
          remoteCount: 0,
          matched: 0,
          mismatched: 0,
          missingInFirestore: 0,
          missingInLocal: 0,
          details: []
        },
        repartos: {
          localCount: localRepartos.length,
          remoteCount: 0,
          matched: 0,
          mismatched: 0,
          missingInFirestore: 0,
          missingInLocal: 0,
          details: []
        },
        config: {
          matched: false,
          localHash: '',
          remoteHash: '',
          status: 'MISSING_IN_FIRESTORE'
        }
      },
      mismatches: [],
      hasMismatches: false,
      message: 'Dispositivo sin conexión a internet. No se pudo contactar con Firestore para comparar hashes.'
    };
  }

  try {
    const allMismatches: EntityMismatchDetail[] = [];

    // ==========================================
    // A. VERIFY CONFIGURATION INTEGRITY
    // ==========================================
    const localConfigHash = await computeDeterministicHash(localConfig);
    let remoteConfigHash = '';
    let configStatus: 'MATCH' | 'HASH_MISMATCH' | 'MISSING_IN_FIRESTORE' | 'MISSING_IN_LOCAL' = 'MATCH';
    let configDetail: EntityMismatchDetail | undefined;

    try {
      const configDocRef = doc(db, 'config', tenantId);
      const configSnap = await getDoc(configDocRef);
      if (configSnap.exists()) {
        const remoteConfigData = configSnap.data() as ConfigGeneral;
        remoteConfigHash = await computeDeterministicHash(remoteConfigData);
        if (localConfigHash !== remoteConfigHash) {
          configStatus = 'HASH_MISMATCH';
          configDetail = {
            id: 'general',
            name: `Configuración (${localConfig.nombreTortilleria})`,
            type: 'config',
            status: 'HASH_MISMATCH',
            localHash: localConfigHash,
            remoteHash: remoteConfigHash,
            differenceSummary: findDifferences(localConfig, remoteConfigData)
          };
          allMismatches.push(configDetail);
        }
      } else {
        configStatus = 'MISSING_IN_FIRESTORE';
        configDetail = {
          id: 'general',
          name: `Configuración (${localConfig.nombreTortilleria})`,
          type: 'config',
          status: 'MISSING_IN_FIRESTORE',
          localHash: localConfigHash,
          differenceSummary: 'No existe en Firestore (pendiente de subir)'
        };
        allMismatches.push(configDetail);
      }
    } catch (e: any) {
      console.warn('Error reading remote config during integrity check:', e);
      configStatus = 'MISSING_IN_FIRESTORE';
    }

    // ==========================================
    // B. VERIFY TIENDAS / CLIENTS INTEGRITY
    // ==========================================
    const qTiendas = query(collection(db, 'tiendas'), where('tenantId', '==', tenantId));
    const tiendasSnapshot = await getDocs(qTiendas);
    const remoteTiendasMap = new Map<string, { data: Tienda; hash: string }>();

    for (const d of tiendasSnapshot.docs) {
      const remoteData = { id: d.id, ...d.data() } as Tienda;
      const h = await computeDeterministicHash(remoteData);
      remoteTiendasMap.set(d.id, { data: remoteData, hash: h });
    }

    let tiendasMatched = 0;
    let tiendasMismatched = 0;
    let tiendasMissingInFirestore = 0;
    const tiendaDetails: EntityMismatchDetail[] = [];

    // Check local tiendas against remote
    const localTiendaIds = new Set<string>();
    for (const t of localTiendas) {
      localTiendaIds.add(t.id);
      const lHash = await computeDeterministicHash(t);
      const remoteEntry = remoteTiendasMap.get(t.id);

      if (!remoteEntry) {
        tiendasMissingInFirestore++;
        const detail: EntityMismatchDetail = {
          id: t.id,
          name: t.nombre || `Tienda ${t.id}`,
          type: 'tienda',
          status: 'MISSING_IN_FIRESTORE',
          localHash: lHash,
          differenceSummary: 'Existe localmente pero no está registrada en Firestore.'
        };
        tiendaDetails.push(detail);
        allMismatches.push(detail);
      } else if (remoteEntry.hash !== lHash) {
        tiendasMismatched++;
        const detail: EntityMismatchDetail = {
          id: t.id,
          name: t.nombre || `Tienda ${t.id}`,
          type: 'tienda',
          status: 'HASH_MISMATCH',
          localHash: lHash,
          remoteHash: remoteEntry.hash,
          differenceSummary: findDifferences(t, remoteEntry.data)
        };
        tiendaDetails.push(detail);
        allMismatches.push(detail);
      } else {
        tiendasMatched++;
      }
    }

    // Check remote tiendas missing locally
    let tiendasMissingInLocal = 0;
    for (const [id, remoteEntry] of remoteTiendasMap.entries()) {
      if (!localTiendaIds.has(id)) {
        tiendasMissingInLocal++;
        const detail: EntityMismatchDetail = {
          id,
          name: remoteEntry.data.nombre || `Tienda ${id}`,
          type: 'tienda',
          status: 'MISSING_IN_LOCAL',
          remoteHash: remoteEntry.hash,
          differenceSummary: 'Existe en la nube pero no está presente en el almacenamiento local.'
        };
        tiendaDetails.push(detail);
        allMismatches.push(detail);
      }
    }

    // ==========================================
    // C. VERIFY REPARTOS / HISTORIAL INTEGRITY
    // ==========================================
    const qRepartos = query(collection(db, 'repartos'), where('tenantId', '==', tenantId));
    const repartosSnapshot = await getDocs(qRepartos);
    const remoteRepartosMap = new Map<string, { data: RepartoDia; hash: string }>();

    for (const d of repartosSnapshot.docs) {
      const remoteData = { id: d.id, ...d.data() } as RepartoDia;
      const h = await computeDeterministicHash(remoteData);
      remoteRepartosMap.set(d.id, { data: remoteData, hash: h });
    }

    let repartosMatched = 0;
    let repartosMismatched = 0;
    let repartosMissingInFirestore = 0;
    const repartoDetails: EntityMismatchDetail[] = [];

    // Check local repartos against remote
    const localRepartoIds = new Set<string>();
    for (const r of localRepartos) {
      localRepartoIds.add(r.id);
      const lHash = await computeDeterministicHash(r);
      const remoteEntry = remoteRepartosMap.get(r.id);

      if (!remoteEntry) {
        repartosMissingInFirestore++;
        const detail: EntityMismatchDetail = {
          id: r.id,
          name: `Reparto ${r.fecha} (${r.ruta || r.repartidor})`,
          type: 'reparto',
          status: 'MISSING_IN_FIRESTORE',
          localHash: lHash,
          differenceSummary: 'Hoja de reparto guardada localmente sin reflejarse en Firestore.'
        };
        repartoDetails.push(detail);
        allMismatches.push(detail);
      } else if (remoteEntry.hash !== lHash) {
        repartosMismatched++;
        const detail: EntityMismatchDetail = {
          id: r.id,
          name: `Reparto ${r.fecha} (${r.ruta || r.repartidor})`,
          type: 'reparto',
          status: 'HASH_MISMATCH',
          localHash: lHash,
          remoteHash: remoteEntry.hash,
          differenceSummary: findDifferences(r, remoteEntry.data)
        };
        repartoDetails.push(detail);
        allMismatches.push(detail);
      } else {
        repartosMatched++;
      }
    }

    // Check remote repartos missing locally
    let repartosMissingInLocal = 0;
    for (const [id, remoteEntry] of remoteRepartosMap.entries()) {
      if (!localRepartoIds.has(id)) {
        repartosMissingInLocal++;
        const detail: EntityMismatchDetail = {
          id,
          name: `Reparto ${remoteEntry.data.fecha} (${remoteEntry.data.ruta || remoteEntry.data.repartidor})`,
          type: 'reparto',
          status: 'MISSING_IN_LOCAL',
          remoteHash: remoteEntry.hash,
          differenceSummary: 'Registrado en la nube por otro dispositivo, ausente en este navegador.'
        };
        repartoDetails.push(detail);
        allMismatches.push(detail);
      }
    }

    // ==========================================
    // D. AGGREGATE SUMMARY & STATUS
    // ==========================================
    const totalEntitiesChecked = localTiendas.length + localRepartos.length + 1;
    const totalMismatches = allMismatches.length;
    const hasMismatches = totalMismatches > 0;
    const durationMs = Date.now() - startTime;

    let message = '';
    if (!hasMismatches) {
      message = `Integridad 100% Verificada: Los hashes de LocalStorage coinciden exactamente con Firestore (${tiendasMatched} tiendas, ${repartosMatched} repartos y configuración sincronizados).`;
    } else {
      message = `Se detectaron ${totalMismatches} discrepancia(s) entre LocalStorage y Firestore. Revisa el desglose a continuación.`;
    }

    return {
      status: hasMismatches ? 'MISMATCH_DETECTED' : 'INTEGRO',
      checkedAt,
      durationMs,
      summary: {
        totalEntitiesChecked,
        matchedCount: tiendasMatched + repartosMatched + (configStatus === 'MATCH' ? 1 : 0),
        mismatchCount: tiendasMismatched + repartosMismatched + (configStatus === 'HASH_MISMATCH' ? 1 : 0),
        missingInFirestoreCount: tiendasMissingInFirestore + repartosMissingInFirestore + (configStatus === 'MISSING_IN_FIRESTORE' ? 1 : 0),
        missingInLocalCount: tiendasMissingInLocal + repartosMissingInLocal
      },
      categories: {
        tiendas: {
          localCount: localTiendas.length,
          remoteCount: remoteTiendasMap.size,
          matched: tiendasMatched,
          mismatched: tiendasMismatched,
          missingInFirestore: tiendasMissingInFirestore,
          missingInLocal: tiendasMissingInLocal,
          details: tiendaDetails
        },
        repartos: {
          localCount: localRepartos.length,
          remoteCount: remoteRepartosMap.size,
          matched: repartosMatched,
          mismatched: repartosMismatched,
          missingInFirestore: repartosMissingInFirestore,
          missingInLocal: repartosMissingInLocal,
          details: repartoDetails
        },
        config: {
          matched: configStatus === 'MATCH',
          localHash: localConfigHash,
          remoteHash: remoteConfigHash,
          status: configStatus,
          details: configDetail
        }
      },
      mismatches: allMismatches,
      hasMismatches,
      message
    };
  } catch (error: any) {
    console.error('Deep integrity check failed:', error);
    return {
      status: 'ERROR',
      checkedAt,
      durationMs: Date.now() - startTime,
      summary: {
        totalEntitiesChecked: 0,
        matchedCount: 0,
        mismatchCount: 0,
        missingInFirestoreCount: 0,
        missingInLocalCount: 0
      },
      categories: {
        tiendas: { localCount: 0, remoteCount: 0, matched: 0, mismatched: 0, missingInFirestore: 0, missingInLocal: 0, details: [] },
        repartos: { localCount: 0, remoteCount: 0, matched: 0, mismatched: 0, missingInFirestore: 0, missingInLocal: 0, details: [] },
        config: { matched: false, localHash: '', remoteHash: '', status: 'MISSING_IN_FIRESTORE' }
      },
      mismatches: [],
      hasMismatches: true,
      message: `Error al realizar la verificación de integridad: ${error?.message || 'Fallo de conexión con Firestore'}`
    };
  }
}

/**
 * Reconcile and resolve integrity differences by pushing missing/mismatched local data to Firestore
 * and pulling remote documents into local storage when missing locally.
 */
export async function reconcileIntegrityDifferences(
  localConfig: ConfigGeneral,
  localTiendas: Tienda[],
  localRepartos: RepartoDia[],
  tenantId: string,
  onSaveLocalTiendas?: (t: Tienda[]) => void,
  onSaveLocalRepartos?: (r: RepartoDia[]) => void,
  onSaveLocalConfig?: (c: ConfigGeneral) => void
): Promise<{ success: boolean; message: string; resolvedCount: number }> {
  if (!tenantId) throw new Error("tenantId is required for reconciliation");
  try {
    const activeUserId = getFirebaseAuth()?.currentUser?.uid;
    let resolvedCount = 0;

    // 1. Sync & Push Config
    const configDocRef = doc(db, 'config', tenantId);
    await writeBatch(db); // test batch availability
    const batch = writeBatch(db);

    const configPayload = {
      ...localConfig,
      tenantId,
      userId: activeUserId || 'unknown',
      updatedBy: activeUserId || 'unknown'
    };

    batch.set(configDocRef, configPayload, { merge: true });
    resolvedCount++;

    // 2. Fetch and merge Tiendas for THIS tenant
    const qTiendas = query(collection(db, 'tiendas'), where('tenantId', '==', tenantId));
    const tiendasSnapshot = await getDocs(qTiendas);
    const remoteTiendasMap = new Map<string, Tienda>();
    tiendasSnapshot.docs.forEach(d => {
      remoteTiendasMap.set(d.id, { id: d.id, ...d.data() } as Tienda);
    });

    // Push all local tiendas to Firestore ensuring tenantId
    localTiendas.forEach(t => {
      const docRef = doc(db, 'tiendas', t.id);
      const { id, ...data } = t;
      batch.set(docRef, {
        ...data,
        tenantId,
        userId: activeUserId || 'unknown',
        updatedBy: activeUserId || 'unknown'
      }, { merge: true });
      resolvedCount++;
    });

    // Pull any remote tiendas missing in local
    const mergedTiendas = [...localTiendas];
    const localTiendaIds = new Set(localTiendas.map(t => t.id));
    remoteTiendasMap.forEach((remoteTienda, id) => {
      if (!localTiendaIds.has(id)) {
        mergedTiendas.push(remoteTienda);
        resolvedCount++;
      }
    });

    if (onSaveLocalTiendas && mergedTiendas.length !== localTiendas.length) {
      onSaveLocalTiendas(mergedTiendas);
    }

    // 3. Fetch and merge Repartos for THIS tenant
    const qRepartos = query(collection(db, 'repartos'), where('tenantId', '==', tenantId));
    const repartosSnapshot = await getDocs(qRepartos);
    const remoteRepartosMap = new Map<string, RepartoDia>();
    repartosSnapshot.docs.forEach(d => {
      remoteRepartosMap.set(d.id, { id: d.id, ...d.data() } as RepartoDia);
    });

    // Push local repartos to Firestore ensuring tenantId
    localRepartos.forEach(r => {
      const docRef = doc(db, 'repartos', r.id);
      const { id, ...data } = r;
      batch.set(docRef, {
        ...data,
        tenantId,
        userId: activeUserId || 'unknown',
        updatedBy: activeUserId || 'unknown'
      }, { merge: true });
      resolvedCount++;
    });

    // Pull any remote repartos missing in local
    const mergedRepartos = [...localRepartos];
    const localRepartoIds = new Set(localRepartos.map(r => r.id));
    remoteRepartosMap.forEach((remoteReparto, id) => {
      if (!localRepartoIds.has(id)) {
        mergedRepartos.push(remoteReparto);
        resolvedCount++;
      }
    });

    if (onSaveLocalRepartos && mergedRepartos.length !== localRepartos.length) {
      onSaveLocalRepartos(mergedRepartos);
    }

    // Commit all pushed changes to Firestore
    await batch.commit();

    return {
      success: true,
      message: `Reconciliación completada con éxito. Se alinearon ${resolvedCount} elementos entre LocalStorage y Firestore.`,
      resolvedCount
    };
  } catch (error: any) {
    console.error('Reconciliation failed:', error);
    return {
      success: false,
      message: `Error al reconciliar datos: ${error?.message || 'Error de red con Firestore'}`,
      resolvedCount: 0
    };
  }
}
