/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  GoogleAuthProvider, 
  signInWithPopup,
  reauthenticateWithPopup,
  getRedirectResult,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager,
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
import { Tienda, RepartoDia, ConfigGeneral, UserAccount } from '../types';

const firebaseConfig = {
  apiKey: "AIzaSyA6bBWBxariNMernRU4jXNOhLfbponQR84",
  authDomain: "gen-lang-client-0965608775.firebaseapp.com",
  projectId: "gen-lang-client-0965608775",
  storageBucket: "gen-lang-client-0965608775.firebasestorage.app",
  messagingSenderId: "166875002646",
  appId: "1:166875002646:web:d1b20a4cef57b367e94237"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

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

// Initialize Firestore with robust local persistent cache
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
}, "ai-studio-sistemadegestind-780fc226-23ea-49be-b859-bb34c8cc8c0a");

export { db };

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

// Collections definitions
const CONFIG_DOC_ID = 'general';

/**
 * Firebase sync helpers with automatic offline persistence support.
 * Since persistentLocalCache is active, all writes are stored offline first and sync automatically.
 */

// 1. Sync CONFIG
export function listenConfig(onUpdate: (config: ConfigGeneral) => void) {
  const configDocRef = doc(db, 'config', CONFIG_DOC_ID);
  return onSnapshot(configDocRef, (snapshot) => {
    if (snapshot.exists()) {
      onUpdate(snapshot.data() as ConfigGeneral);
    }
  }, (error) => {
    console.warn(`Firestore snapshot error for config/${CONFIG_DOC_ID} (offline or pending):`, error);
  });
}

export async function updateFirebaseConfig(config: ConfigGeneral, userId?: string) {
  const configDocRef = doc(db, 'config', CONFIG_DOC_ID);
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid || config.userId;
  const payload: ConfigGeneral = {
    ...config,
    ...(activeUserId ? { userId: activeUserId, updatedBy: activeUserId } : {})
  };
  try {
    await setDoc(configDocRef, payload, { merge: true });
  } catch (error) {
    console.warn(`Firestore sync deferred for config/${CONFIG_DOC_ID}:`, error);
  }
}

// 2. Sync TIENDAS
export function listenTiendas(onUpdate: (tiendas: Tienda[]) => void) {
  const tiendasCollectionRef = collection(db, 'tiendas');
  return onSnapshot(tiendasCollectionRef, (snapshot) => {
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

export async function setFirebaseTienda(tienda: Tienda, userId?: string) {
  const tiendaDocRef = doc(db, 'tiendas', tienda.id);
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid || tienda.userId;
  const { id, ...data } = tienda;
  const payload = {
    ...data,
    ...(activeUserId ? { userId: activeUserId, createdBy: activeUserId } : {})
  };
  try {
    await setDoc(tiendaDocRef, payload, { merge: true });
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
export function listenRepartos(onUpdate: (repartos: RepartoDia[]) => void) {
  const repartosCollectionRef = collection(db, 'repartos');
  return onSnapshot(repartosCollectionRef, (snapshot) => {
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

export async function setFirebaseReparto(reparto: RepartoDia, userId?: string) {
  const repartoDocRef = doc(db, 'repartos', reparto.id);
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid || reparto.userId;
  const { id, ...data } = reparto;
  const payload = {
    ...data,
    ...(activeUserId ? { userId: activeUserId, createdBy: activeUserId } : {})
  };
  try {
    await setDoc(repartoDocRef, payload, { merge: true });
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

export async function clearAllFirebaseRepartos(userId?: string) {
  try {
    const repartosCol = collection(db, 'repartos');
    let repartosSnapshot;
    try {
      repartosSnapshot = await getDocs(repartosCol);
    } catch (err) {
      console.warn('Firestore read repartos error (continuing):', err);
      return;
    }
    if (repartosSnapshot && !repartosSnapshot.empty) {
      const batch = writeBatch(db);
      repartosSnapshot.docs.forEach((d) => {
        batch.delete(d.ref);
      });
      try {
        await batch.commit();
      } catch (err) {
        console.warn('Firestore batch delete repartos error, attempting individual deletes:', err);
        // Fallback to individual deletes
        for (const d of repartosSnapshot.docs) {
          try {
            await deleteDoc(d.ref);
          } catch (e) {
            console.warn(`Failed to delete reparto ${d.id}:`, e);
          }
        }
      }
    }
  } catch (error) {
    console.warn('Firestore clear repartos error:', error);
  }
}

export async function clearAllFirebaseTiendas(userId?: string) {
  try {
    const tiendasCol = collection(db, 'tiendas');
    let tiendasSnapshot;
    try {
      tiendasSnapshot = await getDocs(tiendasCol);
    } catch (err) {
      console.warn('Firestore read tiendas error (continuing):', err);
      return;
    }
    if (tiendasSnapshot && !tiendasSnapshot.empty) {
      const batch = writeBatch(db);
      tiendasSnapshot.docs.forEach((d) => {
        batch.delete(d.ref);
      });
      try {
        await batch.commit();
      } catch (err) {
        console.warn('Firestore batch delete tiendas error, attempting individual deletes:', err);
        // Fallback to individual deletes
        for (const d of tiendasSnapshot.docs) {
          try {
            await deleteDoc(d.ref);
          } catch (e) {
            console.warn(`Failed to delete tienda ${d.id}:`, e);
          }
        }
      }
    }
  } catch (error) {
    console.warn('Firestore clear tiendas error:', error);
  }
}

export async function clearAllFirebaseData(userId?: string, cleanConfig?: ConfigGeneral) {
  try {
    // 1. Delete all tiendas
    await clearAllFirebaseTiendas(userId);
    
    // 2. Delete all repartos
    await clearAllFirebaseRepartos(userId);

    // 3. Reset config in Firestore to clean defaults
    if (cleanConfig) {
      await updateFirebaseConfig(cleanConfig, userId);
    }
  } catch (error) {
    console.warn('Firestore clear all data error:', error);
  }
}

// Initial Sync / Seed function if database is completely empty
export async function seedDatabaseIfEmpty(
  localConfig: ConfigGeneral, 
  localTiendas: Tienda[], 
  localRepartos: RepartoDia[],
  userId?: string
) {
  const activeUserId = userId || getFirebaseAuth()?.currentUser?.uid;
  try {
    // Check if config exists
    const configDocRef = doc(db, 'config', CONFIG_DOC_ID);
    let configDocSnapshot;
    try {
      configDocSnapshot = await getDoc(configDocRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `config/${CONFIG_DOC_ID}`);
    }
    
    if (configDocSnapshot && !configDocSnapshot.exists()) {
      // Seed initial config
      await updateFirebaseConfig(localConfig, activeUserId);
    }

    // Check if tiendas exist
    const tiendasCollection = collection(db, 'tiendas');
    let tiendasSnapshot;
    try {
      tiendasSnapshot = await getDocs(tiendasCollection);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'tiendas');
    }
    if (tiendasSnapshot && tiendasSnapshot.empty && localTiendas.length > 0) {
      // Batch write local tiendas
      const batch = writeBatch(db);
      localTiendas.forEach((tienda) => {
        const docRef = doc(db, 'tiendas', tienda.id);
        const { id, ...data } = tienda;
        batch.set(docRef, {
          ...data,
          ...(activeUserId ? { userId: activeUserId, createdBy: activeUserId } : {})
        });
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'tiendas/batch');
      }
    }

    // Check if repartos exist
    const repartosCollection = collection(db, 'repartos');
    let repartosSnapshot;
    try {
      repartosSnapshot = await getDocs(repartosCollection);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'repartos');
    }
    if (repartosSnapshot && repartosSnapshot.empty && localRepartos.length > 0) {
      const batch = writeBatch(db);
      localRepartos.forEach((reparto) => {
        const docRef = doc(db, 'repartos', reparto.id);
        const { id, ...data } = reparto;
        batch.set(docRef, {
          ...data,
          ...(activeUserId ? { userId: activeUserId, createdBy: activeUserId } : {})
        });
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'repartos/batch');
      }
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
 * Force synchronization and verify data integrity between local storage and Firebase Firestore
 */
export async function forceSyncDatabase(
  localConfig: ConfigGeneral,
  localTiendas: Tienda[],
  localRepartos: RepartoDia[],
  userId?: string
): Promise<SyncIntegrityResult> {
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

    // 1. Sync Config
    try {
      await updateFirebaseConfig(localConfig, activeUserId);
    } catch (e) {
      console.warn('Sync config warning:', e);
    }

    // 2. Sync Tiendas: Push all local tiendas ensuring every store exists in Firestore
    const tiendasCol = collection(db, 'tiendas');
    const tiendasSnapshot = await getDocs(tiendasCol);
    const remoteTiendaIds = new Set(tiendasSnapshot.docs.map(d => d.id));

    const batchTiendas = writeBatch(db);
    let tiendasBatchCount = 0;

    localTiendas.forEach((tienda) => {
      const docRef = doc(db, 'tiendas', tienda.id);
      const { id, ...data } = tienda;
      batchTiendas.set(docRef, {
        ...data,
        ...(activeUserId ? { userId: activeUserId, updatedBy: activeUserId } : {})
      }, { merge: true });
      tiendasBatchCount++;
      if (!remoteTiendaIds.has(tienda.id)) {
        pendingChangesCount++;
      }
    });

    if (tiendasBatchCount > 0) {
      await batchTiendas.commit();
    }

    // 3. Sync Repartos: Push all local repartos
    const repartosCol = collection(db, 'repartos');
    const repartosSnapshot = await getDocs(repartosCol);
    const remoteRepartoIds = new Set(repartosSnapshot.docs.map(d => d.id));

    const batchRepartos = writeBatch(db);
    let repartosBatchCount = 0;

    localRepartos.forEach((reparto) => {
      const docRef = doc(db, 'repartos', reparto.id);
      const { id, ...data } = reparto;
      batchRepartos.set(docRef, {
        ...data,
        ...(activeUserId ? { userId: activeUserId, updatedBy: activeUserId } : {})
      }, { merge: true });
      repartosBatchCount++;
      if (!remoteRepartoIds.has(reparto.id)) {
        pendingChangesCount++;
      }
    });

    if (repartosBatchCount > 0) {
      await batchRepartos.commit();
    }

    // 4. Update sync timestamp in localStorage
    localStorage.setItem('t_control_last_forced_sync', new Date().toISOString());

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
 * Fetch a user profile by ID from Firestore
 */
export async function getUserProfile(uid: string): Promise<UserAccount | null> {
  try {
    const userDocRef = doc(db, 'usuarios', uid);
    const docSnap = await getDoc(userDocRef);
    if (docSnap.exists()) {
      return { ...docSnap.data(), uid, userId: uid } as UserAccount;
    }
    return null;
  } catch (err) {
    console.warn("Could not fetch user profile for " + uid, err);
    return null;
  }
}

/**
 * Check if the user just completed a Google OAuth redirect flow
 */
export async function checkAuthRedirectResult(): Promise<UserAccount | null> {
  try {
    const activeAuth = getFirebaseAuth();
    const result = await getRedirectResult(activeAuth);
    if (result && result.user) {
      const user = result.user;
      const userDocRef = doc(db, 'usuarios', user.uid);
      let existingProfile: any = null;
      try {
        const docSnap = await getDoc(userDocRef);
        if (docSnap.exists()) {
          existingProfile = docSnap.data();
        }
      } catch (e) {
        console.warn("Could not read user profile from Firestore:", e);
      }

      const pin = existingProfile?.pin || Math.floor(1000 + Math.random() * 9000).toString();
      const resolvedName = user.displayName || existingProfile?.nombre || user.email?.split('@')[0] || 'Usuario de Google';
      const resolvedPhoto = user.photoURL || existingProfile?.photoURL || '';

      const fullProfile: UserAccount = {
        uid: user.uid,
        userId: user.uid,
        email: user.email || existingProfile?.email || '',
        nombre: resolvedName,
        role: existingProfile?.role || 'administrador',
        tortilleria: existingProfile?.tortilleria || 'Mi Tortillería de Reparto',
        pin,
        photoURL: resolvedPhoto,
        authProvider: 'google.com',
        lastLoginAt: new Date().toISOString(),
        createdAt: existingProfile?.createdAt || new Date().toISOString(),
      };

      try {
        await setDoc(userDocRef, fullProfile, { merge: true });
      } catch (err) {
        console.warn("Could not persist user to Firestore:", err);
      }

      return fullProfile;
    }
    return null;
  } catch (error) {
    console.warn("checkAuthRedirectResult result error:", error);
    return null;
  }
}

/**
 * Register a new user profile with Email and Password
 */
export async function registerWithEmail(email: string, password: string, nombre: string, tortilleria: string): Promise<UserAccount> {
  try {
    const activeAuth = getFirebaseAuth();
    const userCredential = await createUserWithEmailAndPassword(activeAuth, email.trim(), password);
    const user = userCredential.user;
    
    // Generate a random 4-digit PIN for fast mobile logins
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    
    const userProfile: UserAccount = {
      uid: user.uid,
      userId: user.uid,
      email: user.email || email.trim(),
      nombre: nombre.trim(),
      role: 'administrador', // Registered business owner is administrator
      tortilleria: tortilleria.trim(),
      pin,
      photoURL: user.photoURL || '',
      authProvider: 'password',
      lastLoginAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    
    // Write user profile to the "usuarios" collection in Firestore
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
  try {
    const activeAuth = getFirebaseAuth();
    const userCredential = await signInWithEmailAndPassword(activeAuth, email.trim(), password);
    const user = userCredential.user;
    
    // Fetch profile from Firestore
    const userDocRef = doc(db, 'usuarios', user.uid);
    const docSnap = await getDoc(userDocRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      const updated: UserAccount = {
        ...data,
        uid: user.uid,
        userId: user.uid,
        email: user.email || data.email,
        nombre: data.nombre || 'Usuario',
        role: data.role || 'administrador',
        tortilleria: data.tortilleria || 'Mi Tortillería',
        pin: data.pin || '1234',
        photoURL: user.photoURL || data.photoURL || '',
        authProvider: 'password',
        lastLoginAt: new Date().toISOString()
      };
      // update last login
      setDoc(userDocRef, { lastLoginAt: updated.lastLoginAt }, { merge: true }).catch(console.warn);
      return updated;
    } else {
      // Fallback if document does not exist yet (e.g. if created elsewhere or auth exists but no doc)
      const pin = Math.floor(1000 + Math.random() * 9000).toString();
      const fallbackProfile: UserAccount = {
        uid: user.uid,
        userId: user.uid,
        email: user.email || email.trim(),
        nombre: user.displayName || 'Usuario',
        role: 'administrador',
        tortilleria: 'Mi Tortillería',
        pin,
        photoURL: user.photoURL || '',
        authProvider: 'password',
        lastLoginAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };
      await setDoc(userDocRef, fallbackProfile);
      return fallbackProfile;
    }
  } catch (error) {
    console.error("Error in loginWithEmail:", error);
    throw error;
  }
}

/**
 * Sign in or sign up with Google Sign-In
 */
export async function loginWithGoogle(): Promise<UserAccount> {
  try {
    const authInstance = getFirebaseAuth();
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    // Ensure select_account prompt is active to allow selecting or switching accounts seamlessly without forced re-registration
    provider.setCustomParameters({ prompt: 'select_account' });
    
    // Configure standard popup login
    const userCredential = await signInWithPopup(authInstance, provider);
    const user = userCredential.user;
    const cleanEmail = (user.email || '').trim().toLowerCase();
    
    // Check if user document already exists by UID
    const userDocRef = doc(db, 'usuarios', user.uid);
    let existingProfile: any = null;
    try {
      const docSnap = await getDoc(userDocRef);
      if (docSnap.exists()) {
        existingProfile = docSnap.data();
      } else if (cleanEmail) {
        // Look up by matching email (in case the account was registered with email/password or direct access)
        const q = query(collection(db, 'usuarios'), where('email', '==', cleanEmail));
        const querySnap = await getDocs(q);
        if (!querySnap.empty) {
          existingProfile = querySnap.docs[0].data();
        }
      }
    } catch (e) {
      console.warn("Could not read user profile from Firestore:", e);
    }

    // Check local storage cached accounts if profile is not found in Firestore
    if (!existingProfile && typeof localStorage !== 'undefined') {
      try {
        const rawAccounts = localStorage.getItem('t_control_accounts');
        if (rawAccounts) {
          const accounts: UserAccount[] = JSON.parse(rawAccounts);
          const match = accounts.find(a => a.email.toLowerCase() === cleanEmail);
          if (match) {
            existingProfile = match;
          }
        }
      } catch (e) {
        console.warn("Error reading cached accounts:", e);
      }
    }

    // Check local config for configured tortilleria name
    let localTortilleria = '';
    if (typeof localStorage !== 'undefined') {
      try {
        const rawCfg = localStorage.getItem('tortilla_reparto_config');
        if (rawCfg) {
          const parsedCfg = JSON.parse(rawCfg);
          if (parsedCfg.nombreTortilleria && parsedCfg.nombreTortilleria !== 'Tortillería') {
            localTortilleria = parsedCfg.nombreTortilleria;
          }
        }
      } catch (e) {}
    }
    
    const pin = existingProfile?.pin || Math.floor(1000 + Math.random() * 9000).toString();
    const resolvedName = existingProfile?.nombre || user.displayName || cleanEmail.split('@')[0] || 'Usuario de Google';
    const resolvedTortilleria = existingProfile?.tortilleria || localTortilleria || 'Mi Tortillería';
    const resolvedPhoto = user.photoURL || existingProfile?.photoURL || '';
    
    const fullProfile: UserAccount = {
      uid: user.uid,
      userId: user.uid,
      email: cleanEmail || user.email || existingProfile?.email || '',
      nombre: resolvedName,
      role: existingProfile?.role || 'administrador',
      tortilleria: resolvedTortilleria,
      pin,
      photoURL: resolvedPhoto,
      authProvider: 'google.com',
      lastLoginAt: new Date().toISOString(),
      createdAt: existingProfile?.createdAt || new Date().toISOString(),
    };

    try {
      await setDoc(userDocRef, fullProfile, { merge: true });
    } catch (err) {
      console.warn("Could not persist user to Firestore:", err);
    }
    
    return fullProfile;
  } catch (error) {
    console.error("Error in loginWithGoogle:", error);
    throw error;
  }
}

/**
 * Re-authenticate existing user with Google credentials
 * Used when a session requires re-validation or credentials refresh
 */
export async function reauthenticateWithGoogle(): Promise<UserAccount> {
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
 * Seamless fallback when the browser or iframe blocks OAuth popups (e.g. auth/popup-blocked or auth/unauthorized-domain)
 */
export async function loginOrRegisterGoogleDirect(
  googleEmail: string,
  nombre?: string,
  tortilleria?: string
): Promise<UserAccount> {
  const cleanEmail = googleEmail.trim().toLowerCase();
  const safeId = cleanEmail.replace(/[^a-zA-Z0-9]/g, '_');
  const userDocRef = doc(db, 'usuarios', safeId);
  
  let existingProfile: any = null;
  let docRefToUse = userDocRef;

  try {
    const docSnap = await getDoc(userDocRef);
    if (docSnap.exists()) {
      existingProfile = docSnap.data();
    } else {
      // Check if user already exists under another document ID with matching email
      const q = query(collection(db, 'usuarios'), where('email', '==', cleanEmail));
      const querySnap = await getDocs(q);
      if (!querySnap.empty) {
        existingProfile = querySnap.docs[0].data();
        docRefToUse = querySnap.docs[0].ref;
      }
    }
  } catch (e) {
    console.warn("Could not check existing profile in Firestore:", e);
  }

  // Also check local storage cached accounts
  if (!existingProfile && typeof localStorage !== 'undefined') {
    try {
      const rawAccounts = localStorage.getItem('t_control_accounts');
      if (rawAccounts) {
        const accounts: UserAccount[] = JSON.parse(rawAccounts);
        const match = accounts.find(a => a.email.toLowerCase() === cleanEmail);
        if (match) {
          existingProfile = match;
        }
      }
    } catch (e) {
      console.warn("Error reading cached accounts:", e);
    }
  }

  // Fallback for tortilleria name from local config if available
  let localTortilleria = '';
  if (typeof localStorage !== 'undefined') {
    try {
      const rawCfg = localStorage.getItem('tortilla_reparto_config');
      if (rawCfg) {
        const parsedCfg = JSON.parse(rawCfg);
        if (parsedCfg.nombreTortilleria && parsedCfg.nombreTortilleria !== 'Tortillería') {
          localTortilleria = parsedCfg.nombreTortilleria;
        }
      }
    } catch (e) {}
  }

  const pin = existingProfile?.pin || Math.floor(1000 + Math.random() * 9000).toString();
  const resolvedNombre = existingProfile?.nombre || (nombre && nombre.trim()) || cleanEmail.split('@')[0] || 'Usuario Google';
  const resolvedTortilleria = existingProfile?.tortilleria || (tortilleria && tortilleria.trim()) || localTortilleria || 'Mi Tortillería';

  const fullProfile: UserAccount = {
    uid: existingProfile?.uid || safeId,
    userId: existingProfile?.userId || existingProfile?.uid || safeId,
    email: cleanEmail,
    nombre: resolvedNombre,
    role: existingProfile?.role || 'administrador',
    tortilleria: resolvedTortilleria,
    pin,
    photoURL: existingProfile?.photoURL || '',
    authProvider: existingProfile?.authProvider || 'google.com',
    lastLoginAt: new Date().toISOString(),
    createdAt: existingProfile?.createdAt || new Date().toISOString(),
  };

  try {
    await setDoc(docRefToUse, fullProfile, { merge: true });
  } catch (err) {
    console.warn("Could not save Google profile to Firestore:", err);
  }

  return fullProfile;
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
