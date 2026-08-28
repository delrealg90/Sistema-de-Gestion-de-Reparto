/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
  getLocalDateString
} from './utils/storage';
import { Tienda, RepartoDia, ConfigGeneral, UserAccount } from './types';
import RepartoSheet from './components/RepartoSheet';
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
  Smartphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  listenConfig,
  updateFirebaseConfig,
  listenTiendas,
  setFirebaseTienda,
  deleteFirebaseTienda,
  listenRepartos,
  setFirebaseReparto,
  deleteFirebaseReparto,
  seedDatabaseIfEmpty
} from './lib/firebase';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<UserAccount | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('t_control_logged_user');
      return stored ? JSON.parse(stored) : null;
    }
    return null;
  });
  const [isLocked, setIsLocked] = useState(true);

  // Simplified 4-Tab core layout
  const [activeTab, setActiveTab] = useState<'control' | 'reparto' | 'operaciones' | 'tiendas'>('reparto');
  
  // Sub-tabs state for each workspace
  const [controlSubTab, setControlSubTab] = useState<'metrics' | 'history' | 'settings'>('metrics');
  const [repartoSubTab, setRepartoSubTab] = useState<'sheet' | 'close'>('sheet');
  const [operacionesSubTab, setOperacionesSubTab] = useState<'pos' | 'production' | 'purchases'>('pos');

  // Core local states
  const [config, setConfig] = useState<ConfigGeneral | null>(null);
  const [tiendas, setTiendas] = useState<Tienda[]>([]);
  const [repartos, setRepartos] = useState<RepartoDia[]>([]);
  const [repartoActual, setRepartoActual] = useState<RepartoDia | null>(null);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState({ title: '', body: '' });
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallApp = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(() => {
        setDeferredPrompt(null);
      });
    } else {
      setActiveTab('control');
      setControlSubTab('settings');
    }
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

  const userRole = user?.isGuest ? 'administrador' : (user?.role || 'repartidor');
  const visibleTabs = allTabs.filter(tab => tab.roles.includes(userRole));

  // Determine which sub-tabs are visible for the user's role
  const controlSubTabs = [
    { id: 'metrics' as const, label: '📈 Métricas', roles: ['administrador'] },
    { id: 'history' as const, label: '📁 Historial', roles: ['administrador', 'repartidor'] },
    { id: 'settings' as const, label: '⚙️ Ajustes', roles: ['administrador', 'repartidor', 'cajero', 'produccion'] },
  ].filter(sub => sub.roles.includes(userRole));

  const repartoSubTabs = [
    { id: 'sheet' as const, label: '🚚 Hoja de Reparto', roles: ['administrador', 'repartidor'] },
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

    const userRole = u.isGuest ? 'administrador' : u.role;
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
    initializeStorage();
    
    // 1. Load from localStorage immediately for instantaneous offline start
    const loadedConfig = getConfig();
    const loadedTiendas = getTiendas();
    const loadedRepartos = getRepartos();
    
    setConfig(loadedConfig);
    setTiendas(loadedTiendas);
    setRepartos(loadedRepartos);

    // Check if there is an ongoing reparto
    const activeId = getRepartoActualId();
    if (activeId) {
      const active = loadedRepartos.find(r => r.id === activeId);
      if (active && !active.completado) {
        setRepartoActual(active);
      } else {
        setRepartoActualId(null);
      }
    }
  }, []);

  // 2. Set up active real-time Firestore synchronization ONLY for registered users (non-guests)
  useEffect(() => {
    if (!user || user.isGuest || !config) {
      return;
    }

    // Async seed Firestore if it's currently empty
    seedDatabaseIfEmpty(config, tiendas, repartos);

    const unsubConfig = listenConfig((firebaseConfig) => {
      if (firebaseConfig) {
        setConfig(firebaseConfig);
        saveConfig(firebaseConfig);
      }
    });

    const unsubTiendas = listenTiendas((firebaseTiendas) => {
      if (firebaseTiendas) {
        setTiendas(firebaseTiendas);
        saveTiendas(firebaseTiendas);
      }
    });

    const unsubRepartos = listenRepartos((firebaseRepartos) => {
      if (firebaseRepartos) {
        setRepartos(firebaseRepartos);
        saveRepartos(firebaseRepartos);
        
        // Sync active reparto details if it changed remotely or via cache
        const currentActiveId = getRepartoActualId();
        if (currentActiveId) {
          const active = firebaseRepartos.find(r => r.id === currentActiveId);
          if (active && !active.completado) {
            setRepartoActual(active);
          } else {
            setRepartoActual(null);
            setRepartoActualId(null);
          }
        }
      }
    });

    return () => {
      unsubConfig();
      unsubTiendas();
      unsubRepartos();
    };
  }, [user, config]);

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
    return <AuthScreen onSuccess={(userInfo) => { setUser(userInfo as any); setIsLocked(false); }} isOnline={isOnline} />;
  }

  if (isLocked) {
    return (
      <LockScreen 
        user={user} 
        onUnlock={() => setIsLocked(false)} 
        onLogout={() => {
          localStorage.removeItem('t_control_logged_user');
          setUser(null);
          setIsLocked(true);
        }} 
      />
    );
  }

  // Action: Start new daily reparto sheet
  const handleIniciarReparto = (fecha: string, repartidor: string, ruta: string) => {
    const nuevo = iniciarNuevoReparto(fecha, repartidor, ruta, tiendas, config);
    
    // Save to local storage & state first for instant response
    const nuevosRepartos = [nuevo, ...repartos];
    setRepartos(nuevosRepartos);
    saveRepartos(nuevosRepartos);
    
    setRepartoActual(nuevo);
    setRepartoActualId(nuevo.id);

    // Sync to Firebase
    if (user && !user.isGuest) {
      setFirebaseReparto(nuevo);
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Reparto iniciado offline',
        'La nueva ruta de reparto se inició localmente. Los datos se guardaron en tu dispositivo y se sincronizarán al recuperar la conexión.'
      );
    }
  };

  // Action: Update daily sheet on editing values
  const handleActualizarReparto = (updatedReparto: RepartoDia) => {
    setRepartoActual(updatedReparto);
    
    const nuevosRepartos = repartos.map(r => r.id === updatedReparto.id ? updatedReparto : r);
    setRepartos(nuevosRepartos);
    saveRepartos(nuevosRepartos);

    // Sync to Firebase
    if (user && !user.isGuest) {
      setFirebaseReparto(updatedReparto);
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Cambios guardados localmente',
        'Las cantidades y los montos se guardaron localmente. Los datos se sincronizarán automáticamente al recuperar la conexión.'
      );
    }
  };

  // Action: Close active reparto and archive it
  const handleCerrarReparto = () => {
    if (!repartoActual) return;

    const cerrado: RepartoDia = {
      ...repartoActual,
      completado: true,
      updatedAt: new Date().toISOString()
    };

    const nuevosRepartos = repartos.map(r => r.id === cerrado.id ? cerrado : r);
    setRepartos(nuevosRepartos);
    saveRepartos(nuevosRepartos);

    setRepartoActual(null);
    setRepartoActualId(null);

    // Sync to Firebase
    if (user && !user.isGuest) {
      setFirebaseReparto(cerrado);
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Reparto cerrado localmente',
        'La ruta ha sido cerrada y guardada localmente en el historial. Se sincronizará con la nube al recuperar la conexión.'
      );
    }
    
    // Navigate automatically to history to review/print
    setActiveTab('control');
    setControlSubTab('history');
  };

  // Stores operations
  const handleAgregarTienda = (nuevaTienda: Omit<Tienda, 'id' | 'activo'>) => {
    const tiendaId = 'tienda-' + Date.now();
    const tiendaCompleta: Tienda = {
      ...nuevaTienda,
      id: tiendaId,
      activo: true
    };
    const nuevas = [...tiendas, tiendaCompleta];
    setTiendas(nuevas);
    saveTiendas(nuevas);

    // Sync to Firebase
    if (user && !user.isGuest) {
      setFirebaseTienda(tiendaCompleta);
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Cliente registrado localmente',
        'El nuevo cliente se guardó en tu dispositivo. Se sincronizará automáticamente con el servidor cuando haya conexión.'
      );
    }
  };

  const handleActualizarTienda = (tiendaActualizada: Tienda) => {
    const nuevas = tiendas.map(t => t.id === tiendaActualizada.id ? tiendaActualizada : t);
    setTiendas(nuevas);
    saveTiendas(nuevas);

    // Sync to Firebase
    if (user && !user.isGuest) {
      setFirebaseTienda(tiendaActualizada);
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Cliente actualizado localmente',
        'Los cambios de información del cliente se guardaron localmente y se sincronizarán al recuperar la conexión.'
      );
    }
  };

  const handleEliminarTienda = (id: string) => {
    const nuevas = tiendas.filter(t => t.id !== id);
    setTiendas(nuevas);
    saveTiendas(nuevas);

    // Sync to Firebase
    if (user && !user.isGuest) {
      deleteFirebaseTienda(id);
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
    saveConfig(nuevaConfig);

    // Sync to Firebase
    if (user && !user.isGuest) {
      updateFirebaseConfig(nuevaConfig);
    }

    if (!isOnline) {
      triggerOfflineToast(
        'Configuración guardada localmente',
        'Los precios y ajustes se guardaron en este dispositivo y se sincronizarán con el servidor cuando haya conexión.'
      );
    }
  };

  const handleClearAllData = () => {
    localStorage.clear();
    window.location.reload();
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

      {/* GLOBAL HEADER HEADER */}
      <header className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 sticky top-0 z-30 shadow-xs print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-600 text-white p-2 rounded-xl flex items-center justify-center shadow-sm">
              <Flame className="w-5 h-5 fill-white" />
            </div>
            <div>
              <h1 className="text-sm font-black text-slate-950 dark:text-white tracking-tight leading-none uppercase">
                {config.nombreTortilleria}
              </h1>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider mt-0.5">
                Bitácora de Reparto Digital
              </p>
            </div>
          </div>

          {/* Quick info status block on Desktop/Mobile */}
          <div className="flex items-center gap-3 text-xs font-semibold">
            {user && (
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 px-2 py-1 rounded-xl font-bold max-w-[130px] sm:max-w-none truncate border border-slate-200/50 dark:border-slate-700/50">
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[9px] font-black flex items-center justify-center shrink-0 uppercase">
                  {user.nombre.substring(0, 2)}
                </span>
                <span className="hidden sm:inline truncate">{user.nombre}</span>
              </div>
            )}

            {isOnline ? (
              <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-100/80 dark:border-emerald-900/40 rounded-xl px-2.5 py-1 text-[11px] font-bold">
                <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden md:inline">Sincronizado</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-100/80 dark:border-amber-900/40 rounded-xl px-2.5 py-1 text-[11px] font-bold">
                <WifiOff className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span className="hidden md:inline">Local (Offline)</span>
              </div>
            )}

            {repartoActual ? (
              <div className="hidden sm:flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900/30 rounded-lg px-2.5 py-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Ruta: <strong>{repartoActual.ruta}</strong></span>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-100 rounded-lg px-2.5 py-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                <span>Sin ruta activa</span>
              </div>
            )}

            {/* Install PWA Button */}
            <button
              onClick={handleInstallApp}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500 rounded-xl px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-all shadow-xs active:scale-95"
              title="Instalar aplicación en este dispositivo"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Instalar App</span>
            </button>

            {/* Logout trigger button */}
            <button
              onClick={() => {
                if (confirm('¿Cerrar sesión del Sistema de Gestión de Reparto?')) {
                  localStorage.removeItem('t_control_logged_user');
                  setUser(null);
                }
              }}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-all cursor-pointer"
              title="Cerrar Sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER WORKSPACE */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">
        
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
                      tiendas={tiendas}
                      onStartRepartoRedirect={() => {
                        setActiveTab('reparto');
                        setRepartoSubTab('sheet');
                      }}
                      onAddStoreRedirect={() => setActiveTab('tiendas')}
                      user={user}
                      onResumeReparto={(reparto) => {
                        setRepartoActual(reparto);
                        setRepartoActualId(reparto.id);
                        setActiveTab('reparto');
                        setRepartoSubTab('close');
                      }}
                    />
                  )}
                  {controlSubTab === 'history' && (
                    <HistoryViewer 
                      repartos={repartos}
                      config={config}
                    />
                  )}
                  {controlSubTab === 'settings' && (
                    <SettingsPanel 
                      config={config}
                      onSaveConfig={handleSaveConfig}
                      onClearAllData={handleClearAllData}
                      darkMode={darkMode}
                      onToggleDarkMode={() => setDarkMode(!darkMode)}
                      user={user}
                    />
                  )}
                </>
              )}

              {activeTab === 'reparto' && (
                <>
                  {repartoSubTab === 'sheet' && (
                    <RepartoSheet 
                      repartoActual={repartoActual}
                      config={config}
                      tiendas={tiendas}
                      onIniciarReparto={handleIniciarReparto}
                      onActualizarReparto={handleActualizarReparto}
                      onCerrarReparto={handleCerrarReparto}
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
                    />
                  )}
                  {operacionesSubTab === 'production' && (
                    <ProduccionView 
                      user={user}
                      isOnline={isOnline}
                    />
                  )}
                  {operacionesSubTab === 'purchases' && (
                    <ComprasView 
                      config={config}
                      user={user}
                      isOnline={isOnline}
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
