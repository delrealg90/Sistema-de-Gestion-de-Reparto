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
  signInWithPopup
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
  writeBatch
} from 'firebase/firestore';
import { Tienda, RepartoDia, ConfigGeneral } from '../types';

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
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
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
    handleFirestoreError(error, OperationType.GET, `config/${CONFIG_DOC_ID}`);
  });
}

export async function updateFirebaseConfig(config: ConfigGeneral) {
  const configDocRef = doc(db, 'config', CONFIG_DOC_ID);
  try {
    await setDoc(configDocRef, config, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `config/${CONFIG_DOC_ID}`);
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
    handleFirestoreError(error, OperationType.LIST, 'tiendas');
  });
}

export async function setFirebaseTienda(tienda: Tienda) {
  const tiendaDocRef = doc(db, 'tiendas', tienda.id);
  const { id, ...data } = tienda;
  try {
    await setDoc(tiendaDocRef, data, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `tiendas/${tienda.id}`);
  }
}

export async function deleteFirebaseTienda(id: string) {
  const tiendaDocRef = doc(db, 'tiendas', id);
  try {
    await deleteDoc(tiendaDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tiendas/${id}`);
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
    handleFirestoreError(error, OperationType.LIST, 'repartos');
  });
}

export async function setFirebaseReparto(reparto: RepartoDia) {
  const repartoDocRef = doc(db, 'repartos', reparto.id);
  const { id, ...data } = reparto;
  try {
    await setDoc(repartoDocRef, data, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `repartos/${reparto.id}`);
  }
}

export async function deleteFirebaseReparto(id: string) {
  const repartoDocRef = doc(db, 'repartos', id);
  try {
    await deleteDoc(repartoDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `repartos/${id}`);
  }
}

// Initial Sync / Seed function if database is completely empty
export async function seedDatabaseIfEmpty(localConfig: ConfigGeneral, localTiendas: Tienda[], localRepartos: RepartoDia[]) {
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
      await updateFirebaseConfig(localConfig);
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
        batch.set(docRef, data);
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
        batch.set(docRef, data);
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

// 4. Firebase Authentication Helpers

/**
 * Register a new user profile with Email and Password
 */
export async function registerWithEmail(email: string, password: string, nombre: string, tortilleria: string): Promise<any> {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const user = userCredential.user;
    
    // Generate a random 4-digit PIN for fast mobile logins
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    
    const userProfile = {
      email: user.email || email.trim(),
      nombre: nombre.trim(),
      role: 'administrador', // Registered business owner is administrator
      tortilleria: tortilleria.trim(),
      pin
    };
    
    // Write user profile to the "usuarios" collection in Firestore
    const userDocRef = doc(db, 'usuarios', user.uid);
    await setDoc(userDocRef, userProfile);
    
    return { ...userProfile, uid: user.uid };
  } catch (error) {
    console.error("Error in registerWithEmail:", error);
    throw error;
  }
}

/**
 * Sign in an existing user with Email and Password
 */
export async function loginWithEmail(email: string, password: string): Promise<any> {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const user = userCredential.user;
    
    // Fetch profile from Firestore
    const userDocRef = doc(db, 'usuarios', user.uid);
    const docSnap = await getDoc(userDocRef);
    
    if (docSnap.exists()) {
      return { ...docSnap.data(), uid: user.uid };
    } else {
      // Fallback if document does not exist yet (e.g. if created elsewhere or auth exists but no doc)
      const pin = Math.floor(1000 + Math.random() * 9000).toString();
      const fallbackProfile = {
        email: user.email || email.trim(),
        nombre: user.displayName || 'Usuario',
        role: 'administrador',
        tortilleria: 'Mi Tortillería',
        pin
      };
      await setDoc(userDocRef, fallbackProfile);
      return { ...fallbackProfile, uid: user.uid };
    }
  } catch (error) {
    console.error("Error in loginWithEmail:", error);
    throw error;
  }
}

/**
 * Sign in or sign up with Google Sign-In
 */
export async function loginWithGoogle(): Promise<any> {
  try {
    const provider = new GoogleAuthProvider();
    // Configure standard popup login
    const userCredential = await signInWithPopup(auth, provider);
    const user = userCredential.user;
    
    // Check if user document already exists
    const userDocRef = doc(db, 'usuarios', user.uid);
    const docSnap = await getDoc(userDocRef);
    
    if (docSnap.exists()) {
      return { ...docSnap.data(), uid: user.uid };
    } else {
      // Set up a clean default profile for new Google registrants
      const pin = Math.floor(1000 + Math.random() * 9000).toString();
      const newProfile = {
        email: user.email || '',
        nombre: user.displayName || 'Usuario de Google',
        role: 'administrador',
        tortilleria: 'Mi Tortillería de Reparto',
        pin
      };
      await setDoc(userDocRef, newProfile);
      return { ...newProfile, uid: user.uid };
    }
  } catch (error) {
    console.error("Error in loginWithGoogle:", error);
    throw error;
  }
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
