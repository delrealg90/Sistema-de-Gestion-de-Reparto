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
  saveCompras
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
  ShieldCheck,
  MoreHorizontal,
  Package,
  ShoppingCart,
  Truck,
  Users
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
import { withTimeout } from './utils/asyncUtils';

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

  // 5. UI FLOW STATE
  const [activeTab, setActiveTab] = useState<'inicio' | 'venta' | 'reparto' | 'inventario' | 'mas'>('inicio');
  const [masSubTab, setMasSubTab] = useState<'produccion' | 'compras' | 'clientes' | 'caja' | 'historial' | 'reportes' | 'ajustes' | 'superadmin'>('ajustes');

  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState({ title: '', body: '' });
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [showAppLogoutModal, setShowAppLogoutModal] = useState(false);
  const [showSuperAdminModal, setShowSuperAdminModal] = useState(false);
  const [isForcingSync, setIsForcingSync] = useState(false);

  // Mount tracking: Marks the application as mounted to coordinate post-mount tasks
  useEffect(() => {
    setIsAppMounted(true);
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

        if (isMounted) {
          setPosSales(loadedSales || []);
          setProduccionLogs(loadedLogs || []);
          setCompras(loadedComps || []);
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

  const handleRegistrarVenta = useCallback((venta: any) => {
    if (!venta?.id || !userRef.current?.tenantId) return;
    const activeTenantId = userRef.current.tenantId;
    setPosSales(prev => prev.some(s => s.id === venta.id) ? prev : [venta, ...prev]);
    const currentSales = getPOSSales(activeTenantId);
    if (!currentSales.some(s => s.id === venta.id)) {
      savePOSSales([venta, ...currentSales], activeTenantId);
    }
    recordCashTransactionForSale(venta, activeTenantId);
    recordInventoryMovementsForSale(venta, activeTenantId);
    setFirebasePOSSale(venta, activeTenantId, userRef.current.uid);
  }, []);

  const handleIniciarReparto = (fecha: string, repartidor: string, ruta: string) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevo = iniciarNuevoReparto(fecha, repartidor, ruta, tiendas, config!);
    setRepartoActual(nuevo);
    setRepartoActualId(nuevo.id, activeTenantId);
    const nuevos = [nuevo, ...repartos];
    setRepartos(nuevos);
    saveRepartos(nuevos, activeTenantId);
    if (user?.tenantId) setFirebaseReparto(nuevo, activeTenantId, user.uid);
  };

  const handleActualizarReparto = (updatedReparto: RepartoDia) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    setRepartoActual(updatedReparto);
    const nuevos = repartos.map(r => r.id === updatedReparto.id ? updatedReparto : r);
    setRepartos(nuevos);
    saveRepartos(nuevos, activeTenantId);
    if (user?.tenantId) setFirebaseReparto(updatedReparto, activeTenantId, user.uid);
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
    if (user?.tenantId) setFirebaseReparto(cerrado, activeTenantId, user.uid);
    if (!options?.keepInCierreView) { setActiveTab('inicio'); }
  };

  const handleAgregarProduccion = (log: any) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevas = [log, ...produccionLogs];
    setProduccionLogs(nuevas);
    saveProduccionLogs(nuevas, activeTenantId);
    if (user?.tenantId) setFirebaseProduccion(log, activeTenantId, user.uid);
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
    if (user?.tenantId) setFirebaseCompra(compra, activeTenantId, user.uid);
  };

  const handleEliminarCompra = (id: string) => {
    const activeTenantId = user?.tenantId || 'tenant_default';
    const nuevas = compras.filter(c => c.id !== id);
    setCompras(nuevas);
    saveCompras(nuevas, activeTenantId);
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
  const handleClearHistoryOnly = async () => { limpiarHistorialOperativo(user?.tenantId); setRepartoActual(null); setRepartos([]); setPosSales([]); setProduccionLogs([]); setCompras([]); };
  const handleClearAllData = async () => {
    const n = limpiarTodoDeFabrica(user?.tenantId, config?.nombreTortilleria);
    setRepartoActual(null);
    setRepartos([]);
    setTiendas([]);
    setPosSales([]);
    setProduccionLogs([]);
    setCompras([]);
    setConfig(n);
  };

  const handleForceSync = async () => {
    if (isForcingSync || !user?.tenantId) return;
    setIsForcingSync(true);
    try {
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

  const userRole = user?.isGuest ? 'repartidor' : (user?.role || 'repartidor');

  // HIERARCHICAL TABS CONFIGURATION
  const allTabs = useMemo(() => [
    { id: 'inicio' as const, label: 'Inicio', Icon: LayoutDashboard, roles: ['administrador', 'repartidor', 'cajero', 'produccion'] },
    { id: 'venta' as const, label: 'Venta', Icon: ShoppingCart, roles: ['administrador', 'cajero'] },
    { id: 'reparto' as const, label: 'Reparto', Icon: Truck, roles: ['administrador', 'repartidor'] },
    { id: 'inventario' as const, label: 'Inventario', Icon: Package, roles: ['administrador', 'produccion'] },
    { id: 'mas' as const, label: 'Más', Icon: MoreHorizontal, roles: ['administrador', 'repartidor', 'cajero', 'produccion'] },
  ], []);

  const visibleTabs = useMemo(() => allTabs.filter(tab => tab.roles.includes(userRole)), [allTabs, userRole]);

  // UX: Default tab depends on role
  useEffect(() => {
    if (!showSplash && user) {
      if (userRole === 'repartidor') setActiveTab('reparto');
      else if (userRole === 'cajero') setActiveTab('venta');
      else if (userRole === 'produccion') setActiveTab('inventario');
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

      <header className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 sticky top-0 z-30 shadow-xs print:hidden h-16 flex items-center px-4 sm:px-6">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="bg-emerald-600 text-white p-2 rounded-xl flex items-center justify-center shadow-xs"><Flame className="w-4 h-4 sm:w-5 sm:h-5 fill-white" /></div>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-black text-slate-950 dark:text-white tracking-tight leading-none uppercase truncate max-w-[120px] sm:max-w-none">{config.nombreTortilleria}</h1>
              <p className="text-[8px] sm:text-[9px] text-emerald-600 dark:text-emerald-400 font-bold uppercase mt-0.5">TControl PRO</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <div className="hidden md:flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/50">
              {user.photoURL ? <img src={user.photoURL} alt={user.nombre} className="w-5 h-5 rounded-full object-cover" /> : <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-[8px] font-black text-white uppercase">{user.nombre.substring(0, 2)}</div>}
              <span className="text-[11px] font-bold truncate max-w-[100px]">{user.nombre}</span>
            </div>
            <button onClick={handleForceSync} disabled={isForcingSync} className="p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"><RefreshCw className={`w-4 h-4 ${isForcingSync ? 'animate-spin' : ''}`} /></button>
            <button onClick={() => setShowAppLogoutModal(true)} className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-all"><LogOut className="w-4 h-4" /></button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-32">
        <AnimatePresence mode="wait">
          <motion.div key={activeTab === 'mas' ? `mas-${masSubTab}` : activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.15 }}>
            {activeTab === 'inicio' && <DashboardView
              repartos={repartos}
              repartoActual={repartoActual}
              config={config}
              tiendas={tiendas}
              onStartRepartoRedirect={() => { setActiveTab('reparto'); }}
              onAddStoreRedirect={() => { setActiveTab('mas'); setMasSubTab('clientes'); }}
              user={user}
              onResumeReparto={(r) => { setRepartoActual(r); setRepartoActualId(r.id, user.tenantId); setActiveTab('reparto'); }}
              onOpenShareModal={() => setIsShareModalOpen(true)}
              onOpenInstallModal={() => setIsInstallModalOpen(true)}
              posSales={posSales}
              accounts={accounts}
              onRegistrarUsuario={handleCreateUser}
              onOpenSuperAdminModal={() => setShowSuperAdminModal(true)}
              onNavigateToPOS={() => { setActiveTab('venta'); }}
              onNavigateToProduccion={() => { setActiveTab('mas'); setMasSubTab('produccion'); }}
            />}

            {activeTab === 'venta' && <POSView config={config} user={user} isOnline={isOnline} ventasHoy={posSales} onRegistrarVenta={handleRegistrarVenta} tiendas={tiendas} />}

            {activeTab === 'reparto' && <RepartoSheet repartoActual={repartoActual} config={config} tiendas={tiendas} onIniciarReparto={handleIniciarReparto} onActualizarReparto={handleActualizarReparto} onCerrarReparto={handleCerrarReparto} onCancelarReparto={handleCancelarReparto} onSwitchToExpress={() => { /* Potential sub-mode implementation */ }} isOnline={isOnline} user={user} />}

            {activeTab === 'inventario' && (
              <div className="space-y-6">
                <ProduccionView config={config!} onNavigateToPurchases={() => { setActiveTab('mas'); setMasSubTab('compras'); }} onSaveConfig={handleSaveConfig} user={user} isOnline={isOnline} registros={produccionLogs} onAgregarRegistro={handleAgregarProduccion} onEliminarRegistro={handleEliminarProduccion} compras={compras} />
              </div>
            )}

            {activeTab === 'mas' && (
              <div className="space-y-6">
                {/* Horizontal sub-navigation for "Más" */}
                <div className="flex overflow-x-auto no-scrollbar gap-2 pb-2">
                  {[
                    { id: 'ajustes', label: 'Ajustes', icon: Settings, roles: ['administrador'] },
                    { id: 'clientes', label: 'Clientes', icon: Users, roles: ['administrador'] },
                    { id: 'produccion', label: 'Producción', icon: Layers, roles: ['administrador', 'produccion'] },
                    { id: 'compras', label: 'Compras', icon: ShoppingBag, roles: ['administrador', 'cajero'] },
                    { id: 'historial', label: 'Historial', icon: History, roles: ['administrador', 'repartidor', 'cajero'] },
                    { id: 'caja', label: 'Caja', icon: Coins, roles: ['administrador', 'cajero'] },
                    { id: 'reportes', label: 'Reportes', icon: TrendingUp, roles: ['administrador'] },
                    { id: 'superadmin', label: 'Sistema', icon: ShieldCheck, roles: ['administrador'] },
                  ].filter(st => st.roles.includes(userRole)).map(st => (
                    <button
                      key={st.id}
                      onClick={() => setMasSubTab(st.id as any)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap border cursor-pointer ${
                        masSubTab === st.id
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <st.icon className="w-3.5 h-3.5" />
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="pt-2">
                  {masSubTab === 'ajustes' && <SettingsPanel config={config} tiendas={tiendas} repartos={repartos} onSaveConfig={handleSaveConfig} onSaveTiendas={setTiendas} onSaveRepartos={setRepartos} onClearAllData={handleClearAllData} onClearHistoryOnly={handleClearHistoryOnly} onLogout={handleLogout} darkMode={darkMode} onToggleDarkMode={() => setDarkMode(!darkMode)} user={user} onOpenShareModal={() => setIsShareModalOpen(true)} onOpenInstallModal={() => setIsInstallModalOpen(true)} onOpenSuperAdminModal={() => setShowSuperAdminModal(true)} />}
                  {masSubTab === 'clientes' && <StoreManager tiendas={tiendas} config={config} onAgregarTienda={handleAgregarTienda} onActualizarTienda={handleActualizarTienda} onEliminarTienda={handleEliminarTienda} />}
                  {masSubTab === 'produccion' && <ProduccionView config={config!} onNavigateToPurchases={() => setMasSubTab('compras')} onSaveConfig={handleSaveConfig} user={user} isOnline={isOnline} registros={produccionLogs} onAgregarRegistro={handleAgregarProduccion} onEliminarRegistro={handleEliminarProduccion} compras={compras} />}
                  {masSubTab === 'compras' && <ComprasView config={config} user={user} isOnline={isOnline} compras={compras} onRegistrarCompra={handleRegistrarCompra} onEliminarCompra={handleEliminarCompra} />}
                  {masSubTab === 'historial' && <HistoryViewer repartos={repartos} config={config} onEliminarReparto={handleEliminarReparto} />}
                  {masSubTab === 'caja' && <CierreView repartoActual={repartoActual} repartos={repartos} config={config} onActualizarReparto={handleActualizarReparto} onCerrarReparto={handleCerrarReparto} isOnline={isOnline} user={user} />}
                  {masSubTab === 'reportes' && (
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-gray-100 dark:border-slate-800 text-center">
                      <TrendingUp className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">Reportes Avanzados</h3>
                      <p className="text-sm text-slate-500 max-w-sm mx-auto mt-2">Módulo de analítica en desarrollo. Consulta los reportes rápidos en el Dashboard por el momento.</p>
                    </div>
                  )}
                  {masSubTab === 'superadmin' && <SuperAdminView currentUser={user} isModal={false} />}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 py-2.5 px-4 shadow-xl z-30 print:hidden transition-colors duration-200">
        <div className="max-w-md mx-auto flex justify-around items-center gap-2">
          {visibleTabs.map((tab) => {
            const { Icon, label, id } = tab;
            const isActive = activeTab === id;
            return (
              <button key={id} onClick={() => setActiveTab(id)} className={`flex flex-col items-center justify-center flex-1 py-1.5 px-1 rounded-2xl transition-all relative cursor-pointer ${isActive ? 'text-emerald-600 dark:text-emerald-400 font-extrabold scale-105' : 'text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300'}`}>
                <Icon className="w-5 h-5 mb-1 shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wide leading-none">{label}</span>
                {isActive && <motion.span layoutId="activeTabDot" className="absolute -top-1.5 w-1.5 h-1.5 bg-emerald-600 dark:bg-emerald-400 rounded-full" />}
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
