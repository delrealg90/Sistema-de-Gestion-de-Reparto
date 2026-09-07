/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { 
  initializeStorage, 
  getConfig, 
  saveConfig, 
  getTiendas, 
  saveTiendas, 
  getRepartos, 
  saveRepartos, 
  getRepartoActualId, 
  setRepartoActualId,
  iniciarNuevoReparto,
  getLocalDateString,
  limpiarHistorialOperativo,
  limpiarTodoDeFabrica,
  syncRemotePOSVentasLocally,
  recordCashTransactionForSale,
  recordInventoryMovementsForSale,
  getCashTransactions,
  getInventoryMovements
} from './utils/storage';
import { Tienda, RepartoDia, ConfigGeneral, UserAccount } from './types';
import RepartoSheet from './components/RepartoSheet';
import ModoRepartidorExpress from './components/ModoRepartidorExpress';
import StoreManager from './components/StoreManager';
import HistoryViewer from './components/HistoryViewer';
import SettingsPanel from './components/SettingsPanel';
import SplashScreen from './components/SplashScreen';
import AuthScreen from './components/AuthScreen';
import DashboardView from './components/DashboardView';
import ProduccionView from './components/ProduccionView';
import POSView from './components/POSView';
import LockScreen from './components/LockScreen';
import CierreView from './components/CierreView';
import ComprasView from './components/ComprasView';
import ShareModal from './components/ShareModal';
import InstallModal from './components/InstallModal';
import WhatsAppButton from './components/WhatsAppButton';
import {
  FileText, 
  Store, 
  History, 
  Settings, 
  Map, 
  TrendingUp, 
  Flame,
  CheckCircle2,
  Calendar,
  Wifi,
  WifiOff,
  LogOut,
  X,
  LayoutDashboard,
  Coins,
  Layers,
  ClipboardCheck,
  ShoppingBag,
  Smartphone,
  Share2,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import SuperAdminModal, { SuperAdminView } from './components/SuperAdminModal';
import { motion, AnimatePresence } from 'motion/react';
import { Capacitor } from '@capacitor/core';
import {
  listenConfig,
  updateFirebaseConfig,
  listenTiendas,
  setFirebaseTienda,
  deleteFirebaseTienda,
  listenRepartos,
  setFirebaseReparto,
  deleteFirebaseReparto,
  clearAllFirebaseRepartos,
  clearCollection,
  clearAllFirebaseData,
  seedDatabaseIfEmpty,
  logoutFirebase,
  onAuthUserChanged,
  checkAuthRedirectResult,
  getUserProfile,
  forceSyncDatabase,
  listenPOSSales,
  setFirebasePOSSale,
  listenProduccion,
  setFirebaseProduccion,
  listenCompras,
  setFirebaseCompra,
  listenAccounts,
  setFirebaseAccount,
  createTenant,
  db
} from './lib/firebase';
import { getScopedKey } from './utils/storage';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<UserAccount | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('t_control_logged_user');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed && !parsed.isGuest) {
            return parsed;
          }
        } catch (e) {
          console.warn('Error parsing stored user:', e);
        }
      }
      return null;
    }
    return null;
  });

  // Keep a stable ref to avoid stale closures in listeners
  const userRef = useRef<UserAccount | null>(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Unlock state: do not abruptly lock out active sessions on refresh
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const isUnlocked = sessionStorage.getItem('t_control_session_unlocked');
      if (isUnlocked === 'true') {
        return false;
      }
      const stored = localStorage.getItem('t_control_logged_user');
      if (stored) {
        sessionStorage.setItem('t_control_session_unlocked', 'true');
        return false;
      }
      return false;
    }
    return false;
  });

  // Dedicated user session synchronizer (keeps localStorage, sessionStorage, and state in harmony)
  const persistUserSession = useCallback((updatedUser: UserAccount | null) => {
    if (updatedUser) {
      const sanitizedUser: UserAccount = {
        ...updatedUser,
        tenantId: updatedUser.tenantId || 'tenant_default',
        status: updatedUser.status || 'activo'
      };
      userRef.current = sanitizedUser;
      localStorage.setItem('t_control_logged_user', JSON.stringify(sanitizedUser));
      sessionStorage.setItem('t_control_session_unlocked', 'true');

      try {
        const rawAccounts = localStorage.getItem('t_control_accounts');
        const accounts: UserAccount[] = rawAccounts ? JSON.parse(rawAccounts) : [];
        const filtered = accounts.filter(
          a => a.email?.toLowerCase() !== sanitizedUser.email?.toLowerCase() && a.uid !== sanitizedUser.uid
        );
        localStorage.setItem('t_control_accounts', JSON.stringify([...filtered, sanitizedUser]));
      } catch (e) {
        console.warn('Error updating accounts cache:', e);
      }

      setUser(sanitizedUser);
    } else {
      userRef.current = null;
      localStorage.removeItem('t_control_logged_user');
      sessionStorage.removeItem('t_control_session_unlocked');
      setUser(null);
    }
  }, []);

  // Simplified 4-Tab core layout
  const [activeTab, setActiveTab] = useState<'control' | 'reparto' | 'operaciones' | 'tiendas'>('reparto');
  
  // Sub-tabs state for each workspace
  const [controlSubTab, setControlSubTab] = useState<'metrics' | 'history' | 'settings' | 'superadmin'>('metrics');
  const [repartoSubTab, setRepartoSubTab] = useState<'sheet' | 'express' | 'close'>('sheet');
  const [operacionesSubTab, setOperacionesSubTab] = useState<'pos' | 'production' | 'purchases'>('pos');

  // Core local states
  const [config, setConfig] = useState<ConfigGeneral | null>(null);
  const [tiendas, setTiendas] = useState<Tienda[]>([]);
  const [repartos, setRepartos] = useState<RepartoDia[]>([]);
  const [posSales, setPosSales] = useState<any[]>([]);
  const [produccionLogs, setProduccionLogs] = useState<any[]>([]);
  const [compras, setCompras] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<UserAccount[]>([]);

  const [repartoActual, setRepartoActual] = useState<RepartoDia | null>(null);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState({ title: '', body: '' });
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [showAppLogoutModal, setShowAppLogoutModal] = useState(false);
  const [showSuperAdminModal, setShowSuperAdminModal] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallApp = () => {
    setIsInstallModalOpen(true);
  };
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('reparto_dark_mode') === 'true';
    }
    return false;
  });

  const allTabs = [
    { id: 'control' as const, label: 'Control', Icon: LayoutDashboard, roles: ['administrador', 'repartidor', 'cajero', 'produccion'] },
    { id: 'reparto' as const, label: 'Reparto', Icon: FileText, roles: ['administrador', 'repartidor'] },
    { id: 'operaciones' as const, label: 'Operaciones', Icon: Layers, roles: ['administrador', 'cajero', 'produccion'] },
    { id: 'tiendas' as const, label: 'Clientes', Icon: Store, roles: ['administrador'] },
  ];

  const userRole = user?.isGuest ? 'repartidor' : (user?.role || 'repartidor');
  const visibleTabs = allTabs.filter(tab => tab.roles.includes(userRole));
  const isSuperAdminUser = user?.email?.toLowerCase().trim() === 'delrealg90@gmail.com' || userRole === 'administrador';

  // Determine which sub-tabs are visible for the user's role
  const controlSubTabs = [
    { id: 'metrics' as const, label: '📈 Métricas', roles: ['administrador'] },
    { id: 'superadmin' as const, label: '🛡️ Red Global', roles: ['administrador'] },
    { id: 'history' as const, label: '📁 Historial', roles: ['administrador', 'repartidor'] },
    { id: 'settings' as const, label: '⚙️ Ajustes', roles: ['administrador', 'repartidor', 'cajero', 'produccion'] },
  ].filter(sub => sub.roles.includes(userRole));

  const repartoSubTabs = [
    { id: 'sheet' as const, label: '🚚 Hoja de Reparto', roles: ['administrador', 'repartidor'] },
    { id: 'express' as const, label: '⚡ Modo Express', roles: ['administrador', 'repartidor'] },
    { id: 'close' as const, label: '🏁 Cierre de Caja', roles: ['administrador', 'repartidor'] },
  ].filter(sub => sub.roles.includes(userRole));

  const operacionesSubTabs = [
    { id: 'pos' as const, label: '🏪 Mostrador / Caja', roles: ['administrador', 'cajero'] },
    { id: 'production' as const, label: '🌾 Producción', roles: ['administrador', 'produccion'] },
    { id: 'purchases' as const, label: '🛒 Compras / Insumos', roles: ['administrador', 'cajero'] },
  ].filter(sub => sub.roles.includes(userRole));

  // Fallback state synchronization for roles switching tabs
  useEffect(() => {
    if (activeTab === 'control') {
      if (controlSubTabs.length > 0 && !controlSubTabs.some(sub => sub.id === controlSubTab)) {
        setControlSubTab(controlSubTabs[0].id);
      }
    } else if (activeTab === 'reparto') {
      if (repartoSubTabs.length > 0 && !repartoSubTabs.some(sub => sub.id === repartoSubTab)) {
        setRepartoSubTab(repartoSubTabs[0].id);
      }
    } else if (activeTab === 'operaciones') {
      if (operacionesSubTabs.length > 0 && !operacionesSubTabs.some(sub => sub.id === operacionesSubTab)) {
        setOperacionesSubTab(operacionesSubTabs[0].id);
      }
    }
  }, [activeTab, userRole]);

  // Redirect to appropriate screen based on user role and admin settings preference
  const selectDefaultTabForUser = (u: UserAccount | null, cfg: ConfigGeneral | null) => {
    if (!u) return;
    
    if (cfg?.pantallaInicialDefault) {
      const savedPref = cfg.pantallaInicialDefault as any;
      if (savedPref === 'dashboard') {
        setActiveTab('control');
        setControlSubTab('metrics');
        return;
      } else if (savedPref === 'historial') {
        setActiveTab('control');
        setControlSubTab('history');
        return;
      } else if (savedPref === 'config') {
        setActiveTab('control');
        setControlSubTab('settings');
        return;
      } else if (savedPref === 'reparto') {
        setActiveTab('reparto');
        setRepartoSubTab('sheet');
        return;
      } else if (savedPref === 'cierre') {
        setActiveTab('reparto');
        setRepartoSubTab('close');
        return;
      } else if (savedPref === 'pos') {
        setActiveTab('operaciones');
        setOperacionesSubTab('pos');
        return;
      } else if (savedPref === 'produccion') {
        setActiveTab('operaciones');
        setOperacionesSubTab('production');
        return;
      } else if (savedPref === 'compras') {
        setActiveTab('operaciones');
        setOperacionesSubTab('purchases');
        return;
      } else if (savedPref === 'tiendas') {
        setActiveTab('tiendas');
        return;
      }
    }

    const userRole = u.isGuest ? 'repartidor' : u.role;
    if (userRole === 'repartidor') {
      setActiveTab('reparto');
      setRepartoSubTab('sheet');
    } else if (userRole === 'produccion') {
      setActiveTab('operaciones');
      setOperacionesSubTab('production');
    } else if (userRole === 'cajero') {
      setActiveTab('operaciones');
      setOperacionesSubTab('pos');
    } else {
      setActiveTab('control');
      setControlSubTab('metrics');
    }
  };

  useEffect(() => {
    if (!isLocked && user) {
      selectDefaultTabForUser(user, config);
    }
  }, [isLocked, user]);

  // Offline Toast state and triggers

  const triggerOfflineToast = (title: string, body: string) => {
    if (!isOnline) {
      setShowToast(false);
      setTimeout(() => {
        setToastMessage({ title, body });
        setShowToast(true);
      }, 50);
    }
  };

  const triggerToast = (title: string, body: string) => {
    setShowToast(false);
    setTimeout(() => {
      setToastMessage({ title, body });
      setShowToast(true);
    }, 50);
  };

  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showToast]);

  // Dark mode state and sync

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('reparto_dark_mode', String(darkMode));
  }, [darkMode]);

  // High contrast mode for outdoor sunlight sync
  useEffect(() => {
    if (config?.modoAltoContraste) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }
  }, [config?.modoAltoContraste]);

  // Force Synchronization logic (Verificación de integridad de datos locales vs Firebase)
  const [isForcingSync, setIsForcingSync] = useState(false);

  const handleForceSync = async () => {
    if (isForcingSync || !user?.tenantId) return;
    setIsForcingSync(true);
    try {
      const result = await forceSyncDatabase(
        config!,
        tiendas, 
        repartos, 
        user.tenantId,
        user.uid
      );
      
      if (result.success) {
        triggerToast(
          'Sincronización Completada con Éxito',
          `Integridad verificada con Firebase. ${result.pendingChangesPushed > 0 ? `Se han sincronizado ${result.pendingChangesPushed} registros pendientes.` : 'Todos los datos están actualizados.'}`
        );
      } else {
        triggerToast('Aviso de Sincronización', result.message);
      }
    } catch (err: any) {
      console.error('Error al forzar sincronización:', err);
      triggerToast('Aviso de Sincronización', 'No se pudo completar el enlace con Firebase.');
    } finally {
      setIsForcingSync(false);
    }
  };

  // Monitor network connection state
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initialize and load everything from storage on mount
  useEffect(() => {
    const activeTenantId = user?.tenantId;
    try {
      initializeStorage(activeTenantId);

      // 1. Load from localStorage immediately
      const savedConfig = getConfig(activeTenantId);
      if (savedConfig) {
        setConfig(savedConfig);
      }

      const loadedTiendas = getTiendas(activeTenantId);
      setTiendas(loadedTiendas || []);

      const loadedRepartos = getRepartos(activeTenantId);
      setRepartos(loadedRepartos || []);

      const keyPos = getScopedKey('t_control_pos_sales', activeTenantId);
      setPosSales(JSON.parse(localStorage.getItem(keyPos) || '[]'));

      const keyProd = getScopedKey('t_control_produccion_log', activeTenantId);
      setProduccionLogs(JSON.parse(localStorage.getItem(keyProd) || '[]'));

      const keyComp = getScopedKey('t_control_compras', activeTenantId);
      setCompras(JSON.parse(localStorage.getItem(keyComp) || '[]'));

      // Check for active reparto
      const activeId = getRepartoActualId(activeTenantId);
      if (activeId && loadedRepartos) {
        const active = loadedRepartos.find(r => r.id === activeId);
        if (active && !active.completado) setRepartoActual(active);
      }
    } catch (e) {
      console.error('Error durante la inicialización de datos locales:', e);
    }
  }, [user?.tenantId]);

  // Robust Session State Synchronization (Firebase Auth <-> Local Session & Multi-tab)
  useEffect(() => {
    // 1. Process any pending OAuth redirect result safely
    if (!Capacitor.isNativePlatform()) {
      checkAuthRedirectResult().then((redirectUser) => {
        if (redirectUser) {
          persistUserSession(redirectUser);
          setIsLocked(false);
        }
      }).catch((err) => {
        console.warn('OAuth redirect check warning:', err);
      });
    }

    // 2. Real-time Firebase Auth listener with conflict prevention
    const unsubscribe = onAuthUserChanged(async (firebaseUser) => {
      const activeLocalUser = userRef.current;

      if (firebaseUser) {
        // Case A: No active user stored locally -> Restore from Firebase
        if (!activeLocalUser) {
          try {
            const profile = await getUserProfile(firebaseUser.uid);
            if (profile) {
              if (profile.status === 'inactivo') {
                await logoutFirebase().catch(console.warn);
                return;
              }
              persistUserSession(profile);
              setIsLocked(false);
            } else {
              // Self-heal missing Firestore profile with its own generated tenant
              const autoTenantId = await createTenant('Mi Tortillería', firebaseUser.uid);
              const autoProfile: UserAccount = {
                uid: firebaseUser.uid,
                tenantId: autoTenantId,
                email: firebaseUser.email || '',
                nombre: firebaseUser.displayName || 'Usuario de Google',
                role: 'administrador',
                status: 'activo',
                tortilleria: 'Mi Tortillería',
                pin: Math.floor(1000 + Math.random() * 9000).toString(),
                photoURL: firebaseUser.photoURL || '',
                authProvider: firebaseUser.providerData?.[0]?.providerId || 'google.com',
                lastLoginAt: new Date().toISOString(),
                createdAt: new Date().toISOString()
              };
              await setDoc(doc(db, 'usuarios', firebaseUser.uid), autoProfile).catch(console.warn);
              persistUserSession(autoProfile);
              setIsLocked(false);
            }
          } catch (e) {
            console.warn('Error hydrating Firebase Auth session to local state:', e);
          }
          return;
        }

        // Case B: Active local user already exists
        const isSameAccount = activeLocalUser.uid === firebaseUser.uid || 
          (Boolean(activeLocalUser.email) && Boolean(firebaseUser.email) && activeLocalUser.email.toLowerCase() === firebaseUser.email.toLowerCase());

        if (isSameAccount) {
          // Keep profile fresh in background, ensuring valid dedicated tenantId
          try {
            const freshProfile = await getUserProfile(firebaseUser.uid);
            if (freshProfile) {
              if (freshProfile.status === 'inactivo') {
                await logoutFirebase().catch(console.warn);
                persistUserSession(null);
                alert('Tu cuenta ha sido desactivada por el administrador.');
                return;
              }
              let targetTenantId = freshProfile.tenantId || (activeLocalUser.tenantId !== 'tenant_default' ? activeLocalUser.tenantId : '');
              if (!targetTenantId || targetTenantId === 'tenant_default') {
                targetTenantId = await createTenant(freshProfile.tortilleria || activeLocalUser.tortilleria || 'Mi Tortillería', firebaseUser.uid);
                await setDoc(doc(db, 'usuarios', firebaseUser.uid), { tenantId: targetTenantId }, { merge: true }).catch(console.warn);
              }
              const merged: UserAccount = {
                ...activeLocalUser,
                ...freshProfile,
                tenantId: targetTenantId,
                photoURL: freshProfile.photoURL || firebaseUser.photoURL || activeLocalUser.photoURL
              };
              persistUserSession(merged);
            }
          } catch (e) {
            console.warn('Error refreshing active profile:', e);
          }
        } else {
          // User in Firebase Auth differs from local cache (e.g. user logged in via Google/Email)
          try {
            let profile = await getUserProfile(firebaseUser.uid);
            if (profile) {
              if (profile.status === 'inactivo') {
                await logoutFirebase().catch(console.warn);
                return;
              }
              if (!profile.tenantId || profile.tenantId === 'tenant_default') {
                const autoTenantId = await createTenant(profile.tortilleria || 'Mi Tortillería', firebaseUser.uid);
                profile.tenantId = autoTenantId;
                await setDoc(doc(db, 'usuarios', firebaseUser.uid), { tenantId: autoTenantId }, { merge: true }).catch(console.warn);
              }
              persistUserSession(profile);
              setIsLocked(false);
            } else {
              // Self-heal missing Firestore profile with a dedicated tenant
              const autoTenantId = await createTenant('Mi Tortillería', firebaseUser.uid);
              const autoProfile: UserAccount = {
                uid: firebaseUser.uid,
                tenantId: autoTenantId,
                email: firebaseUser.email || '',
                nombre: firebaseUser.displayName || 'Usuario de Google',
                role: 'administrador',
                status: 'activo',
                tortilleria: 'Mi Tortillería',
                pin: Math.floor(1000 + Math.random() * 9000).toString(),
                photoURL: firebaseUser.photoURL || '',
                authProvider: firebaseUser.providerData?.[0]?.providerId || 'google.com',
                lastLoginAt: new Date().toISOString(),
                createdAt: new Date().toISOString()
              };
              await setDoc(doc(db, 'usuarios', firebaseUser.uid), autoProfile).catch(console.warn);
              persistUserSession(autoProfile);
              setIsLocked(false);
            }
          } catch (e) {
            console.warn('Error switching to authenticated user:', e);
          }
        }
      } else {
        // firebaseUser is null:
        // NEVER log out active local sessions (PIN, offline, or demo) on transient or initial null states!
        // Explicit logouts are handled solely through handleLogout().
      }
    });

    // 3. Multi-tab synchronization
    const handleStorageEvent = (event: StorageEvent) => {
      if (event.key === 't_control_logged_user') {
        if (event.newValue) {
          try {
            const parsed = JSON.parse(event.newValue);
            if (parsed && parsed.uid !== userRef.current?.uid) {
              userRef.current = parsed;
              setUser(parsed);
              setIsLocked(false);
            }
          } catch (e) {
            console.warn('Failed to parse updated user from storage event:', e);
          }
        } else if (!event.newValue && userRef.current) {
          // Session closed in another tab
          userRef.current = null;
          setUser(null);
          setIsLocked(false);
        }
      }
    };
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      unsubscribe();
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [persistUserSession]);

  const userSyncKey = user && !user.isGuest ? (user.tenantId || user.uid) : null;
  const hasSeededRef = useRef(false);

  // Set up active real-time Firestore synchronization
  useEffect(() => {
    if (!userSyncKey || !config || !user?.tenantId) return;

    if (!hasSeededRef.current) {
      hasSeededRef.current = true;
      seedDatabaseIfEmpty(config, tiendas, repartos, user.tenantId, user.uid);
    }

    const unsubConfig = listenConfig(user.tenantId, setConfig);
    const unsubTiendas = listenTiendas(user.tenantId, setTiendas);
    const unsubRepartos = listenRepartos(user.tenantId, (reps) => {
      setRepartos(reps);
      const activeId = getRepartoActualId(user.tenantId);
      if (activeId) {
        const active = reps.find(r => r.id === activeId);
        if (active && !active.completado) setRepartoActual(active);
        else { setRepartoActual(null); setRepartoActualId(null, user.tenantId); }
      }
    });
    const unsubPos = listenPOSSales(user.tenantId, (firebaseVentas) => {
      if (firebaseVentas && firebaseVentas.length > 0) {
        setPosSales(firebaseVentas);
        syncRemotePOSVentasLocally(firebaseVentas, user.tenantId);
        window.dispatchEvent(new CustomEvent('t_control_pos_sync', { detail: { count: firebaseVentas.length } }));
      }
    });
    const unsubProd = listenProduccion(user.tenantId, setProduccionLogs);
    const unsubComp = listenCompras(user.tenantId, setCompras);
    const unsubAcc = listenAccounts(user.tenantId, setAccounts);

    return () => {
      unsubConfig(); unsubTiendas(); unsubRepartos();
      unsubPos(); unsubProd(); unsubComp(); unsubAcc();
    };
  }, [userSyncKey, config]);

  const handleLogout = async () => {
    persistUserSession(null);
    try { await logoutFirebase(); } catch (err) { console.warn(err); }
    setIsLocked(false); setShowAppLogoutModal(false);
  };

  // Reparto Action Handlers
  const handleIniciarReparto = (fecha: string, repartidor: string, ruta: string) => {
    const nuevo = iniciarNuevoReparto(fecha, repartidor, ruta, tiendas, config!);
    const nuevos = [nuevo, ...repartos];
    setRepartos(nuevos);
    saveRepartos(nuevos, user?.tenantId);
    setRepartoActual(nuevo);
    setRepartoActualId(nuevo.id, user?.tenantId);
    if (user?.tenantId) setFirebaseReparto(nuevo, user.tenantId, user.uid);
    if (!isOnline) {
      triggerOfflineToast(
        'Reparto iniciado offline',
        'La nueva ruta de reparto se inició localmente.'
      );
    }
  };

  const handleActualizarReparto = (updatedReparto: RepartoDia) => {
    setRepartoActual(updatedReparto);
    const nuevos = repartos.map(r => r.id === updatedReparto.id ? updatedReparto : r);
    setRepartos(nuevos);
    saveRepartos(nuevos, user?.tenantId);
    if (user?.tenantId) setFirebaseReparto(updatedReparto, user.tenantId, user.uid);
    if (!isOnline) {
      triggerOfflineToast('Cambios guardados localmente', 'Se sincronizarán automáticamente.');
    }
  };

  const handleCerrarReparto = (finalRepartoObj?: RepartoDia, options?: { keepInCierreView?: boolean }) => {
    const target = finalRepartoObj || repartoActual;
    if (!target) return;
    const cerrado: RepartoDia = { ...target, completado: true, updatedAt: new Date().toISOString() };
    const nuevos = repartos.map(r => r.id === cerrado.id ? cerrado : r);
    setRepartos(nuevos);
    saveRepartos(nuevos, user?.tenantId);
    setRepartoActual(null);
    setRepartoActualId(null, user?.tenantId);
    if (user?.tenantId) setFirebaseReparto(cerrado, user.tenantId, user.uid);
    if (!isOnline) {
      triggerOfflineToast('Reparto cerrado localmente', 'Se sincronizará al recuperar conexión.');
    }
    if (!options?.keepInCierreView) {
      setActiveTab('control'); 
      setControlSubTab('history');
    }
  };

  // Operational Handlers (POS, Production, Purchases)
  const handleRegistrarVenta = useCallback((venta: any) => {
    if (!venta?.id) return;

    // Chequeo de ID único: prevenir duplicación en estado local
    setPosSales(prev => {
      if (prev.some(s => s.id === venta.id)) {
        return prev;
      }
      return [venta, ...prev];
    });

    // Persistencia local en localStorage con verificación de existencia por ID
    const key = getScopedKey('t_control_pos_sales', userRef.current?.tenantId);
    try {
      const storedRaw = localStorage.getItem(key);
      const storedList: any[] = storedRaw ? JSON.parse(storedRaw) : [];
      if (!storedList.some(s => s.id === venta.id)) {
        storedList.unshift(venta);
        localStorage.setItem(key, JSON.stringify(storedList));
      }
    } catch (e) {
      console.warn('Error al persistir venta POS localmente:', e);
    }

    // Chequeo de ID único antes de registrar el movimiento de caja (evita duplicación en offline/sync)
    const existingCash = getCashTransactions(userRef.current?.tenantId);
    const alreadyInCash = existingCash.some(tx => tx.ventaId === venta.id || tx.id === `tx_${venta.id}`);
    if (!alreadyInCash) {
      recordCashTransactionForSale(venta, userRef.current?.tenantId);
    }

    // Chequeo de ID único antes de registrar movimientos de inventario (evita doble descuento de stock)
    const existingInv = getInventoryMovements(userRef.current?.tenantId);
    const alreadyInInv = existingInv.some(m => m.ventaId === venta.id);
    if (!alreadyInInv) {
      recordInventoryMovementsForSale(venta, userRef.current?.tenantId);
    }

    if (userRef.current?.tenantId) setFirebasePOSSale(venta, userRef.current.tenantId, userRef.current.uid);
  }, []);

  const handleAgregarProduccion = (log: any) => {
    const nuevas = [log, ...produccionLogs];
    setProduccionLogs(nuevas);
    const key = getScopedKey('t_control_produccion_log', user?.tenantId);
    localStorage.setItem(key, JSON.stringify(nuevas));
    if (user?.tenantId) setFirebaseProduccion(log, user.tenantId, user.uid);
  };

  const handleEliminarProduccion = (id: string) => {
    const nuevas = produccionLogs.filter(l => l.id !== id);
    setProduccionLogs(nuevas);
    const key = getScopedKey('t_control_produccion_log', user?.tenantId);
    localStorage.setItem(key, JSON.stringify(nuevas));
  };

  const handleRegistrarCompra = (compra: any) => {
    const nuevas = [compra, ...compras];
    setCompras(nuevas);
    const key = getScopedKey('t_control_compras', user?.tenantId);
    localStorage.setItem(key, JSON.stringify(nuevas));
    if (user?.tenantId) setFirebaseCompra(compra, user.tenantId, user.uid);

    // Register into Audit logs and Timeline locally
    const auditKey = getScopedKey('t_control_audit_logs', user?.tenantId);
    const auditLogs = JSON.parse(localStorage.getItem(auditKey) || '[]');
    const newAuditLog = {
      id: 'audit-' + Date.now(),
      fecha: new Date().toISOString(),
      usuario: user?.nombre || 'Usuario',
      rol: user?.role || 'repartidor',
      evento: 'REGISTRO_COMPRA',
      descripcion: `Se registró compra de ${compra.cantidad} ${compra.producto} por $${compra.total}.`,
      metadata: compra
    };
    localStorage.setItem(auditKey, JSON.stringify([newAuditLog, ...auditLogs]));
  };

  const handleEliminarCompra = (id: string) => {
    const nuevas = compras.filter(c => c.id !== id);
    setCompras(nuevas);
    const key = getScopedKey('t_control_compras', user?.tenantId);
    localStorage.setItem(key, JSON.stringify(nuevas));
  };

  const handleCreateUser = (newUser: UserAccount) => {
    if (user?.tenantId) setFirebaseAccount(newUser, user.tenantId);
  };

  const handleCancelarReparto = () => {
    if (!repartoActual) return;
    const repartoId = repartoActual.id;
    const nuevosRepartos = repartos.filter(r => r.id !== repartoId);
    setRepartos(nuevosRepartos);
    saveRepartos(nuevosRepartos, user?.tenantId);
    setRepartoActual(null);
    setRepartoActualId(null, user?.tenantId);
    if (user && !user.isGuest) deleteFirebaseReparto(repartoId);
    if (!isOnline) triggerOfflineToast('Reparto descartado', 'El reparto en curso ha sido descartado.');
  };

  const handleEliminarReparto = (id: string) => {
    const nuevosRepartos = repartos.filter(r => r.id !== id);
    setRepartos(nuevosRepartos);
    saveRepartos(nuevosRepartos, user?.tenantId);
    if (repartoActual && repartoActual.id === id) {
      setRepartoActual(null);
      setRepartoActualId(null, user?.tenantId);
    }
    if (user && !user.isGuest) deleteFirebaseReparto(id);
    if (!isOnline) triggerOfflineToast('Reparto eliminado localmente', 'Se sincronizará cuando haya conexión.');
  };

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  if (!config) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-gray-500 font-medium font-mono">Iniciando base de datos sincronizada...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen 
          onSuccess={(userInfo) => { 
            persistUserSession(userInfo as any); 
            setIsLocked(false); 
          }} 
          isOnline={isOnline} 
          onOpenShareModal={() => setIsShareModalOpen(true)}
          onOpenInstallModal={() => setIsInstallModalOpen(true)}
        />
        <ShareModal 
          isOpen={isShareModalOpen} 
          onClose={() => setIsShareModalOpen(false)} 
          tortilleriaName={config?.nombreTortilleria} 
        />
        <InstallModal 
          isOpen={isInstallModalOpen} 
          onClose={() => setIsInstallModalOpen(false)} 
          deferredPrompt={deferredPrompt} 
          onInstallSuccess={() => setDeferredPrompt(null)}
          onOpenShareModal={() => setIsShareModalOpen(true)}
        />
      </>
    );
  }

  if (isLocked) {
    return (
      <LockScreen 
        user={user} 
        onUnlock={() => setIsLocked(false)} 
        onLogout={handleLogout} 
      />
    );
  }

  // Stores operations
  const handleAgregarTienda = (nuevaTienda: Omit<Tienda, 'id' | 'activo'>) => {
    const tiendaId = 'tienda-' + Date.now();
    const tiendaCompleta: Tienda = {
      ...nuevaTienda,
      id: tiendaId,
      activo: true
    };
    
    setTiendas((prevTiendas) => {
      const nuevas = [...prevTiendas, tiendaCompleta];
      saveTiendas(nuevas, user?.tenantId);
      return nuevas;
    });

    // Sync to Firebase
    if (user && !user.isGuest && user.tenantId) {
      setFirebaseTienda(tiendaCompleta, user.tenantId, user.uid);
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Cliente registrado localmente',
        'El nuevo cliente se guardó en tu dispositivo. Se sincronizará automáticamente con el servidor cuando haya conexión.'
      );
    }
  };

  const handleActualizarTienda = (tiendaActualizada: Tienda) => {
    setTiendas((prevTiendas) => {
      const nuevas = prevTiendas.map(t => t.id === tiendaActualizada.id ? tiendaActualizada : t);
      saveTiendas(nuevas, user?.tenantId);
      return nuevas;
    });

    // Sync to Firebase
    if (user && !user.isGuest && user.tenantId) {
      setFirebaseTienda(tiendaActualizada, user.tenantId, user.uid);
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Cliente actualizado localmente',
        'Los cambios de información del cliente se guardaron localmente y se sincronizarán al recuperar la conexión.'
      );
    }
  };

  const handleEliminarTienda = async (id: string) => {
    // 1. Atomic local state update
    setTiendas((prevTiendas) => {
      const nuevas = prevTiendas.filter(t => t.id !== id);
      saveTiendas(nuevas, user?.tenantId);
      return nuevas;
    });

    // 2. Sync deletion to Firebase
    if (user && !user.isGuest) {
      try {
        await deleteFirebaseTienda(id);
      } catch (err) {
        console.warn(`Error deleting store ${id} from Firebase:`, err);
      }
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Cliente eliminado localmente',
        'La eliminación del cliente se registró localmente y se sincronizará cuando recuperes la conexión.'
      );
    }
  };

  // Settings operations
  const handleSaveConfig = (nuevaConfig: ConfigGeneral) => {
    setConfig(nuevaConfig);
    saveConfig(nuevaConfig, user?.tenantId);

    // Sync to Firebase
    if (user && !user.isGuest && user.tenantId) {
      updateFirebaseConfig(nuevaConfig, user.tenantId, user.uid);
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Configuración guardada localmente',
        'Los precios y ajustes se guardaron en este dispositivo y se sincronizarán con el servidor cuando haya conexión.'
      );
    }
  };

  const handleSaveTiendas = (nuevasTiendas: Tienda[]) => {
    setTiendas(nuevasTiendas);
    saveTiendas(nuevasTiendas, user?.tenantId);
  };

  const handleSaveRepartos = (nuevosRepartos: RepartoDia[]) => {
    setRepartos(nuevosRepartos);
    saveRepartos(nuevosRepartos, user?.tenantId);
  };

  const handleClearHistoryOnly = async () => {
    limpiarHistorialOperativo(user?.tenantId);
    setRepartoActual(null);
    setRepartos([]);
    setPosSales([]);
    setProduccionLogs([]);
    setCompras([]);

    if (user?.tenantId) {
      try {
        await clearAllFirebaseRepartos(user.tenantId, user.uid);
        await clearCollection('pos_sales', user.tenantId);
        await clearCollection('produccion_log', user.tenantId);
        await clearCollection('compras', user.tenantId);
      } catch (err) {
        console.warn('Firebase clear history error:', err);
      }
    }

    triggerToast(
      'Historial y Cierres Reiniciados',
      'Las hojas de reparto, cortes de caja y registros operativos se han reiniciado.'
    );
  };

  const handleClearAllData = async () => {
    const cleanConfig = limpiarTodoDeFabrica(user?.tenantId, config?.nombreTortilleria);
    setRepartoActual(null);
    setRepartoActualId(null, user?.tenantId);
    setRepartos([]);
    setTiendas([]);
    setConfig(cleanConfig);

    if (user && !user.isGuest && user.tenantId) {
      try {
        await clearAllFirebaseData(user.tenantId, user.uid, cleanConfig);
      } catch (err) {
        console.warn('Firebase factory reset error:', err);
      }
    }

    triggerToast(
      'Sistema Restablecido de Fábrica',
      'Se han eliminado todos los registros, repartos, cajas y clientes en Firestore y almacenamiento local. El sistema está listo para un nuevo inicio.'
    );
  };

  const handleRegisterAccount = () => {
    handleLogout();
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      
      {/* Toast Notification for Offline Saves */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed top-4 right-4 left-4 sm:left-auto sm:w-full sm:max-w-md z-50 bg-amber-50/95 dark:bg-slate-900/95 backdrop-blur-md border border-amber-200/80 dark:border-amber-900/50 rounded-2xl p-4 shadow-xl flex gap-3 items-start cursor-default select-none"
          >
            <div className="p-2 bg-amber-100/80 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 rounded-xl shrink-0 animate-bounce">
              <WifiOff className="w-5 h-5" />
            </div>
            <div className="flex-1 space-y-1">
              <h4 className="text-xs font-extrabold text-amber-900 dark:text-amber-100 uppercase tracking-wider">
                {toastMessage.title}
              </h4>
              <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium leading-relaxed">
                {toastMessage.body}
              </p>
            </div>
            <button
              onClick={() => setShowToast(false)}
              className="p-1 text-amber-400 hover:text-amber-700 dark:hover:text-amber-200 rounded-lg transition-colors cursor-pointer shrink-0"
              aria-label="Cerrar notificación"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GLOBAL HEADER */}
      <header className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 sticky top-0 z-30 shadow-xs print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="bg-emerald-600 text-white p-2 rounded-xl flex items-center justify-center shadow-xs">
              <Flame className="w-4 h-4 sm:w-5 sm:h-5 fill-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm md:text-base font-black text-slate-950 dark:text-white tracking-tight leading-none uppercase truncate max-w-[120px] sm:max-w-[200px] md:max-w-none">
                {config.nombreTortilleria}
              </h1>
              <p className="text-[8px] sm:text-[9px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider mt-0.5 truncate">
                Control de Reparto
              </p>
            </div>
          </div>

          {/* Quick info status block */}
          <div className="flex items-center gap-1.5 sm:gap-3 text-xs font-semibold">
            {user && (
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 px-2 py-1.5 rounded-xl font-bold max-w-[100px] sm:max-w-none border border-slate-200/50 dark:border-slate-700/50">
                {user.photoURL ? (
                  <img 
                    src={user.photoURL} 
                    alt={user.nombre} 
                    className="w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-emerald-600 text-white text-[8px] sm:text-[10px] font-black flex items-center justify-center shrink-0 uppercase">
                    {user.nombre.substring(0, 2)}
                  </span>
                )}
                <span className="hidden md:inline truncate text-[11px] lg:text-xs">{user.nombre}</span>
              </div>
            )}

            {isOnline ? (
              <div className="flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-100/80 dark:border-emerald-900/40 rounded-xl px-2 py-1.5 text-[9px] sm:text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                <span className="hidden lg:inline">En línea</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-100/80 dark:border-amber-900/40 rounded-xl px-2 py-1.5 text-[9px] sm:text-[10px] font-bold">
                <WifiOff className="w-3 h-3 text-amber-500 shrink-0" />
                <span className="hidden lg:inline">Offline</span>
              </div>
            )}

            {/* Forzar Sincronización Button */}
            <button
              onClick={handleForceSync}
              disabled={isForcingSync}
              className="p-2 text-slate-700 dark:text-slate-200 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95 flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Forzar Sincronización: Verificar integridad de datos locales vs Firebase"
            >
              <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 ${isForcingSync ? 'animate-spin' : ''}`} />
              <span className="hidden xl:inline text-[11px] font-bold">
                {isForcingSync ? 'Sincronizando...' : 'Forzar Sync'}
              </span>
            </button>

            {/* Red Global SuperAdmin Button */}
            {isSuperAdminUser && (
              <button
                id="superadmin-global-metrics-btn"
                onClick={() => setShowSuperAdminModal(true)}
                className="p-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95 flex items-center gap-1.5 shadow-xs"
                title="Panel SuperAdmin: Total de tortillerías y usuarios registrados"
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500" />
                <span className="hidden sm:inline text-[11px] font-bold">Red Global</span>
              </button>
            )}

            {/* Share App Button */}
            <button
              onClick={() => setIsShareModalOpen(true)}
              className="p-2 text-slate-600 dark:text-slate-300 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95 flex items-center gap-1"
              title="Compartir enlace oficial y código QR"
            >
              <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xl:inline text-[11px]">Compartir</span>
            </button>

            {/* Install PWA Button */}
            <button
              onClick={handleInstallApp}
              className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs active:scale-95 flex items-center gap-1"
              title="Instalar aplicación en este dispositivo"
            >
              <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xl:inline text-[11px]">Instalar</span>
            </button>

            {/* Logout trigger button */}
            <button
              onClick={() => setShowAppLogoutModal(true)}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-all cursor-pointer"
              title="Cerrar Sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER WORKSPACE - pb-32 prevents bottom nav from blocking view */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-32 flex flex-col gap-5">
        
        {/* TOP SUB-TAB SELECTORS (Only visible if the active tab has more than 1 allowed option for this user) */}
        <div className="print:hidden">
          {activeTab === 'control' && controlSubTabs.length > 1 && (
            <div className="flex bg-gray-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-gray-200/50 dark:border-slate-800/80 gap-1.5 max-w-md mx-auto shadow-xs">
              {controlSubTabs.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setControlSubTab(sub.id)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold tracking-tight transition-all duration-150 cursor-pointer ${controlSubTab === sub.id ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm border border-gray-200/20 dark:border-slate-700/30' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}

          {activeTab === 'reparto' && repartoSubTabs.length > 1 && (
            <div className="flex bg-gray-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-gray-200/50 dark:border-slate-800/80 gap-1.5 max-w-md mx-auto shadow-xs">
              {repartoSubTabs.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setRepartoSubTab(sub.id)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold tracking-tight transition-all duration-150 cursor-pointer ${repartoSubTab === sub.id ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm border border-gray-200/20 dark:border-slate-700/30' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}

          {activeTab === 'operaciones' && operacionesSubTabs.length > 1 && (
            <div className="flex bg-gray-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-gray-200/50 dark:border-slate-800/80 gap-1.5 max-w-lg mx-auto shadow-xs">
              {operacionesSubTabs.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setOperacionesSubTab(sub.id)}
                  className={`flex-1 py-2 px-2 rounded-xl text-[10px] sm:text-xs font-bold tracking-tight transition-all duration-150 cursor-pointer ${operacionesSubTab === sub.id ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm border border-gray-200/20 dark:border-slate-700/30' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${controlSubTab}-${repartoSubTab}-${operacionesSubTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'control' && (
                <>
                  {controlSubTab === 'metrics' && (
                    <DashboardView 
                      repartos={repartos}
                      repartoActual={repartoActual}
                      config={config}
                      tiendas={tiendas}
                      onStartRepartoRedirect={() => {
                        setActiveTab('reparto');
                        setRepartoSubTab('sheet');
                      }}
                      onStartExpressRedirect={() => {
                        setActiveTab('reparto');
                        setRepartoSubTab('express');
                      }}
                      onAddStoreRedirect={() => setActiveTab('tiendas')}
                      user={user}
                      onResumeReparto={(reparto) => {
                        setRepartoActual(reparto);
                        setRepartoActualId(reparto.id, user.tenantId);
                        setActiveTab('reparto');
                        setRepartoSubTab('close');
                      }}
                      onOpenShareModal={() => setIsShareModalOpen(true)}
                      onOpenInstallModal={() => setIsInstallModalOpen(true)}
                      posSales={posSales}
                      accounts={accounts}
                      onRegistrarUsuario={handleCreateUser}
                      onOpenSuperAdminModal={() => setShowSuperAdminModal(true)}
                    />
                  )}
                  {controlSubTab === 'superadmin' && (
                    <SuperAdminView 
                      currentUser={user}
                      isModal={false}
                    />
                  )}
                  {controlSubTab === 'history' && (
                    <HistoryViewer 
                      repartos={repartos}
                      config={config}
                      onEliminarReparto={handleEliminarReparto}
                    />
                  )}
                  {controlSubTab === 'settings' && (
                    <SettingsPanel 
                      config={config}
                      tiendas={tiendas}
                      repartos={repartos}
                      onSaveConfig={handleSaveConfig}
                      onSaveTiendas={handleSaveTiendas}
                      onSaveRepartos={handleSaveRepartos}
                      onClearAllData={handleClearAllData}
                      onClearHistoryOnly={handleClearHistoryOnly}
                      onLogout={handleLogout}
                      darkMode={darkMode}
                      onToggleDarkMode={() => setDarkMode(!darkMode)}
                      user={user}
                      onOpenShareModal={() => setIsShareModalOpen(true)}
                      onOpenInstallModal={() => setIsInstallModalOpen(true)}
                      onRegisterAccount={handleRegisterAccount}
                      onOpenSuperAdminModal={() => setShowSuperAdminModal(true)}
                    />
                  )}
                </>
              )}

              {activeTab === 'reparto' && (
                <>
                  {repartoSubTab === 'express' && (
                    <ModoRepartidorExpress 
                      repartoActual={repartoActual}
                      config={config}
                      tiendas={tiendas}
                      onIniciarReparto={handleIniciarReparto}
                      onActualizarReparto={handleActualizarReparto}
                      onCerrarReparto={handleCerrarReparto}
                      onCancelarReparto={handleCancelarReparto}
                      onSwitchToSheetView={() => setRepartoSubTab('sheet')}
                      isOnline={isOnline}
                      user={user}
                    />
                  )}
                  {repartoSubTab === 'sheet' && (
                    <RepartoSheet 
                      repartoActual={repartoActual}
                      config={config}
                      tiendas={tiendas}
                      onIniciarReparto={handleIniciarReparto}
                      onActualizarReparto={handleActualizarReparto}
                      onCerrarReparto={handleCerrarReparto}
                      onCancelarReparto={handleCancelarReparto}
                      onSwitchToExpress={() => setRepartoSubTab('express')}
                      isOnline={isOnline}
                      user={user}
                    />
                  )}
                  {repartoSubTab === 'close' && (
                    <CierreView 
                      repartoActual={repartoActual}
                      repartos={repartos}
                      config={config}
                      onActualizarReparto={handleActualizarReparto}
                      onCerrarReparto={handleCerrarReparto}
                      isOnline={isOnline}
                      user={user}
                    />
                  )}
                </>
              )}

              {activeTab === 'operaciones' && (
                <>
                  {operacionesSubTab === 'pos' && (
                    <POSView 
                      config={config}
                      user={user}
                      isOnline={isOnline}
                      ventasHoy={posSales}
                      onRegistrarVenta={handleRegistrarVenta}
                      tiendas={tiendas}
                    />
                  )}
                  {operacionesSubTab === 'production' && (
                    <ProduccionView 
                      config={config!}
                      onNavigateToPurchases={() => setOperacionesSubTab('purchases')}
                      onSaveConfig={handleSaveConfig}
                      user={user}
                      isOnline={isOnline}
                      registros={produccionLogs}
                      onAgregarRegistro={handleAgregarProduccion}
                      onEliminarRegistro={handleEliminarProduccion}
                      compras={compras}
                    />
                  )}
                  {operacionesSubTab === 'purchases' && (
                    <ComprasView 
                      config={config}
                      user={user}
                      isOnline={isOnline}
                      compras={compras}
                      onRegistrarCompra={handleRegistrarCompra}
                      onEliminarCompra={handleEliminarCompra}
                    />
                  )}
                </>
              )}

              {activeTab === 'tiendas' && (
                <StoreManager 
                  tiendas={tiendas}
                  config={config}
                  onAgregarTienda={handleAgregarTienda}
                  onActualizarTienda={handleActualizarTienda}
                  onEliminarTienda={handleEliminarTienda}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* RESPONSIVE BOTTOM NAVIGATION RAIL (DYNAMICS ACCORDING TO USER ROLE) */}
      <nav className="fixed bottom-0 inset-x-0 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 py-2.5 px-4 shadow-xl z-30 print:hidden transition-colors duration-200">
        <div className="max-w-md mx-auto flex justify-around items-center gap-2">
          {visibleTabs.map((tab) => {
            const { Icon, label, id } = tab;
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center flex-1 py-1.5 px-1 rounded-2xl transition-all relative cursor-pointer ${isActive ? 'text-emerald-600 dark:text-emerald-400 font-extrabold scale-105' : 'text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300'}`}
              >
                <Icon className="w-5 h-5 mb-1 shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wide leading-none">{label}</span>
                {isActive && (
                  <motion.span 
                    layoutId="activeTabDot"
                    className="absolute -top-1.5 w-1.5 h-1.5 bg-emerald-600 dark:bg-emerald-400 rounded-full"
                  />
                )}
                {id === 'reparto' && repartoActual && (
                  <span className="absolute top-1.5 right-1/4 w-2 h-2 bg-emerald-500 border border-white dark:border-slate-900 rounded-full animate-pulse" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Modals for Sharing and PWA Installation */}
      <ShareModal 
        isOpen={isShareModalOpen} 
        onClose={() => setIsShareModalOpen(false)} 
        tortilleriaName={config?.nombreTortilleria} 
      />

      <InstallModal 
        isOpen={isInstallModalOpen} 
        onClose={() => setIsInstallModalOpen(false)} 
        deferredPrompt={deferredPrompt} 
        onInstallSuccess={() => setDeferredPrompt(null)}
        onOpenShareModal={() => setIsShareModalOpen(true)}
      />

      {/* GLOBAL LOGOUT CONFIRMATION MODAL */}
      <AnimatePresence>
        {showAppLogoutModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setShowAppLogoutModal(false)} />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full space-y-4 shadow-xl"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl shrink-0">
                  <LogOut className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Cerrar Sesión</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">¿Deseas salir del sistema de reparto?</p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAppLogoutModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer"
                >
                  Cerrar Sesión
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SUPERADMIN GLOBAL NETWORK MODAL */}
      <SuperAdminModal 
        isOpen={showSuperAdminModal}
        onClose={() => setShowSuperAdminModal(false)}
        currentUser={user}
      />

      {/* FLOATING WHATSAPP SUPPORT BUTTON */}
      <WhatsAppButton />

      {/* SPECIAL MEDIA PRINT STYLING HELPER */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          header, nav, .print\\:hidden {
            display: none !important;
          }
          main {
            padding: 0 !important;
            margin: 0 !important;
          }
          #hoja-reparto-impresion {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
        }
      `}</style>

    </div>
  );
}
