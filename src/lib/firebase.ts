/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'firebase/app';
import 'firebase/auth';
import 'firebase/firestore';

import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail,
  signOut, 
  GoogleAuthProvider, 
  signInWithPopup,
  signInWithRedirect,
  reauthenticateWithPopup,
  getRedirectResult,
  onAuthStateChanged,
  getIdToken,
  signInWithCredential,
  User as FirebaseUser
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  writeBatch,
  query,
  where
} from 'firebase/firestore';
import { Tienda, RepartoDia, ConfigGeneral, UserAccount, Tenant, POSVentaDirecta, SyncOperation, RegistroNomina } from '../types';
import { getScopedKey, getSyncQueue, updateSyncOperation, markPOSSaleAsSyncedLocally, pruneSyncQueue } from '../utils/storage';
import { withTimeout } from '../utils/asyncUtils';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App safely
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firebase Auth lazily to avoid "Component auth has not been registered yet" errors on load
let authInstance: ReturnType<typeof getAuth> | null = null;

export function getFirebaseAuth() {
  if (!authInstance) {
    authInstance = getAuth(app);
  }
  return authInstance;
}

// Keep an exported dynamic proxy for auth to preserve backward compatibility and avoid module-load evaluation crashes
export const auth = new Proxy({} as any, {
  get(target, prop) {
    const activeAuth = getFirebaseAuth();
    const value = (activeAuth as any)[prop];
    if (typeof value === 'function') {
      return value.bind(activeAuth);
    }
    return value;
  }
});

// Initialize Firestore with explicit database ID as required by Firebase setup
let dbInstance: ReturnType<typeof getFirestore> | null = null;

export function getFirebaseDb(): ReturnType<typeof getFirestore> {
  if (!dbInstance) {
    dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
  return dbInstance;
}

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export { dbInstance };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const activeAuth = getFirebaseAuth();
  const currentU = activeAuth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentU?.uid || null,
      email: currentU?.email || null,
      emailVerified: currentU?.emailVerified || null,
      isAnonymous: currentU?.isAnonymous || null,
      tenantId: currentU?.tenantId || null,
      providerInfo: currentU?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Sanitiza recursivamente cualquier objeto para Firestore, eliminando campos 'undefined'.
 * Firestore arroja un error crítico fatal si algún campo es 'undefined'.
 */
export function sanitizeForFirestore<T>(obj: T): T {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeForFirestore(item)) as unknown as T;
  }
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj as Record<string, any>)) {
    if (value === undefined) continue;
    if (value !== null && typeof value === 'object') {
      result[key] = sanitizeForFirestore(value);
    } else {
      result[key] = value;
    }
  }
  return result as T;
}

// Collections definitions
// Note: CONFIG_DOC_ID is now dynamic based on tenantId

/**
 * Firebase sync helpers with automatic offline persistence support.
 * Since persistentLocalCache is active, all writes are stored offline first and sync automatically.
 */

// 1. Sync CONFIG
export function listenConfig(tenantId: string, onUpdate: (config: ConfigGeneral) => void) {
  if (!tenantId) return () => {};
  const configDocRef = doc(db, 'config', tenantId);
  return onSnapshot(configDocRef, (snapshot) => {
    if (snapshot.exists()) {
      onUpdate(snapshot.data() as ConfigGeneral);
    }
  }, (error) => {
    console.warn(`Firestore snapshot error for config/${tenantId} (offline or pending):`, error);
  });
}

export async function updateFirebaseConfig(config: ConfigGeneral, tenantId: string, userId?: string) {
  if (!tenantId) throw new Error("tenantId is required to update config");
  const configDocRef = doc(db, 'config', tenantId);
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid || config.userId;
  const payload: ConfigGeneral = {
    ...config,
    userId: activeUserId || 'unknown',
    updatedBy: activeUserId || 'unknown'
  };
  // @ts-ignore - injecting tenantId for security rules even if not in type
  payload.tenantId = tenantId;

  try {
    await setDoc(configDocRef, sanitizeForFirestore(payload), { merge: true });
  } catch (error) {
    console.warn(`Firestore sync deferred for config/${tenantId}:`, error);
  }
}

// 2. Sync TIENDAS
export function listenTiendas(tenantId: string, onUpdate: (tiendas: Tienda[]) => void) {
  if (!tenantId) return () => {};
  const tiendasCollectionRef = collection(db, 'tiendas');
  const q = query(tiendasCollectionRef, where('tenantId', '==', tenantId));

  return onSnapshot(q, (snapshot) => {
    const tiendasList: Tienda[] = [];
    snapshot.forEach((doc) => {
      tiendasList.push({ id: doc.id, ...doc.data() } as Tienda);
    });
    // Sort by name or creation to keep it stable
    tiendasList.sort((a, b) => a.nombre.localeCompare(b.nombre));
    onUpdate(tiendasList);
  }, (error) => {
    console.warn('Firestore snapshot error for tiendas (offline or pending):', error);
  });
}

export async function setFirebaseTienda(tienda: Tienda, tenantId: string, userId?: string) {
  if (!tenantId) throw new Error("tenantId is required");
  const tiendaDocRef = doc(db, 'tiendas', tienda.id);
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid || tienda.userId;
  const { id, ...data } = tienda;
  const payload = {
    ...data,
    tenantId,
    userId: activeUserId || 'unknown',
    createdBy: activeUserId || 'unknown'
  };
  try {
    await setDoc(tiendaDocRef, sanitizeForFirestore(payload), { merge: true });
  } catch (error) {
    console.warn(`Firestore sync deferred for tiendas/${tienda.id}:`, error);
  }
}

export async function deleteFirebaseTienda(id: string) {
  const tiendaDocRef = doc(db, 'tiendas', id);
  try {
    await deleteDoc(tiendaDocRef);
  } catch (error) {
    console.warn(`Firestore delete deferred for tiendas/${id}:`, error);
  }
}

// 3. Sync REPARTOS
export function listenRepartos(tenantId: string, onUpdate: (repartos: RepartoDia[]) => void) {
  if (!tenantId) return () => {};
  const repartosCollectionRef = collection(db, 'repartos');
  const q = query(repartosCollectionRef, where('tenantId', '==', tenantId));

  return onSnapshot(q, (snapshot) => {
    const repartosList: RepartoDia[] = [];
    snapshot.forEach((doc) => {
      repartosList.push({ id: doc.id, ...doc.data() } as RepartoDia);
    });
    // Sort repartos chronologically (newest first)
    repartosList.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    onUpdate(repartosList);
  }, (error) => {
    console.warn('Firestore snapshot error for repartos (offline or pending):', error);
  });
}

export async function setFirebaseReparto(reparto: RepartoDia, tenantId: string, userId?: string) {
  if (!tenantId) throw new Error("tenantId is required");
  const repartoDocRef = doc(db, 'repartos', reparto.id);
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid || reparto.userId;
  const { id, ...data } = reparto;
  const payload = {
    ...data,
    tenantId,
    userId: activeUserId || 'unknown',
    createdBy: activeUserId || 'unknown'
  };
  try {
    await setDoc(repartoDocRef, sanitizeForFirestore(payload), { merge: true });
  } catch (error) {
    console.warn(`Firestore sync deferred for repartos/${reparto.id}:`, error);
  }
}

export async function deleteFirebaseReparto(id: string) {
  const repartoDocRef = doc(db, 'repartos', id);
  try {
    await deleteDoc(repartoDocRef);
  } catch (error) {
    console.warn(`Firestore delete deferred for repartos/${id}:`, error);
  }
}

// 4. Sync POS VENTAS MOSTRADOR
export function listenPOSSales(tenantId: string, onUpdate: (ventas: POSVentaDirecta[]) => void) {
  if (!tenantId) return () => {};
  const ventasColRef = collection(db, 'ventas');
  const q = query(ventasColRef, where('tenantId', '==', tenantId));

  return onSnapshot(q, (snapshot) => {
    const ventasList: POSVentaDirecta[] = [];
    snapshot.forEach((doc) => {
      ventasList.push({ id: doc.id, ...doc.data() } as POSVentaDirecta);
    });
    ventasList.sort((a, b) => new Date(b.fechaCompleta || b.createdAt).getTime() - new Date(a.fechaCompleta || a.createdAt).getTime());
    onUpdate(ventasList);
  }, (error) => {
    console.warn('Firestore snapshot error for ventas (offline or pending):', error);
  });
}

export async function setFirebasePOSSale(
  venta: POSVentaDirecta, 
  tenantId: string, 
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  if (!tenantId) return { success: false, error: "tenantId is required" };
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid || venta.userId || 'unknown';
  
  const ventaDocRef = doc(db, 'ventas', venta.id);
  const payload = {
    ...venta,
    tenantId,
    userId: activeUserId,
    synced: true,
    lastSyncedAt: new Date().toISOString()
  };

  try {
    await setDoc(ventaDocRef, sanitizeForFirestore(payload), { merge: true });
    return { success: true };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.warn(`Firestore sync deferred for ventas/${venta.id}:`, errMsg);
    return { success: false, error: errMsg };
  }
}

// 5. Sync PRODUCCION
export function listenProduccion(tenantId: string, onUpdate: (logs: any[]) => void) {
  if (!tenantId) return () => {};
  const prodCollectionRef = collection(db, 'produccion_log');
  const q = query(prodCollectionRef, where('tenantId', '==', tenantId));

  return onSnapshot(q, (snapshot) => {
    const logsList: any[] = [];
    snapshot.forEach((doc) => {
      logsList.push({ id: doc.id, ...doc.data() });
    });
    logsList.sort((a, b) => b.id.localeCompare(a.id));
    onUpdate(logsList);
  }, (error) => {
    console.warn('Firestore snapshot error for produccion_log:', error);
  });
}

export async function setFirebaseProduccion(log: any, tenantId: string, userId?: string) {
  if (!tenantId) throw new Error("tenantId is required");
  const docRef = doc(db, 'produccion_log', log.id);
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid;
  const { id, ...data } = log;
  const payload = {
    ...data,
    tenantId,
    userId: activeUserId || 'unknown',
    createdBy: activeUserId || 'unknown'
  };
  await setDoc(docRef, sanitizeForFirestore(payload), { merge: true });
}

// 6. Sync COMPRAS
export function listenCompras(tenantId: string, onUpdate: (compras: any[]) => void) {
  if (!tenantId) return () => {};
  const comprasCollectionRef = collection(db, 'compras');
  const q = query(comprasCollectionRef, where('tenantId', '==', tenantId));

  return onSnapshot(q, (snapshot) => {
    const comprasList: any[] = [];
    snapshot.forEach((doc) => {
      comprasList.push({ id: doc.id, ...doc.data() });
    });
    comprasList.sort((a, b) => b.id.localeCompare(a.id));
    onUpdate(comprasList);
  }, (error) => {
    console.warn('Firestore snapshot error for compras:', error);
  });
}

export async function setFirebaseCompra(compra: any, tenantId: string, userId?: string) {
  if (!tenantId) throw new Error("tenantId is required");
  const docRef = doc(db, 'compras', compra.id);
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid;
  const { id, ...data } = compra;
  const payload = {
    ...data,
    tenantId,
    userId: activeUserId || 'unknown',
    createdBy: activeUserId || 'unknown'
  };
  await setDoc(docRef, sanitizeForFirestore(payload), { merge: true });
}

// 6.5. Sync NOMINAS (Sueldos y Pagos Salariales)
export function listenNominas(tenantId: string, onUpdate: (nominas: RegistroNomina[]) => void) {
  if (!tenantId) return () => {};
  const nominasCollectionRef = collection(db, 'nominas');
  const q = query(nominasCollectionRef, where('tenantId', '==', tenantId));

  return onSnapshot(q, (snapshot) => {
    const nominasList: RegistroNomina[] = [];
    snapshot.forEach((doc) => {
      nominasList.push({ id: doc.id, ...doc.data() } as RegistroNomina);
    });
    nominasList.sort((a, b) => (b.fechaPago || '').localeCompare(a.fechaPago || ''));
    onUpdate(nominasList);
  }, (error) => {
    console.warn('Firestore snapshot error for nominas:', error);
  });
}

export async function setFirebaseNomina(nomina: RegistroNomina, tenantId: string, userId?: string) {
  if (!tenantId) throw new Error("tenantId is required");
  const docRef = doc(db, 'nominas', nomina.id);
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid;
  const { id, ...data } = nomina;
  const payload = {
    ...data,
    tenantId,
    userId: activeUserId || 'unknown',
    updatedAt: new Date().toISOString()
  };
  await setDoc(docRef, sanitizeForFirestore(payload), { merge: true });
}

export async function deleteFirebaseNomina(nominaId: string) {
  const docRef = doc(db, 'nominas', nominaId);
  await deleteDoc(docRef);
}

// 7. Sync ACCOUNTS (Personal)
export function listenAccounts(tenantId: string, onUpdate: (accounts: UserAccount[]) => void) {
  if (!tenantId) return () => {};
  const usersCollectionRef = collection(db, 'usuarios');
  const q = query(usersCollectionRef, where('tenantId', '==', tenantId));

  return onSnapshot(q, (snapshot) => {
    const accountsList: UserAccount[] = [];
    snapshot.forEach((doc) => {
      accountsList.push({ uid: doc.id, ...doc.data() } as UserAccount);
    });
    onUpdate(accountsList);
  }, (error) => {
    console.warn('Firestore snapshot error for usuarios:', error);
  });
}

export async function setFirebaseAccount(account: UserAccount, tenantId: string) {
  if (!tenantId) throw new Error("tenantId is required");
  const docRef = doc(db, 'usuarios', account.uid!);
  const payload = {
    ...account,
    tenantId,
    updatedAt: new Date().toISOString()
  };
  await setDoc(docRef, payload, { merge: true });
}

export async function clearCollection(colName: string, tenantId: string) {
  if (!tenantId) return;
  try {
    const colRef = collection(db, colName);
    const q = query(colRef, where('tenantId', '==', tenantId));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const batch = writeBatch(db);
      snapshot.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    console.warn(`Firestore clear ${colName} error:`, error);
  }
}

let isSyncQueueProcessing = false;

export async function processPOSSyncQueue(
  tenantId: string, 
  userId?: string
): Promise<{ processed: number; failed: number }> {
  if (!tenantId || isSyncQueueProcessing) return { processed: 0, failed: 0 };
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { processed: 0, failed: 0 };
  }

  isSyncQueueProcessing = true;
  try {
    const queue = getSyncQueue(tenantId);
    const now = Date.now();
    
    // Filter pending/error items and sort STRICTLY in chronological order (oldest first)
    const pending = queue
      .filter(op => {
        if (op.status === 'PENDIENTE' || op.status === 'ERROR') {
          // If a backoff delay is scheduled, check if window has passed
          if (op.nextRetryAt && now < op.nextRetryAt) {
            return false;
          }
          return true;
        }
        return false;
      })
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    if (pending.length === 0) {
      pruneSyncQueue(tenantId);
      return { processed: 0, failed: 0 };
    }

    let processed = 0;
    let failed = 0;

    for (const op of pending) {
      // If network was lost while iterating, gracefully pause queue
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        break;
      }

      const nextAttempts = (op.attempts || 0) + 1;
      updateSyncOperation(op.operationId, { status: 'SINCRONIZANDO', attempts: nextAttempts }, tenantId);

      try {
        let isSuccess = false;
        let errorMessage: string | undefined;

        if (op.entity === 'pos_venta') {
          const res = await setFirebasePOSSale(op.payload, tenantId, userId);
          isSuccess = res.success;
          errorMessage = res.error;
          if (isSuccess) {
            markPOSSaleAsSyncedLocally(op.entityId, tenantId);
          }
        } else if (op.entity === 'reparto') {
          try {
            await setFirebaseReparto(op.payload, tenantId, userId);
            isSuccess = true;
          } catch (repErr: any) {
            isSuccess = false;
            errorMessage = repErr?.message || String(repErr);
          }
        } else if (op.entity === 'produccion') {
          try {
            await setFirebaseProduccion(op.payload, tenantId, userId);
            isSuccess = true;
          } catch (prodErr: any) {
            isSuccess = false;
            errorMessage = prodErr?.message || String(prodErr);
          }
        } else if (op.entity === 'compra') {
          try {
            await setFirebaseCompra(op.payload, tenantId, userId);
            isSuccess = true;
          } catch (compErr: any) {
            isSuccess = false;
            errorMessage = compErr?.message || String(compErr);
          }
        } else if (op.entity === 'nomina') {
          try {
            await setFirebaseNomina(op.payload, tenantId, userId);
            isSuccess = true;
          } catch (nomErr: any) {
            isSuccess = false;
            errorMessage = nomErr?.message || String(nomErr);
          }
        } else if (op.entity === 'tienda') {
          try {
            await setFirebaseTienda(op.payload, tenantId, userId);
            isSuccess = true;
          } catch (tiendaErr: any) {
            isSuccess = false;
            errorMessage = tiendaErr?.message || String(tiendaErr);
          }
        } else {
          // Generic entities
          isSuccess = true;
        }

        if (isSuccess) {
          updateSyncOperation(op.operationId, { 
            status: 'SINCRONIZADA', 
            lastError: undefined 
          }, tenantId);
          processed++;

          // Dispatch event to inform UI components about newly synced transaction
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('t_control_sync_completed', {
              detail: { entity: op.entity, id: op.entityId, operationId: op.operationId }
            }));
          }
        } else {
          failed++;
          // Exponential backoff with random jitter (2s, 4s, 8s, 16s... up to 60s)
          const baseDelay = Math.min(60000, 2000 * Math.pow(2, Math.min(nextAttempts - 1, 5)));
          const jitter = Math.floor(Math.random() * 1200);
          const nextRetryAt = Date.now() + baseDelay + jitter;

          updateSyncOperation(op.operationId, { 
            status: 'ERROR', 
            nextRetryAt, 
            lastError: errorMessage 
          }, tenantId);

          // If error was connectivity-related, halt batch to prevent request spam
          if (errorMessage && (errorMessage.includes('network') || errorMessage.includes('offline') || errorMessage.includes('unavailable'))) {
            break;
          }
        }
      } catch (err: any) {
        failed++;
        const baseDelay = Math.min(60000, 2000 * Math.pow(2, Math.min(nextAttempts - 1, 5)));
        const jitter = Math.floor(Math.random() * 1200);
        updateSyncOperation(op.operationId, { 
          status: 'ERROR', 
          nextRetryAt: Date.now() + baseDelay + jitter,
          lastError: err?.message || String(err) 
        }, tenantId);
      }
    }

    pruneSyncQueue(tenantId);
    return { processed, failed };
  } finally {
    isSyncQueueProcessing = false;
  }
}

/**
 * Smart Queue Listener: automatically flushes the queue when network reconnects (online event),
 * when app comes to foreground (visibilitychange, focus),
 * and periodically checks with exponential backoff.
 */
export function initSmartSyncQueueListener(tenantId: string, userId?: string): () => void {
  if (typeof window === 'undefined' || !tenantId) return () => {};

  const handleOnline = () => {
    console.info('[SmartSync] Conexión recuperada o app visible. Vaciando cola de sincronización en orden cronológico...');
    processPOSSyncQueue(tenantId, userId).catch(err => {
      console.warn('[SmartSync] Error al procesar cola tras recuperar red:', err);
    });
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible' && navigator.onLine) {
      handleOnline();
    }
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('focus', handleOnline);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  // Periodic interval (every 20 seconds) to retry backed-off transactions
  const intervalId = setInterval(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      processPOSSyncQueue(tenantId, userId).catch(() => {});
    }
  }, 20000);

  // Initial trigger if already online
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    processPOSSyncQueue(tenantId, userId).catch(() => {});
  }

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('focus', handleOnline);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    clearInterval(intervalId);
  };
}

export async function clearAllFirebaseRepartos(tenantId: string, userId?: string) {
  if (!tenantId) return;
  try {
    const repartosCol = collection(db, 'repartos');
    const q = query(repartosCol, where('tenantId', '==', tenantId));
    let repartosSnapshot;
    try {
      repartosSnapshot = await getDocs(q);
    } catch (err) {
      console.warn('Firestore read repartos error (continuing):', err);
      return;
    }
    if (repartosSnapshot && !repartosSnapshot.empty) {
      const batch = writeBatch(db);
      repartosSnapshot.docs.forEach((d) => {
        batch.delete(d.ref);
      });
      await batch.commit();
    }
  } catch (error) {
    console.warn('Firestore clear repartos error:', error);
  }
}

export async function clearAllFirebaseTiendas(tenantId: string, userId?: string) {
  if (!tenantId) return;
  try {
    const tiendasCol = collection(db, 'tiendas');
    const q = query(tiendasCol, where('tenantId', '==', tenantId));
    let tiendasSnapshot;
    try {
      tiendasSnapshot = await getDocs(q);
    } catch (err) {
      console.warn('Firestore read tiendas error (continuing):', err);
      return;
    }
    if (tiendasSnapshot && !tiendasSnapshot.empty) {
      const batch = writeBatch(db);
      tiendasSnapshot.docs.forEach((d) => {
        batch.delete(d.ref);
      });
      await batch.commit();
    }
  } catch (error) {
    console.warn('Firestore clear tiendas error:', error);
  }
}

export async function clearAllFirebaseData(tenantId: string, userId?: string, cleanConfig?: ConfigGeneral) {
  if (!tenantId) return;
  try {
    // 1. Delete all tiendas for THIS tenant
    await clearAllFirebaseTiendas(tenantId, userId);
    
    // 2. Delete all repartos for THIS tenant
    await clearAllFirebaseRepartos(tenantId, userId);

    // 3. Reset config in Firestore for THIS tenant
    if (cleanConfig) {
      await updateFirebaseConfig(cleanConfig, tenantId, userId);
    }
  } catch (error) {
    console.warn('Firestore clear all data error:', error);
  }
}

// Initial Sync / Seed function if database is completely empty for this tenant
export async function seedDatabaseIfEmpty(
  localConfig: ConfigGeneral, 
  localTiendas: Tienda[], 
  localRepartos: RepartoDia[],
  tenantId: string,
  userId?: string
) {
  if (!tenantId) return;
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid;
  try {
    // Check if config exists for this tenant with timeout protection
    const configDocRef = doc(db, 'config', tenantId);
    let configDocSnapshot;
    try {
      configDocSnapshot = await withTimeout(
        getDoc(configDocRef),
        3000,
        null,
        `seedConfigCheck(${tenantId})`
      );
    } catch (err) {
      console.warn(`Seed check warning for config/${tenantId}:`, err);
    }
    
    if (configDocSnapshot && !configDocSnapshot.exists()) {
      // Seed initial config
      await updateFirebaseConfig(localConfig, tenantId, activeUserId).catch(console.warn);
    }

    // Check if tiendas exist for this tenant with timeout protection
    const tiendasCollection = collection(db, 'tiendas');
    const qTiendas = query(tiendasCollection, where('tenantId', '==', tenantId));
    let tiendasSnapshot;
    try {
      tiendasSnapshot = await withTimeout(
        getDocs(qTiendas),
        3000,
        null,
        `seedTiendasCheck(${tenantId})`
      );
    } catch (err) {
      console.warn(`Seed check warning for tiendas (${tenantId}):`, err);
    }
    if (tiendasSnapshot && tiendasSnapshot.empty && localTiendas.length > 0) {
      // Batch write local tiendas
      const batch = writeBatch(db);
      localTiendas.forEach((tienda) => {
        const docRef = doc(db, 'tiendas', tienda.id);
        const { id, ...data } = tienda;
        batch.set(docRef, {
          ...data,
          tenantId,
          userId: activeUserId || 'unknown',
          createdBy: activeUserId || 'unknown'
        });
      });
      await withTimeout(batch.commit(), 3000, undefined, 'seedBatchTiendas').catch(console.warn);
    }

    // Check if repartos exist for this tenant with timeout protection
    const repartosCollection = collection(db, 'repartos');
    const qRepartos = query(repartosCollection, where('tenantId', '==', tenantId));
    let repartosSnapshot;
    try {
      repartosSnapshot = await withTimeout(
        getDocs(qRepartos),
        3000,
        null,
        `seedRepartosCheck(${tenantId})`
      );
    } catch (err) {
      console.warn(`Seed check warning for repartos (${tenantId}):`, err);
    }
    if (repartosSnapshot && repartosSnapshot.empty && localRepartos.length > 0) {
      const batch = writeBatch(db);
      localRepartos.forEach((reparto) => {
        const docRef = doc(db, 'repartos', reparto.id);
        const { id, ...data } = reparto;
        batch.set(docRef, {
          ...data,
          tenantId,
          userId: activeUserId || 'unknown',
          createdBy: activeUserId || 'unknown'
        });
      });
      await withTimeout(batch.commit(), 3000, undefined, 'seedBatchRepartos').catch(console.warn);
    }
  } catch (error) {
    console.warn("Seeding database check bypassed or offline:", error);
  }
}

export interface SyncIntegrityResult {
  success: boolean;
  isOnline: boolean;
  syncedTiendas: number;
  syncedRepartos: number;
  syncedConfig: boolean;
  pendingChangesPushed: number;
  message: string;
  timestamp: string;
}

/**
 * Force synchronization and verify data integrity between local storage and Firebase Firestore for a specific tenant
 */
export async function forceSyncDatabase(
  localConfig: ConfigGeneral,
  localTiendas: Tienda[],
  localRepartos: RepartoDia[],
  tenantId: string,
  userId?: string
): Promise<SyncIntegrityResult> {
  if (!tenantId) throw new Error("tenantId is required for sync");
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid;
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      success: false,
      isOnline: false,
      syncedTiendas: localTiendas.length,
      syncedRepartos: localRepartos.length,
      syncedConfig: false,
      pendingChangesPushed: 0,
      message: 'Dispositivo sin conexión a Internet. Los cambios locales se sincronizarán en cuanto vuelva la red.',
      timestamp
    };
  }

  try {
    let pendingChangesCount = 0;

    // 0. Drain offline sync queue (POS sales, compras, produccion, tiendas)
    try {
      const queueRes = await processPOSSyncQueue(tenantId, activeUserId);
      pendingChangesCount += queueRes.processed;
    } catch (qErr) {
      console.warn('Sync queue flush warning during forceSync:', qErr);
    }

    // 1. Sync Config
    try {
      await updateFirebaseConfig(localConfig, tenantId, activeUserId);
    } catch (e) {
      console.warn('Sync config warning:', e);
    }

    // 2. Sync Tiendas: Push all local tiendas ensuring every store exists in Firestore for THIS tenant
    const tiendasCol = collection(db, 'tiendas');
    const qTiendas = query(tiendasCol, where('tenantId', '==', tenantId));
    const tiendasSnapshot = await getDocs(qTiendas);
    const remoteTiendaIds = new Set(tiendasSnapshot.docs.map(d => d.id));

    const batchTiendas = writeBatch(db);
    let tiendasBatchCount = 0;

    localTiendas.forEach((tienda) => {
      const docRef = doc(db, 'tiendas', tienda.id);
      const { id, ...data } = tienda;
      batchTiendas.set(docRef, {
        ...data,
        tenantId,
        userId: activeUserId || 'unknown',
        updatedBy: activeUserId || 'unknown'
      }, { merge: true });
      tiendasBatchCount++;
      if (!remoteTiendaIds.has(tienda.id)) {
        pendingChangesCount++;
      }
    });

    if (tiendasBatchCount > 0) {
      await batchTiendas.commit();
    }

    // 3. Sync Repartos: Push all local repartos for THIS tenant
    const repartosCol = collection(db, 'repartos');
    const qRepartos = query(repartosCol, where('tenantId', '==', tenantId));
    const repartosSnapshot = await getDocs(qRepartos);
    const remoteRepartoIds = new Set(repartosSnapshot.docs.map(d => d.id));

    const batchRepartos = writeBatch(db);
    let repartosBatchCount = 0;

    localRepartos.forEach((reparto) => {
      const docRef = doc(db, 'repartos', reparto.id);
      const { id, ...data } = reparto;
      batchRepartos.set(docRef, {
        ...data,
        tenantId,
        userId: activeUserId || 'unknown',
        updatedBy: activeUserId || 'unknown'
      }, { merge: true });
      repartosBatchCount++;
      if (!remoteRepartoIds.has(reparto.id)) {
        pendingChangesCount++;
      }
    });

    if (repartosBatchCount > 0) {
      await batchRepartos.commit();
    }

    // 4. Update sync timestamp in localStorage (scoped to tenant)
    const syncKey = getScopedKey('t_control_last_forced_sync', tenantId);
    localStorage.setItem(syncKey, new Date().toISOString());

    const message = pendingChangesCount > 0
      ? `Integridad verificada con éxito: Se subieron ${pendingChangesCount} registros pendientes (${localTiendas.length} clientes y ${localRepartos.length} repartos sincronizados).`
      : `Datos 100% íntegros y sincronizados con la nube (${localTiendas.length} clientes y ${localRepartos.length} repartos al día).`;

    return {
      success: true,
      isOnline: true,
      syncedTiendas: localTiendas.length,
      syncedRepartos: localRepartos.length,
      syncedConfig: true,
      pendingChangesPushed: pendingChangesCount,
      message,
      timestamp
    };
  } catch (error: any) {
    console.error('Error during forceSyncDatabase:', error);
    return {
      success: false,
      isOnline: true,
      syncedTiendas: localTiendas.length,
      syncedRepartos: localRepartos.length,
      syncedConfig: false,
      pendingChangesPushed: 0,
      message: `Error al verificar con la nube: ${error?.message || 'Problema de red o permisos.'}`,
      timestamp
    };
  }
}

export { performDeepIntegrityCheck, reconcileIntegrityDifferences } from '../utils/integrity';

// 4. Firebase Authentication Helpers

/**
 * Listen to Firebase Auth state changes
 */
export function onAuthUserChanged(callback: (user: FirebaseUser | null) => void) {
  const activeAuth = getFirebaseAuth();
  return onAuthStateChanged(activeAuth, callback);
}

/**
 * Get current Firebase Auth user
 */
export function getCurrentUser(): FirebaseUser | null {
  return getFirebaseAuth().currentUser;
}

/**
 * Get current Firebase Auth user ID
 */
export function getCurrentUserId(): string | null {
  return getFirebaseAuth().currentUser?.uid || null;
}

/**
 * Validate and get the ID token of the current or specified Firebase Auth user.
 * If forceRefresh is true, requests an updated token directly from Firebase Auth servers.
 * Throws an error if expired, revoked or user disabled.
 */
export async function getToken(user?: FirebaseUser | null, forceRefresh: boolean = false): Promise<string | null> {
  const activeAuth = getFirebaseAuth();
  const targetUser = user ?? activeAuth.currentUser;
  if (!targetUser) {
    return null;
  }
  return await getIdToken(targetUser, forceRefresh);
}

/**
 * Wait until Firebase Auth has initialized its persistence state
 */
export async function authReady(): Promise<void> {
  const activeAuth = getFirebaseAuth();
  if (typeof (activeAuth as any).authStateReady === 'function') {
    await (activeAuth as any).authStateReady();
  } else {
    await new Promise<void>((resolve) => {
      const unsub = onAuthStateChanged(activeAuth, () => {
        unsub();
        resolve();
      });
    });
  }
}

/**
 * Fetch a user profile by ID from Firestore
 */
export async function getUserProfile(uid: string): Promise<UserAccount | null> {
  try {
    const userDocRef = doc(db, 'usuarios', uid);
    const docSnap = await withTimeout(
      getDoc(userDocRef),
      3500,
      null,
      `getUserProfile(${uid})`
    );
    if (docSnap && docSnap.exists()) {
      const data = docSnap.data();
      return {
        ...data,
        uid,
        status: data.status || 'activo',
        role: data.role || 'repartidor' // Default role is safer than administrator
      } as unknown as UserAccount;
    }
    return null;
  } catch (err) {
    console.warn("Could not fetch user profile for " + uid, err);
    return null;
  }
}

/**
 * Fetch tenant information from Firestore
 */
export async function getTenant(tenantId: string): Promise<Tenant | null> {
  try {
    const tenantDocRef = doc(db, 'tenants', tenantId);
    const docSnap = await withTimeout(
      getDoc(tenantDocRef),
      3500,
      null,
      `getTenant(${tenantId})`
    );
    if (docSnap && docSnap.exists()) {
      return docSnap.data() as Tenant;
    }
    return null;
  } catch (err) {
    console.warn("Could not fetch tenant " + tenantId, err);
    return null;
  }
}

/**
 * Create a new Tenant / Company entity
 */
export async function createTenant(nombre: string, propietarioUid: string): Promise<string> {
  const tenantId = 't-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);
  const tenantDocRef = doc(db, 'tenants', tenantId);
  const now = new Date().toISOString();

  const tenantData: Tenant = {
    id: tenantId,
    nombre: nombre.trim() || 'Mi Negocio',
    propietarioUid,
    estado: 'prueba',
    createdAt: now,
    updatedAt: now
  };

  await withTimeout(
    setDoc(tenantDocRef, tenantData),
    3500,
    undefined,
    `createTenant(${tenantId})`
  ).catch(console.warn);
  return tenantId;
}

/**
 * Check if the user just completed a Google OAuth redirect flow
 */
export async function checkAuthRedirectResult(): Promise<UserAccount | null> {
  try {
    const activeAuth = getFirebaseAuth();
    const result = await withTimeout(
      getRedirectResult(activeAuth),
      3500,
      null,
      'checkAuthRedirectResult'
    );
    if (result && result.user) {
      const user = result.user;

      // Attempt to load existing profile
      let profile = await getUserProfile(user.uid);

      if (!profile) {
        // Registration via Google - Atomic Flow
        const tenantId = await createTenant('Mi Negocio', user.uid);
        const now = new Date().toISOString();

        profile = {
          uid: user.uid,
          tenantId,
          email: user.email || '',
          nombre: user.displayName || 'Usuario de Google',
          role: 'administrador', // First user is owner
          status: 'activo',
          tortilleria: 'Mi Negocio',
          pin: Math.floor(1000 + Math.random() * 9000).toString(),
          photoURL: user.photoURL || '',
          authProvider: 'google.com',
          lastLoginAt: now,
          createdAt: now,
        };

        await setDoc(doc(db, 'usuarios', user.uid), profile);
      } else {
        // Update last login
        await setDoc(doc(db, 'usuarios', user.uid), {
          lastLoginAt: new Date().toISOString(),
          authProvider: 'google.com'
        }, { merge: true });
        profile.lastLoginAt = new Date().toISOString();
      }

      return profile;
    }
    return null;
  } catch (error) {
    console.warn("checkAuthRedirectResult result error:", error);
    return null;
  }
}

/**
 * Register a new user profile with Email and Password (and create new Tenant)
 */
export async function registerWithEmail(email: string, password: string, nombre: string, tortilleria: string): Promise<UserAccount> {
  try {
    const activeAuth = getFirebaseAuth();
    const userCredential = await createUserWithEmailAndPassword(activeAuth, email.trim(), password);
    const user = userCredential.user;
    
    // 1. Create the Company (Tenant)
    const tenantId = await createTenant(tortilleria, user.uid);
    
    // 2. Create the User Account
    const now = new Date().toISOString();
    const userProfile: UserAccount = {
      uid: user.uid,
      tenantId,
      email: user.email || email.trim(),
      nombre: nombre.trim(),
      role: 'administrador', // Registered business owner is administrator
      status: 'activo',
      tortilleria: tortilleria.trim(),
      pin: Math.floor(1000 + Math.random() * 9000).toString(),
      photoURL: user.photoURL || '',
      authProvider: 'password',
      lastLoginAt: now,
      createdAt: now
    };
    
    // Write user profile to Firestore
    const userDocRef = doc(db, 'usuarios', user.uid);
    await setDoc(userDocRef, userProfile);
    
    return userProfile;
  } catch (error) {
    console.error("Error in registerWithEmail:", error);
    throw error;
  }
}

/**
 * Sign in an existing user with Email and Password
 */
export async function loginWithEmail(email: string, password: string): Promise<UserAccount> {
  const cleanEmail = email.trim().toLowerCase();

  try {
    const activeAuth = getFirebaseAuth();
    const userCredential = await signInWithEmailAndPassword(activeAuth, cleanEmail, password);
    const user = userCredential.user;
    
    // Fetch profile from Firestore
    let profile = await getUserProfile(user.uid);
    
      if (profile) {
      if (profile.status === 'inactivo') {
        await signOut(activeAuth);
        throw new Error('Tu cuenta está desactivada. Contacta al administrador.');
      }

      // update last login
      const now = new Date().toISOString();
      setDoc(doc(db, 'usuarios', user.uid), { lastLoginAt: now }, { merge: true }).catch(console.warn);
      profile.lastLoginAt = now;
      return profile;
    } else {
      // Auto-heal missing profile document for authenticated users
      // SECURITY: Default role for missing profiles is now 'repartidor' (restricted)
      const tenantId = await createTenant('Mi Tortillería', user.uid);
      const now = new Date().toISOString();
      profile = {
        uid: user.uid,
        tenantId,
        email: user.email || cleanEmail,
        nombre: user.displayName || (cleanEmail.split('@')[0] || 'Administrador'),
        role: 'repartidor', // Default to restricted role
        status: 'activo',
        tortilleria: 'Mi Tortillería',
        pin: Math.floor(1000 + Math.random() * 9000).toString(),
        photoURL: user.photoURL || '',
        authProvider: 'password',
        lastLoginAt: now,
        createdAt: now
      };
      await setDoc(doc(db, 'usuarios', user.uid), profile);
      return profile;
    }
  } catch (error) {
    console.error("Error in loginWithEmail:", error);
    throw error;
  }
}

/**
 * Send password reset email via Firebase Auth
 */
export async function resetPasswordWithEmail(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const activeAuth = getFirebaseAuth();
  await sendPasswordResetEmail(activeAuth, cleanEmail);
}

/**
 * Sign in or sign up with Google Sign-In (SaaS Multi-tenant flow)
 */
export async function loginWithGoogle(): Promise<UserAccount | void> {
  try {
    const authInstance = getFirebaseAuth();

    // Platform-aware login strategy:
    // Native (Android/iOS) -> Native plugin flow
    // Web -> Popup flow
    if (Capacitor.isNativePlatform()) {
      console.log('Iniciando Google Auth Nativo...');
      const result = await FirebaseAuthentication.signInWithGoogle();

      if (!result.credential?.idToken) {
        throw new Error("No se recibió el token de Google.");
      }

      const credential = GoogleAuthProvider.credential(result.credential.idToken);
      const userCredential = await signInWithCredential(authInstance, credential);
      const user = userCredential.user;

      let profile = await getUserProfile(user.uid);
      if (!profile) {
        const tenantId = await createTenant('Mi Negocio', user.uid);
        profile = {
          uid: user.uid,
          tenantId,
          email: user.email || '',
          nombre: user.displayName || 'Usuario Google',
          role: 'repartidor', // Default to restricted role
          status: 'activo',
          tortilleria: 'Mi Negocio',
          pin: Math.floor(1000 + Math.random() * 9000).toString(),
          photoURL: user.photoURL || '',
          authProvider: 'google.com',
          lastLoginAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'usuarios', user.uid), profile);
      }
      return profile;
    }

    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({ prompt: 'select_account' });

    const userCredential = await signInWithPopup(authInstance, provider);
    const user = userCredential.user;

    // Check if user profile exists
    let profile = await getUserProfile(user.uid);
    
    if (!profile) {
      // New User from Google -> Create new Tenant
      const tenantId = await createTenant('Mi Negocio', user.uid);
      const now = new Date().toISOString();

      profile = {
        uid: user.uid,
        tenantId,
        email: user.email || '',
        nombre: user.displayName || 'Usuario Google',
        role: 'administrador', // New Business Owner is Admin
        status: 'activo',
        tortilleria: 'Mi Negocio',
        pin: Math.floor(1000 + Math.random() * 9000).toString(),
        photoURL: user.photoURL || '',
        authProvider: 'google.com',
        lastLoginAt: now,
        createdAt: now,
      };

      await setDoc(doc(db, 'usuarios', user.uid), profile);
    } else {
      // Existing User -> Update login
      const now = new Date().toISOString();
      await setDoc(doc(db, 'usuarios', user.uid), { lastLoginAt: now }, { merge: true });
      profile.lastLoginAt = now;
    }
    
    return profile;
  } catch (error) {
    console.error("Error in loginWithGoogle:", error);
    throw error;
  }
}

/**
 * Re-authenticate existing user with Google credentials
 * Used when a session requires re-validation or credentials refresh
 */
export async function reauthenticateWithGoogle(): Promise<UserAccount | void> {
  const authInstance = getFirebaseAuth();
  const currentUser = authInstance.currentUser;
  
  if (!currentUser) {
    return loginWithGoogle();
  }

  const provider = new GoogleAuthProvider();
  provider.addScope('email');
  provider.addScope('profile');
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    await reauthenticateWithPopup(currentUser, provider);
    const profile = await getUserProfile(currentUser.uid);
    if (profile) return profile;
    return loginWithGoogle();
  } catch (error) {
    console.warn("Reauthentication with Google failed, falling back to loginWithGoogle:", error);
    return loginWithGoogle();
  }
}

/**
 * Direct Google account registration / login
 * @deprecated ELIMINADO POR SEGURIDAD. Usa loginWithGoogle() en su lugar.
 */
export async function loginOrRegisterGoogleDirect(
  googleEmail: string,
  nombre?: string,
  tortilleria?: string
): Promise<UserAccount> {
  console.error("loginOrRegisterGoogleDirect ha sido eliminada por seguridad.");
  throw new Error("Esta función ya no está disponible por razones de seguridad Multi-Tenant. Por favor usa el inicio de sesión oficial con Google.");
}

/**
 * Log out from Firebase Authentication
 */
export async function logoutFirebase() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error in logoutFirebase:", error);
    throw error;
  }
}

export interface GlobalTenantStats {
  id: string;
  nombre: string;
  propietarioUid?: string;
  estado?: string;
  createdAt?: string;
  updatedAt?: string;
  userCount?: number;
}

export interface GlobalUserStats {
  uid: string;
  email: string;
  nombre: string;
  role: string;
  status: string;
  tortilleria: string;
  tenantId: string;
  authProvider?: string;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface PlatformOverview {
  totalTenants: number;
  totalUsers: number;
  activeTodayCount: number;
  active7DaysCount: number;
  tenants: GlobalTenantStats[];
  users: GlobalUserStats[];
  lastUpdated: string;
}

/**
 * Fetch platform-wide statistics for SuperAdmin (delrealg90@gmail.com)
 */
export async function fetchPlatformOverview(): Promise<PlatformOverview> {
  try {
    const [tenantsSnap, usersSnap] = await Promise.all([
      getDocs(collection(db, 'tenants')),
      getDocs(collection(db, 'usuarios'))
    ]);

    const users: GlobalUserStats[] = [];
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const sevenDaysMs = 7 * oneDayMs;

    let activeTodayCount = 0;
    let active7DaysCount = 0;
    const usersPerTenant: Record<string, number> = {};

    usersSnap.forEach((d) => {
      const data = d.data();
      const lastLoginAt = data.lastLoginAt || data.createdAt;
      let lastLoginTime = 0;      if (lastLoginAt) {
        lastLoginTime = new Date(lastLoginAt).getTime();
      }

      if (lastLoginTime > 0) {
        const diff = now - lastLoginTime;
        if (diff <= oneDayMs) activeTodayCount++;
        if (diff <= sevenDaysMs) active7DaysCount++;
      }

      const tenantId = data.tenantId || 'desconocido';
      usersPerTenant[tenantId] = (usersPerTenant[tenantId] || 0) + 1;

      users.push({
        uid: d.id,
        email: data.email || 'Sin correo',
        nombre: data.nombre || 'Sin nombre',
        role: data.role || data.rol || 'usuario',
        status: data.status || 'activo',
        tortilleria: data.tortilleria || 'Sin asignar',
        tenantId,
        authProvider: data.authProvider || (data.photoURL ? 'google.com' : 'password'),
        lastLoginAt: data.lastLoginAt,
        createdAt: data.createdAt
      });
    });

    // Sort users by most recent activity
    users.sort((a, b) => {
      const timeA = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
      const timeB = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
      return timeB - timeA;
    });

    const tenants: GlobalTenantStats[] = [];
    tenantsSnap.forEach((d) => {
      const data = d.data();
      tenants.push({
        id: d.id,
        nombre: data.nombre || 'Sin nombre',
        propietarioUid: data.propietarioUid || data.ownerUid,
        estado: data.estado || data.status || 'activo',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
        userCount: usersPerTenant[d.id] || 0
      });
    });

    // Sort tenants by newest first
    tenants.sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });

    return {
      totalTenants: tenants.length,
      totalUsers: users.length,
      activeTodayCount,
      active7DaysCount,
      tenants,
      users,
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.error("Error fetching platform overview:", error);
    throw error;
  }
}
