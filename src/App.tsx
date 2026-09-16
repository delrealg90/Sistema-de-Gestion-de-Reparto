/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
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
  getInventoryMovements,
  DEFAULT_CONFIG,
  getPOSSales,
  savePOSSales,
  getProduccionLogs,
  saveProduccionLogs,
  getCompras,
  saveCompras,
  getNominas,
  saveNominas,
  saveNomina,
  deleteNomina
} from './utils/storage';
import { Tienda, RepartoDia, ConfigGeneral, UserAccount, RegistroNomina } from './types';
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
import NominasView from './components/NominasView';
import ShareModal from './components/ShareModal';
import InstallModal from './components/InstallModal';
import WhatsAppButton from './components/WhatsAppButton';
import SyncQueueNotification from './components/SyncQueueNotification';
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
  ShieldCheck,
  Package,
  ShoppingCart,
  Truck,
  Users,
  ArrowLeft,
  CloudUpload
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
  listenNominas,
  setFirebaseNomina,
  deleteFirebaseNomina,
  listenAccounts,
  setFirebaseAccount,
  createTenant,
  processPOSSyncQueue,
  db
} from './lib/firebase';
import { getScopedKey } from './utils/storage';
import { withTimeout } from './utils/asyncUtils';
import { syncQueue } from './utils/syncQueue';

export default function App() {
  // 1. BOOT & SPLASH STATE
  const [showSplash, setShowSplash] = useState(true);
  const [isAppMounted, setIsAppMounted] = useState(false);

  // 2. USER STATE (Critical Persistence)
  const [user, setUser] = useState<UserAccount | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const stored = localStorage.getItem('t_control_logged_user');
      if (stored && stored !== 'undefined' && stored !== 'null') {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object' && !parsed.isGuest) {
          return {
            ...parsed,
            tenantId: parsed.tenantId || 'tenant_default',
            status: parsed.status || 'activo'
          };
        }
      }
    } catch (e) {
      console.warn('[BOOT] User state parse error:', e);
    }
    return null;
  });

  const userRef = useRef<UserAccount | null>(user);
  useEffect(() => { userRef.current = user; }, [user]);

  // Synchronous tenant resolution to hydrate state on the very first render tick
  const initialTenantId = (() => {
    if (typeof window === 'undefined') return 'tenant_default';
    try {
      const stored = localStorage.getItem('t_control_logged_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed?.tenantId || 'tenant_default';
      }
    } catch {}
    return 'tenant_default';
  })();

  // 3. SECURITY STATE
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (sessionStorage.getItem('t_control_session_unlocked') === 'true') return false;
    const stored = localStorage.getItem('t_control_logged_user');
    if (stored && stored !== 'undefined' && stored !== 'null') {
      sessionStorage.setItem('t_control_session_unlocked', 'true');
      return false;
    }
    return false;
  });

  // 4. BUSINESS DATA STATE (Hydrated synchronously for immediate, zero-lag UI rendering)
  const [config, setConfig] = useState<ConfigGeneral>(() => {
    try {
      return getConfig(initialTenantId) || DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });
  const [tiendas, setTiendas] = useState<Tienda[]>(() => {
    try {
      return getTiendas(initialTenantId) || [];
    } catch {
      return [];
    }
  });
  const [repartos, setRepartos] = useState<RepartoDia[]>(() => {
    try {
      return getRepartos(initialTenantId) || [];
    } catch {
      return [];
    }
  });
  const [posSales, setPosSales] = useState<any[]>(() => {
    try {
      return getPOSSales(initialTenantId) || [];
    } catch {
      return [];
    }
  });
  const [produccionLogs, setProduccionLogs] = useState<any[]>(() => {
    try {
      return getProduccionLogs(initialTenantId) || [];
    } catch {
      return [];
    }
  });
  const [compras, setCompras] = useState<any[]>(() => {
    try {
      return getCompras(initialTenantId) || [];
    } catch {
      return [];
    }
  });
  const [nominas, setNominas] = useState<RegistroNomina[]>(() => {
    try {
      return getNominas(initialTenantId) || [];
    } catch {
      return [];
    }
  });
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [repartoActual, setRepartoActual] = useState<RepartoDia | null>(() => {
    try {
      const activeId = getRepartoActualId(initialTenantId);
      if (activeId) {
        const loadedRepartos = getRepartos(initialTenantId);
        const active = loadedRepartos.find(r => r.id === activeId);
        if (active && !active.completado) return active;
      }
    } catch {}
    return null;
  });

  // 5. UI FLOW STATE (Flat modular navigation)
  const [activeTab, setActiveTab] = useState<'inicio' | 'venta' | 'reparto' | 'produccion' | 'caja' | 'compras' | 'clientes' | 'historial' | 'ajustes' | 'superadmin' | 'nominas'>('inicio');

  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState({ title: '', body: '' });
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [showAppLogoutModal, setShowAppLogoutModal] = useState(false);
  const [showSuperAdminModal, setShowSuperAdminModal] = useState(false);
  const [isForcingSync, setIsForcingSync] = useState(false);
  const [headerQueueCount, setHeaderQueueCount] = useState(() => syncQueue.count());
  const [isHeaderSyncing, setIsHeaderSyncing] = useState(() => syncQueue.isBusy());

  // Mount tracking: Marks the application as mounted to coordinate post-mount tasks
  useEffect(() => {
    setIsAppMounted(true);
  }, []);

  // Header queue tracking
  useEffect(() => {
    const updateHeaderQueue = () => {
      setHeaderQueueCount(syncQueue.count());
      setIsHeaderSyncing(syncQueue.isBusy());
    };
    window.addEventListener('t_control_sync_queue_changed', updateHeaderQueue);
    window.addEventListener('t_control_pos_sync', updateHeaderQueue);
    window.addEventListener('t_control_sync_started', updateHeaderQueue);
    window.addEventListener('t_control_sync_completed_all', updateHeaderQueue);
    return () => {
      window.removeEventListener('t_control_sync_queue_changed', updateHeaderQueue);
      window.removeEventListener('t_control_pos_sync', updateHeaderQueue);
      window.removeEventListener('t_control_sync_started', updateHeaderQueue);
      window.removeEventListener('t_control_sync_completed_all', updateHeaderQueue);
    };
  }, []);

  // Online / Offline & Sync Queue automatic flush listener
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      const pendingCount = syncQueue.count();
      if (pendingCount > 0) {
        syncQueue.notifyNetworkRecovery();
      }
      syncQueue.processQueue().catch(() => {});
      if (userRef.current?.tenantId) {
        processPOSSyncQueue(userRef.current.tenantId, userRef.current.uid).catch(() => {});
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      setToastMessage({
        title: 'Modo Sin Conexión',
        body: 'Trabajando en modo local seguro: las ventas y cambios se guardarán en tu dispositivo y se sincronizarán al volver a tener internet.'
      });
      setShowToast(true);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        syncQueue.processQueue().catch(() => {});
        if (userRef.current?.tenantId) {
          processPOSSyncQueue(userRef.current.tenantId, userRef.current.uid).catch(() => {});
        }
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Initial check on mount
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      if (syncQueue.count() > 0) {
        syncQueue.notifyNetworkRecovery();
      }
      syncQueue.processQueue().catch(() => {});
      if (userRef.current?.tenantId) {
        processPOSSyncQueue(userRef.current.tenantId, userRef.current.uid).catch(() => {});
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Absolute safety timeout: Splash screen MUST close within 3.2s regardless of network conditions
  useEffect(() => {
    const splashLimitTimer = setTimeout(() => {
      setShowSplash(false);
    }, 3200);
    return () => clearTimeout(splashLimitTimer);
  }, []);

  // 6. STABLE CALLBACKS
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
      setUser(sanitizedUser);
    } else {
      userRef.current = null;
      localStorage.removeItem('t_control_logged_user');
      sessionStorage.removeItem('t_control_session_unlocked');
      setUser(null);
    }
  }, []);

  const handleSplashComplete = useCallback(() => {
    console.log('[BOOT] Splash Screen complete.');
    setShowSplash(false);
  }, []);

  const handleAuthSuccess = useCallback((userInfo: any) => {
    persistUserSession(userInfo as any);
    setIsLocked(false);
  }, [persistUserSession]);

  // 7. BACKGROUND DATA SYNC (Updates storage and ensures memory cache integrity on tenant switch)
  useEffect(() => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    let isMounted = true;

    async function syncTenantStorage() {
      try {
        await withTimeout(
          () => initializeStorage(activeTenantId),
          1500,
          undefined,
          'syncTenantStorage.initializeStorage'
        );

        // Verify and refresh state if tenant was switched
        const savedConfig = await withTimeout(
          () => getConfig(activeTenantId),
          1500,
          DEFAULT_CONFIG,
          'syncTenantStorage.getConfig'
        );
        if (isMounted) setConfig(savedConfig || DEFAULT_CONFIG);

        const loadedTiendas = await withTimeout(
          () => getTiendas(activeTenantId),
          1500,
          [],
          'syncTenantStorage.getTiendas'
        );
        if (isMounted) setTiendas(loadedTiendas || []);

        const loadedRepartos = await withTimeout(
          () => getRepartos(activeTenantId),
          1500,
          [],
          'syncTenantStorage.getRepartos'
        );
        if (isMounted) setRepartos(loadedRepartos || []);

        const loadedSales = await withTimeout(
          () => getPOSSales(activeTenantId),
          1500,
          [],
          'syncTenantStorage.getPOSSales'
        );
        const loadedLogs = await withTimeout(
          () => getProduccionLogs(activeTenantId),
          1500,
          [],
          'syncTenantStorage.getProduccionLogs'
        );
        const loadedComps = await withTimeout(
          () => getCompras(activeTenantId),
          1500,
          [],
          'syncTenantStorage.getCompras'
        );
        const loadedNoms = await withTimeout(
          () => getNominas(activeTenantId),
          1500,
          [],
          'syncTenantStorage.getNominas'
        );

        if (isMounted) {
          setPosSales(loadedSales || []);
          setProduccionLogs(loadedLogs || []);
          setCompras(loadedComps || []);
          setNominas(loadedNoms || []);
        }

        const activeId = await withTimeout(
          () => getRepartoActualId(activeTenantId),
          1500,
          null,
          'syncTenantStorage.getRepartoActualId'
        );
        if (activeId && loadedRepartos && isMounted) {
          const active = loadedRepartos.find(r => r.id === activeId);
          if (active && !active.completado) setRepartoActual(active);
        }
      } catch (e) {
        console.error('[BOOT] Error during background data sync:', e);
      }
    }

    syncTenantStorage();

    return () => {
      isMounted = false;
    };
  }, [user?.tenantId]);

  // 8. AUTHENTICATION & SYNC LAYER (Protected against hanging promises)
  useEffect(() => {
    let isMounted = true;

    if (!Capacitor.isNativePlatform()) {
      withTimeout(checkAuthRedirectResult(), 3500, null, 'checkAuthRedirectResult')
        .then((redirectUser) => {
          if (redirectUser && isMounted) persistUserSession(redirectUser);
        })
        .catch(err => console.warn('[AUTH] Redirect check failed:', err));
    }

    const unsubscribe = onAuthUserChanged(async (firebaseUser) => {
      const activeLocalUser = userRef.current;
      if (firebaseUser) {
        if (!activeLocalUser || activeLocalUser.uid !== firebaseUser.uid) {
          try {
            const profile = await withTimeout(
              getUserProfile(firebaseUser.uid),
              3500,
              null,
              'onAuthUserChanged.getUserProfile'
            );
            if (profile) {
              if (profile.status === 'inactivo') {
                await withTimeout(logoutFirebase(), 2000, undefined, 'logoutFirebase').catch(() => {});
                return;
              }
              if (isMounted) persistUserSession(profile);
            } else {
              const autoTenantId = await withTimeout(
                createTenant('Mi Tortillería', firebaseUser.uid),
                3500,
                'tenant_default',
                'onAuthUserChanged.createTenant'
              );
              const autoProfile: UserAccount = {
                uid: firebaseUser.uid,
                tenantId: autoTenantId,
                email: firebaseUser.email || '',
                nombre: firebaseUser.displayName || 'Usuario de Google',
                role: 'repartidor',
                status: 'activo',
                tortilleria: 'Mi Tortillería',
                pin: Math.floor(1000 + Math.random() * 9000).toString(),
                photoURL: firebaseUser.photoURL || '',
                authProvider: firebaseUser.providerData?.[0]?.providerId || 'google.com',
                lastLoginAt: new Date().toISOString(),
                createdAt: new Date().toISOString()
              };
              await withTimeout(
                setDoc(doc(db, 'usuarios', firebaseUser.uid), autoProfile),
                3000,
                undefined,
                'onAuthUserChanged.setDoc'
              ).catch(() => {});
              if (isMounted) persistUserSession(autoProfile);
            }
          } catch (e) { console.warn('[AUTH] Sync error:', e); }
        }
      }
    });

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 't_control_logged_user' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && parsed.uid !== userRef.current?.uid && isMounted) setUser(parsed);
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener('storage', handleStorage);
    };
  }, [persistUserSession]);

  // 9. FIRESTORE SYNC (Real-time listeners)
  const userSyncKey = user && !user.isGuest ? (user.tenantId || user.uid) : null;

  useEffect(() => {
    if (!userSyncKey || !user?.tenantId) return;

    const unsubs = [
      listenConfig(user.tenantId, (cfg) => {
        setConfig(cfg);
        saveConfig(cfg, user.tenantId);
      }),
      listenTiendas(user.tenantId, (tds) => {
        setTiendas(tds);
        saveTiendas(tds, user.tenantId);
      }),
      listenRepartos(user.tenantId, (reps) => {
        setRepartos(reps);
        saveRepartos(reps, user.tenantId);

        const activeId = getRepartoActualId(user.tenantId);
        if (activeId) {
          const active = reps.find(r => r.id === activeId);
          if (active && !active.completado) setRepartoActual(active);
          else { setRepartoActual(null); setRepartoActualId(null, user.tenantId); }
        }
      }),
      listenPOSSales(user.tenantId, (fVentas) => {
        if (fVentas && fVentas.length > 0) {
          setPosSales(fVentas);
          syncRemotePOSVentasLocally(fVentas, user.tenantId);
        }
      }),
      listenProduccion(user.tenantId, (logs) => {
        setProduccionLogs(logs);
        saveProduccionLogs(logs, user.tenantId);
      }),
      listenCompras(user.tenantId, (comps) => {
        setCompras(comps);
        saveCompras(comps, user.tenantId);
      }),
      listenNominas(user.tenantId, (noms) => {
        setNominas(noms);
        saveNominas(noms, user.tenantId);
      }),
      listenAccounts(user.tenantId, setAccounts)
    ];

    return () => unsubs.forEach(u => u());
  }, [userSyncKey]);

  // 10. DELAYED FIRESTORE DATABASE SEEDING
  // Explicitly deferred until AFTER the application has successfully mounted and rendered its UI,
  // preventing network round-trips and DB writes from competing with the initial render or blocking UI responsiveness.
  const hasSeededRef = useRef(false);

  useEffect(() => {
    // Only proceed once the app is mounted and we have an authenticated user with a tenant
    if (!isAppMounted || !user?.tenantId || user.isGuest || hasSeededRef.current) return;

    let timerId: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;

    const executeSeed = () => {
      if (hasSeededRef.current) return;
      hasSeededRef.current = true;
      console.log('[SEED] App successfully mounted. Executing delayed background database seeding for tenant:', user.tenantId);

      withTimeout(
        seedDatabaseIfEmpty(config, tiendas, repartos, user.tenantId, user.uid),
        5000,
        undefined,
        'delayedSeedDatabaseIfEmpty'
      ).catch((err) => {
        console.warn('[SEED] Delayed background seed completed or bypassed:', err);
      });
    };

    // Delay by 2.5s and schedule during idle time to guarantee zero UI interference
    timerId = setTimeout(() => {
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        idleId = (window as any).requestIdleCallback(executeSeed, { timeout: 3000 });
      } else {
        executeSeed();
      }
    }, 2500);

    return () => {
      if (timerId) clearTimeout(timerId);
      if (idleId && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        (window as any).cancelIdleCallback(idleId);
      }
    };
  }, [isAppMounted, user?.tenantId, user?.isGuest, user?.uid, config, tiendas, repartos]);

  // 11. HANDLERS (Business Logic)
  const handleLogout = async () => {
    persistUserSession(null);
    try { await logoutFirebase(); } catch {}
    setIsLocked(false); setShowAppLogoutModal(false);
  };

  const handleRegistrarVenta = useCallback(async (venta: any) => {
    if (!venta?.id) return;
    const activeTenantId = userRef.current?.tenantId || user?.tenantId || 'tenant_default';
    const activeUserId = userRef.current?.uid || user?.uid || 'unknown';
    setPosSales(prev => prev.some(s => s.id === venta.id) ? prev : [venta, ...prev]);
    const currentSales = getPOSSales(activeTenantId);
    if (!currentSales.some(s => s.id === venta.id)) {
      savePOSSales([venta, ...currentSales], activeTenantId);
    }
    recordCashTransactionForSale(venta, activeTenantId);
    recordInventoryMovementsForSale(venta, activeTenantId);

    // Enqueue operation into the persistent syncQueue if not yet confirmed synced
    if (activeTenantId && !venta.synced) {
      syncQueue.enqueue({
        entity: 'pos_venta',
        entityId: venta.id,
        operation: 'CREATE',
        payload: venta,
        tenantId: activeTenantId,
        userId: activeUserId,
        summary: `Venta Mostrador: $${(Number(venta.total) || 0).toFixed(2)} (${venta.clienteNombre || 'Público general'})`
      });

      // Attempt immediate processing if online
      if (typeof navigator === 'undefined' || navigator.onLine) {
        syncQueue.processQueue().catch((err) => {
          console.warn('[SyncQueue] Immediate queue processing deferred:', err);
        });
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('t_control_pos_sync'));
    }
  }, [user]);

  const handleIniciarReparto = (fecha: string, repartidor: string, ruta: string) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevo = iniciarNuevoReparto(fecha, repartidor, ruta, tiendas, config!);
    setRepartoActual(nuevo);
    setRepartoActualId(nuevo.id, activeTenantId);
    const nuevos = [nuevo, ...repartos];
    setRepartos(nuevos);
    saveRepartos(nuevos, activeTenantId);
    if (user?.tenantId) {
      setFirebaseReparto(nuevo, activeTenantId, user.uid);
      syncQueue.enqueue({
        entity: 'reparto',
        entityId: nuevo.id,
        operation: 'CREATE',
        payload: nuevo,
        tenantId: activeTenantId,
        userId: user.uid,
        summary: `Inicio de Reparto: ${repartidor || 'Ruta'} (${fecha})`
      });
      if (navigator.onLine) syncQueue.processQueue().catch(() => {});
    }
  };

  const handleActualizarReparto = (updatedReparto: RepartoDia) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    setRepartoActual(updatedReparto);
    const nuevos = repartos.map(r => r.id === updatedReparto.id ? updatedReparto : r);
    setRepartos(nuevos);
    saveRepartos(nuevos, activeTenantId);
    if (user?.tenantId) {
      setFirebaseReparto(updatedReparto, activeTenantId, user.uid);
      syncQueue.enqueue({
        entity: 'reparto',
        entityId: updatedReparto.id,
        operation: 'UPDATE',
        payload: updatedReparto,
        tenantId: activeTenantId,
        userId: user.uid,
        summary: `Actualización de Reparto: ${updatedReparto.repartidor || 'Ruta'}`
      });
      if (navigator.onLine) syncQueue.processQueue().catch(() => {});
    }
  };

  const handleCerrarReparto = (finalRepartoObj?: RepartoDia, options?: { keepInCierreView?: boolean }) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const target = finalRepartoObj || repartoActual;
    if (!target) return;
    const cerrado: RepartoDia = { ...target, completado: true, updatedAt: new Date().toISOString() };
    const nuevos = repartos.map(r => r.id === cerrado.id ? cerrado : r);
    setRepartos(nuevos);
    saveRepartos(nuevos, activeTenantId);
    setRepartoActual(null);
    setRepartoActualId(null, activeTenantId);
    if (user?.tenantId) {
      setFirebaseReparto(cerrado, activeTenantId, user.uid);
      syncQueue.enqueue({
        entity: 'reparto',
        entityId: cerrado.id,
        operation: 'UPDATE',
        payload: cerrado,
        tenantId: activeTenantId,
        userId: user.uid,
        summary: `Cierre de Reparto: ${cerrado.repartidor || 'Ruta'} (${cerrado.fecha})`
      });
      if (navigator.onLine) syncQueue.processQueue().catch(() => {});
    }
    if (!options?.keepInCierreView) { setActiveTab('inicio'); }
  };

  const handleAgregarProduccion = (log: any) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevas = [log, ...produccionLogs];
    setProduccionLogs(nuevas);
    saveProduccionLogs(nuevas, activeTenantId);
    if (user?.tenantId) {
      setFirebaseProduccion(log, activeTenantId, user.uid);
      syncQueue.enqueue({
        entity: 'produccion',
        entityId: log.id,
        operation: 'CREATE',
        payload: log,
        tenantId: activeTenantId,
        userId: user.uid,
        summary: `Producción de masa: ${log.kilosTotales || log.kilosHarina || ''} kg`
      });
      if (navigator.onLine) syncQueue.processQueue().catch(() => {});
    }
  };

  const handleEliminarProduccion = (id: string) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevas = produccionLogs.filter(l => l.id !== id);
    setProduccionLogs(nuevas);
    saveProduccionLogs(nuevas, activeTenantId);
  };

  const handleRegistrarCompra = (compra: any) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevas = [compra, ...compras];
    setCompras(nuevas);
    saveCompras(nuevas, activeTenantId);
    if (user?.tenantId) {
      setFirebaseCompra(compra, activeTenantId, user.uid);
      syncQueue.enqueue({
        entity: 'compra',
        entityId: compra.id,
        operation: 'CREATE',
        payload: compra,
        tenantId: activeTenantId,
        userId: user.uid,
        summary: `Gasto / Compra: ${compra.concepto || 'Insumo'} ($${compra.montoTotal || compra.monto || 0})`
      });
      if (navigator.onLine) syncQueue.processQueue().catch(() => {});
    }
  };

  const handleEliminarCompra = (id: string) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevas = compras.filter(c => c.id !== id);
    setCompras(nuevas);
    saveCompras(nuevas, activeTenantId);
  };

  const handleRegistrarNomina = (nomina: RegistroNomina) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevas = [nomina, ...nominas];
    setNominas(nuevas);
    saveNomina(nomina, activeTenantId);
    if (user?.tenantId) {
      setFirebaseNomina(nomina, activeTenantId, user.uid);
      syncQueue.enqueue({
        entity: 'nomina',
        entityId: nomina.id,
        operation: 'CREATE',
        payload: nomina,
        tenantId: activeTenantId,
        userId: user.uid,
        summary: `Pago de Nómina: ${nomina.empleadoNombre || 'Personal'} ($${nomina.netoAPagar || 0})`
      });
      if (navigator.onLine) syncQueue.processQueue().catch(() => {});
    }
  };

  const handleEliminarNomina = (id: string) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevas = nominas.filter(n => n.id !== id);
    setNominas(nuevas);
    deleteNomina(id, activeTenantId);
    if (user && !user.isGuest) deleteFirebaseNomina(id).catch(e => console.warn('[NOMINAS] Delete error:', e));
  };

  const handleActualizarNomina = (nomina: RegistroNomina) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevas = nominas.map(n => n.id === nomina.id ? nomina : n);
    setNominas(nuevas);
    saveNomina(nomina, activeTenantId);
    if (user?.tenantId) {
      setFirebaseNomina(nomina, activeTenantId, user.uid);
      syncQueue.enqueue({
        entity: 'nomina',
        entityId: nomina.id,
        operation: 'UPDATE',
        payload: nomina,
        tenantId: activeTenantId,
        userId: user.uid,
        summary: `Modificación de Nómina: ${nomina.empleadoNombre || 'Personal'}`
      });
      if (navigator.onLine) syncQueue.processQueue().catch(() => {});
    }
  };

  const handleCreateUser = (newUser: UserAccount) => { if (user?.tenantId) setFirebaseAccount(newUser, user.tenantId); };

  const handleCancelarReparto = () => {
    if (!repartoActual) return;
    const id = repartoActual.id;
    setRepartos(repartos.filter(r => r.id !== id));
    saveRepartos(repartos.filter(r => r.id !== id), user?.tenantId);
    setRepartoActual(null); setRepartoActualId(null, user?.tenantId);
    if (user && !user.isGuest) deleteFirebaseReparto(id);
  };

  const handleEliminarReparto = (id: string) => {
    setRepartos(repartos.filter(r => r.id !== id));
    saveRepartos(repartos.filter(r => r.id !== id), user?.tenantId);
    if (repartoActual?.id === id) { setRepartoActual(null); setRepartoActualId(null, user?.tenantId); }
    if (user && !user.isGuest) deleteFirebaseReparto(id);
  };

  const handleAgregarTienda = (nuevaTienda: Omit<Tienda, 'id' | 'activo'>) => {
    const tId = 'tienda-' + Date.now();
    const tComp: Tienda = { ...nuevaTienda, id: tId, activo: true };
    setTiendas(p => { const n = [...p, tComp]; saveTiendas(n, user?.tenantId); return n; });
    if (user?.tenantId) setFirebaseTienda(tComp, user.tenantId, user.uid);
  };

  const handleActualizarTienda = (tAct: Tienda) => {
    setTiendas(p => { const n = p.map(t => t.id === tAct.id ? tAct : t); saveTiendas(n, user?.tenantId); return n; });
    if (user?.tenantId) setFirebaseTienda(tAct, user.tenantId, user.uid);
  };

  const handleEliminarTienda = async (id: string) => {
    setTiendas(p => { const n = p.filter(t => t.id !== id); saveTiendas(n, user?.tenantId); return n; });
    if (user && !user.isGuest) await deleteFirebaseTienda(id).catch(() => {});
  };

  const handleSaveConfig = (nCfg: ConfigGeneral) => { setConfig(nCfg); saveConfig(nCfg, user?.tenantId); if (user?.tenantId) updateFirebaseConfig(nCfg, user.tenantId, user.uid); };
  const handleClearHistoryOnly = async () => { limpiarHistorialOperativo(user?.tenantId); setRepartoActual(null); setRepartos([]); setPosSales([]); setProduccionLogs([]); setCompras([]); setNominas([]); saveNominas([], user?.tenantId); };
  const handleClearAllData = async () => {
    const n = limpiarTodoDeFabrica(user?.tenantId, config?.nombreTortilleria);
    setRepartoActual(null);
    setRepartos([]);
    setTiendas([]);
    setPosSales([]);
    setProduccionLogs([]);
    setCompras([]);
    setNominas([]);
    saveNominas([], user?.tenantId);
    setConfig(n);
  };

  const handleForceSync = async () => {
    if (isForcingSync || !user?.tenantId) return;
    setIsForcingSync(true);
    try {
      await syncQueue.processQueue().catch(() => {});
      const res = await withTimeout(
        forceSyncDatabase(config, tiendas, repartos, user.tenantId, user.uid),
        8000,
        {
          success: false,
          isOnline: false,
          syncedTiendas: 0,
          syncedRepartos: 0,
          syncedConfig: false,
          pendingChangesPushed: 0,
          message: 'Tiempo de espera agotado al sincronizar',
          timestamp: new Date().toLocaleTimeString()
        },
        'forceSyncDatabase'
      );
      setToastMessage({ title: 'Sincronización', body: res.message }); setShowToast(true);
    } catch { setToastMessage({ title: 'Error', body: 'Fallo al sincronizar.' }); setShowToast(true); }
    finally { setIsForcingSync(false); }
  };

  const [darkMode, setDarkMode] = useState(() => { return typeof window !== 'undefined' ? localStorage.getItem('reparto_dark_mode') === 'true' : false; });
  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark'); else document.documentElement.classList.remove('dark');
    localStorage.setItem('reparto_dark_mode', String(darkMode));
  }, [darkMode]);

  // Modo de alto contraste para visibilidad bajo luz solar directa
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isHighContrast = localStorage.getItem('tcontrol_high_contrast') === 'true';
      if (isHighContrast) {
        document.body.classList.add('high-contrast');
        document.documentElement.classList.add('high-contrast');
      }
    }
  }, []);

  const userRole = user?.isGuest ? 'repartidor' : (user?.role || 'repartidor');

  // DIRECT TABS CONFIGURATION (Eliminated 'Más' sub-menu)
  const allTabs = useMemo(() => [
    { id: 'inicio' as const, label: 'Inicio', Icon: LayoutDashboard, roles: ['administrador', 'repartidor', 'cajero', 'produccion'] },
    { id: 'venta' as const, label: 'Venta', Icon: ShoppingCart, roles: ['administrador', 'cajero'] },
    { id: 'reparto' as const, label: 'Reparto', Icon: Truck, roles: ['administrador', 'repartidor'] },
    { id: 'produccion' as const, label: 'Producción', Icon: Layers, roles: ['administrador', 'produccion'] },
    { id: 'caja' as const, label: 'Caja', Icon: Coins, roles: ['administrador', 'cajero'] },
  ], []);

  const visibleTabs = useMemo(() => allTabs.filter(tab => tab.roles.includes(userRole)), [allTabs, userRole]);

  // UX: Default tab depends on role
  useEffect(() => {
    if (!showSplash && user) {
      if (userRole === 'repartidor') setActiveTab('reparto');
      else if (userRole === 'cajero') setActiveTab('venta');
      else if (userRole === 'produccion') setActiveTab('produccion');
      else setActiveTab('inicio');
    }
  }, [showSplash, userRole]);

  const isSuperAdminUser = user?.email?.toLowerCase().trim() === 'delrealg90@gmail.com' || userRole === 'administrador';

  // 11. RENDER LOGIC
  if (showSplash) return <SplashScreen onComplete={handleSplashComplete} />;

  if (!config) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-gray-500 font-medium font-mono uppercase tracking-widest">Iniciando Base de Datos...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen onSuccess={handleAuthSuccess} isOnline={isOnline} onOpenShareModal={() => setIsShareModalOpen(true)} onOpenInstallModal={() => setIsInstallModalOpen(true)} />
        <ShareModal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} tortilleriaName={config?.nombreTortilleria} />
        <InstallModal isOpen={isInstallModalOpen} onClose={() => setIsInstallModalOpen(false)} deferredPrompt={deferredPrompt} onInstallSuccess={() => setDeferredPrompt(null)} onOpenShareModal={() => setIsShareModalOpen(true)} />
      </>
    );
  }

  if (isLocked) return <LockScreen user={user} onUnlock={() => setIsLocked(false)} onLogout={handleLogout} />;

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="fixed top-4 right-4 left-4 sm:left-auto sm:w-full sm:max-w-md z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xl flex gap-3 items-start">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0"><CheckCircle2 className="w-5 h-5" /></div>
            <div className="flex-1">
              <h4 className="text-xs font-extrabold uppercase tracking-wider">{toastMessage.title}</h4>
              <p className="text-[11px] font-medium leading-relaxed">{toastMessage.body}</p>
            </div>
            <button onClick={() => setShowToast(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg shrink-0"><X className="w-4 h-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Visual Sync Queue Notification & Recovery Monitor */}
      <SyncQueueNotification 
        isOnline={isOnline} 
        tenantId={user?.tenantId} 
        onForceSyncRequested={handleForceSync} 
      />

      <header className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-30 print:hidden h-14 flex items-center px-4 sm:px-6">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-emerald-600 text-white rounded-lg flex items-center justify-center shrink-0 shadow-xs">
              <Flame className="w-4 h-4 fill-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-none truncate max-w-[130px] sm:max-w-none">
                  {config.nombreTortilleria}
                </h1>
                
                {/* Visual Online/Offline & Sync Queue status pill */}
                <button
                  type="button"
                  onClick={() => {
                    syncQueue.notifyNetworkRecovery();
                    if (isOnline && headerQueueCount > 0) {
                      handleForceSync();
                    }
                  }}
                  title={
                    !isOnline
                      ? `Modo Sin Conexión (${headerQueueCount} pendientes localmente). Clic para ver detalles.`
                      : isHeaderSyncing
                      ? `Sincronizando operaciones con Firestore... (${headerQueueCount} restantes)`
                      : headerQueueCount > 0
                      ? `En línea con ${headerQueueCount} operaciones por sincronizar. Clic para forzar subida.`
                      : 'En línea · Todos los registros sincronizados con la nube'
                  }
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold transition-all cursor-pointer select-none ${
                    !isOnline
                      ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-200'
                      : isHeaderSyncing
                      ? 'bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800 animate-pulse'
                      : headerQueueCount > 0
                      ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 hover:bg-amber-100'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 hover:bg-emerald-100'
                  }`}
                >
                  {!isOnline ? (
                    <>
                      <WifiOff className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="hidden xs:inline">Sin red</span>
                      {headerQueueCount > 0 && (
                        <span className="text-[9px] bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100 px-1 rounded-full">
                          {headerQueueCount}
                        </span>
                      )}
                    </>
                  ) : isHeaderSyncing ? (
                    <>
                      <RefreshCw className="w-2.5 h-2.5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
                      <span>Subiendo...</span>
                    </>
                  ) : headerQueueCount > 0 ? (
                    <>
                      <CloudUpload className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>{headerQueueCount} pendientes</span>
                    </>
                  ) : (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="hidden sm:inline">En línea</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[10px] text-slate-400 font-medium leading-tight mt-0.5">TControl PRO</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-slate-700/50">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.nombre} className="w-4 h-4 rounded-full object-cover" />
              ) : (
                <div className="w-4 h-4 rounded-full bg-slate-300 dark:bg-slate-600 flex items-center justify-center text-[9px] font-bold text-slate-700 dark:text-slate-200">
                  {user.nombre.substring(0, 1)}
                </div>
              )}
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate max-w-[110px]">{user.nombre}</span>
              <span className="text-[10px] uppercase font-semibold text-slate-400">({userRole})</span>
            </div>

            {userRole === 'administrador' && (
              <button 
                onClick={() => setActiveTab('ajustes')} 
                title="Ajustes del sistema"
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'ajustes'
                    ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            <button 
              onClick={handleForceSync} 
              disabled={isForcingSync} 
              title="Sincronizar datos"
              className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isForcingSync ? 'animate-spin text-emerald-600' : ''}`} />
            </button>

            <button 
              onClick={() => setShowAppLogoutModal(true)} 
              title="Cerrar sesión"
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-28">
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.12 }}>
            {activeTab === 'inicio' && <DashboardView
              repartos={repartos}
              repartoActual={repartoActual}
              config={config}
              tiendas={tiendas}
              onStartRepartoRedirect={() => { setActiveTab('reparto'); }}
              onAddStoreRedirect={() => { setActiveTab('clientes'); }}
              user={user}
              onResumeReparto={(r) => { setRepartoActual(r); setRepartoActualId(r.id, user.tenantId); setActiveTab('reparto'); }}
              onOpenShareModal={() => setIsShareModalOpen(true)}
              onOpenInstallModal={() => setIsInstallModalOpen(true)}
              posSales={posSales}
              produccionLogs={produccionLogs}
              accounts={accounts}
              onRegistrarUsuario={handleCreateUser}
              onOpenSuperAdminModal={() => setShowSuperAdminModal(true)}
              onNavigateToPOS={() => { setActiveTab('venta'); }}
              onNavigateToProduccion={() => { setActiveTab('produccion'); }}
              onNavigateToCompras={() => { setActiveTab('compras'); }}
              onNavigateToCaja={() => { setActiveTab('caja'); }}
              onNavigateToClientes={() => { setActiveTab('clientes'); }}
              onNavigateToHistorial={() => { setActiveTab('historial'); }}
              onNavigateToAjustes={() => { setActiveTab('ajustes'); }}
              onNavigateToNominas={() => { setActiveTab('nominas'); }}
            />}

            {activeTab === 'venta' && <POSView config={config} user={user} isOnline={isOnline} ventasHoy={posSales} onRegistrarVenta={handleRegistrarVenta} tiendas={tiendas} />}

            {activeTab === 'reparto' && <RepartoSheet repartoActual={repartoActual} config={config} tiendas={tiendas} onIniciarReparto={handleIniciarReparto} onActualizarReparto={handleActualizarReparto} onCerrarReparto={handleCerrarReparto} onCancelarReparto={handleCancelarReparto} onSwitchToExpress={() => { setActiveTab('venta'); }} isOnline={isOnline} user={user} />}

            {activeTab === 'produccion' && (
              <div className="space-y-4">
                <ProduccionView config={config!} onNavigateToPurchases={() => setActiveTab('compras')} onSaveConfig={handleSaveConfig} user={user} isOnline={isOnline} registros={produccionLogs} onAgregarRegistro={handleAgregarProduccion} onEliminarRegistro={handleEliminarProduccion} compras={compras} />
              </div>
            )}

            {activeTab === 'caja' && (
              <div className="space-y-4">
                <CierreView repartoActual={repartoActual} repartos={repartos} config={config} onActualizarReparto={handleActualizarReparto} onCerrarReparto={handleCerrarReparto} isOnline={isOnline} user={user} />
              </div>
            )}

            {activeTab === 'compras' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                  <button onClick={() => setActiveTab('inicio')} className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer">
                    <ArrowLeft className="w-4 h-4" /> Volver al Inicio
                  </button>
                  <span className="text-xs font-semibold text-slate-400">Compras e Insumos</span>
                </div>
                <ComprasView config={config} user={user} isOnline={isOnline} compras={compras} onRegistrarCompra={handleRegistrarCompra} onEliminarCompra={handleEliminarCompra} />
              </div>
            )}

            {activeTab === 'nominas' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                  <button onClick={() => setActiveTab('inicio')} className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer">
                    <ArrowLeft className="w-4 h-4" /> Volver al Inicio
                  </button>
                  <span className="text-xs font-semibold text-slate-400">Gestión de Nóminas y Sueldos</span>
                </div>
                <NominasView
                  config={config}
                  user={user}
                  accounts={accounts}
                  nominas={nominas}
                  onRegistrarNomina={handleRegistrarNomina}
                  onEliminarNomina={handleEliminarNomina}
                  onActualizarNomina={handleActualizarNomina}
                  isOnline={isOnline}
                />
              </div>
            )}

            {activeTab === 'clientes' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                  <button onClick={() => setActiveTab('inicio')} className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer">
                    <ArrowLeft className="w-4 h-4" /> Volver al Inicio
                  </button>
                  <span className="text-xs font-semibold text-slate-400">Directorio de Clientes</span>
                </div>
                <StoreManager tiendas={tiendas} config={config} onAgregarTienda={handleAgregarTienda} onActualizarTienda={handleActualizarTienda} onEliminarTienda={handleEliminarTienda} />
              </div>
            )}

            {activeTab === 'historial' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                  <button onClick={() => setActiveTab('inicio')} className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer">
                    <ArrowLeft className="w-4 h-4" /> Volver al Inicio
                  </button>
                  <span className="text-xs font-semibold text-slate-400">Historial de Repartos</span>
                </div>
                <HistoryViewer repartos={repartos} config={config} onEliminarReparto={handleEliminarReparto} />
              </div>
            )}

            {activeTab === 'ajustes' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                  <button onClick={() => setActiveTab('inicio')} className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer">
                    <ArrowLeft className="w-4 h-4" /> Volver al Inicio
                  </button>
                  <span className="text-xs font-semibold text-slate-400">Ajustes del Sistema</span>
                </div>
                <SettingsPanel
                  config={config}
                  tiendas={tiendas}
                  repartos={repartos}
                  onSaveConfig={handleSaveConfig}
                  onSaveTiendas={setTiendas}
                  onSaveRepartos={setRepartos}
                  onClearAllData={handleClearAllData}
                  onClearHistoryOnly={handleClearHistoryOnly}
                  onLogout={handleLogout}
                  darkMode={darkMode}
                  onToggleDarkMode={() => setDarkMode(!darkMode)}
                  user={user}
                  onOpenShareModal={() => setIsShareModalOpen(true)}
                  onOpenInstallModal={() => setIsInstallModalOpen(true)}
                  onOpenSuperAdminModal={() => setShowSuperAdminModal(true)}
                  accounts={accounts}
                  onRegistrarUsuario={handleCreateUser}
                  nominas={nominas}
                  onRegistrarNomina={handleRegistrarNomina}
                  onEliminarNomina={handleEliminarNomina}
                  onActualizarNomina={handleActualizarNomina}
                  isOnline={isOnline}
                />
              </div>
            )}

            {activeTab === 'superadmin' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                  <button onClick={() => setActiveTab('inicio')} className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer">
                    <ArrowLeft className="w-4 h-4" /> Volver al Inicio
                  </button>
                  <span className="text-xs font-semibold text-slate-400">SuperAdmin</span>
                </div>
                <SuperAdminView currentUser={user} isModal={false} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-t border-slate-200/80 dark:border-slate-800 py-2 px-3 shadow-md z-30 print:hidden transition-colors duration-200">
        <div className="max-w-md mx-auto flex justify-around items-center">
          {visibleTabs.map((tab) => {
            const { Icon, label, id } = tab;
            const isActive = activeTab === id;
            return (
              <button 
                key={id} 
                onClick={() => setActiveTab(id)} 
                className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all relative cursor-pointer ${
                  isActive 
                    ? 'text-emerald-600 dark:text-emerald-400 font-bold' 
                    : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 font-medium'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5 shrink-0" />
                <span className="text-[11px] tracking-tight leading-none">{label}</span>
                {isActive && <motion.span layoutId="activeTabDot" className="absolute -top-1 w-1.5 h-1.5 bg-emerald-600 dark:bg-emerald-400 rounded-full" />}
              </button>
            );
          })}
        </div>
      </nav>

      <WhatsAppButton />

      <AnimatePresence>
        {showAppLogoutModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setShowAppLogoutModal(false)} />
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full space-y-4 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl shrink-0"><LogOut className="w-5 h-5" /></div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Cerrar Sesión</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">¿Deseas salir del sistema?</p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowAppLogoutModal(false)} className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200">Cancelar</button>
                <button onClick={handleLogout} className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs">Cerrar Sesión</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <SuperAdminModal isOpen={showSuperAdminModal} onClose={() => setShowSuperAdminModal(false)} currentUser={user} />

      <style>{`
        @media print {
          header, nav, .print\\:hidden { display: none !important; }
          main { padding: 0 !important; margin: 0 !important; }
        }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
