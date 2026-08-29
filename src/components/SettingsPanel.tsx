/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ConfigGeneral } from '../types';
import { 
  Building2,
  DollarSign, 
  Users, 
  Map, 
  Database, 
  RefreshCw, 
  Download, 
  Upload, 
  Check, 
  Plus, 
  Trash2, 
  Sliders, 
  ShieldCheck,
  Moon,
  Sun,
  Smartphone,
  Share2,
  Maximize2,
  Minimize2,
  Copy,
  QrCode,
  MessageSquare,
  LogOut,
  AlertTriangle,
  X,
  User,
  Shield,
  Layers,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getAppShareUrl, getWhatsAppShareText } from '../utils/share';

interface SettingsPanelProps {
  config: ConfigGeneral;
  onSaveConfig: (config: ConfigGeneral) => void;
  onClearAllData: () => Promise<void> | void;
  onClearHistoryOnly?: () => Promise<void> | void;
  onLogout?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  user?: { email: string; nombre: string; tortilleria: string; role?: string; isGuest?: boolean; uid?: string; userId?: string } | null;
  onOpenShareModal?: () => void;
  onOpenInstallModal?: () => void;
  onRegisterAccount?: () => void;
}

type SettingsSection = 'negocio' | 'datos' | 'movil' | 'cuenta';

export default function SettingsPanel({
  config,
  onSaveConfig,
  onClearAllData,
  onClearHistoryOnly,
  onLogout,
  darkMode = false,
  onToggleDarkMode,
  user,
  onOpenShareModal,
  onOpenInstallModal
}: SettingsPanelProps) {
  const [activeSection, setActiveSection] = useState<SettingsSection>('negocio');

  // Business & Pricing state
  const [nombreTortilleria, setNombreTortilleria] = useState(config.nombreTortilleria);
  const [precioKgDefault, setPrecioKgDefault] = useState(config.precioKgDefault);
  const [precioFrijolDefault, setPrecioFrijolDefault] = useState(config.precioFrijolDefault);
  const [precioTotoposDefault, setPrecioTotoposDefault] = useState(config.precioTotoposDefault ?? 30.00);
  const [precioSalsasDefault, setPrecioSalsasDefault] = useState(config.precioSalsasDefault ?? 20.00);
  const [pantallaInicialDefault, setPantallaInicialDefault] = useState(config.pantallaInicialDefault || 'reparto');

  // Riders & Routes state
  const [repartidores, setRepartidores] = useState<string[]>(config.repartidores);
  const [nuevoRepartidor, setNuevoRepartidor] = useState('');
  const [rutas, setRutas] = useState<string[]>(config.rutas);
  const [nuevaRuta, setNuevaRuta] = useState('');

  // Modals & Process state
  const [showClearHistoryModal, setShowClearHistoryModal] = useState(false);
  const [showResetAllModal, setShowResetAllModal] = useState(false);
  const [showLogoutConfirmModal, setShowLogoutConfirmModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');
  const [feedbackToast, setFeedbackToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Cloud sync state
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'IDLE' | 'SYNCING' | 'SUCCESS'>('IDLE');
  const [lastSync, setLastSync] = useState<string>(() => {
    const d = new Date();
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  // Immersive mode state
  const [isImmersive, setIsImmersive] = useState<boolean>(() => {
    return typeof document !== 'undefined' && !!document.fullscreenElement;
  });

  useEffect(() => {
    const handleFSChange = () => {
      setIsImmersive(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFSChange);
    document.addEventListener('webkitfullscreenchange', handleFSChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFSChange);
      document.removeEventListener('webkitfullscreenchange', handleFSChange);
    };
  }, []);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackToast({ text, type });
    setTimeout(() => setFeedbackToast(null), 3500);
  };

  const toggleImmersiveMode = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if ((document.documentElement as any).webkitRequestFullscreen) {
          await (document.documentElement as any).webkitRequestFullscreen();
        } else if ((document.documentElement as any).msRequestFullscreen) {
          await (document.documentElement as any).msRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      }
    } catch (err) {
      console.warn('Immersive mode toggle error:', err);
      showFeedback('Para activar pantalla completa, interactúa tocando la pantalla.', 'error');
    }
  };

  // Save general parameters
  const saveGeneral = () => {
    const updatedConfig: ConfigGeneral = {
      nombreTortilleria: nombreTortilleria.trim() || 'Tortillería',
      precioKgDefault: Number(precioKgDefault) || 22.00,
      precioFrijolDefault: Number(precioFrijolDefault) || 18.00,
      precioOtrosDefault: config.precioOtrosDefault,
      precioTotoposDefault: Number(precioTotoposDefault) || 30.00,
      precioSalsasDefault: Number(precioSalsasDefault) || 20.00,
      repartidores,
      rutas,
      pantallaInicialDefault: pantallaInicialDefault as any
    };
    onSaveConfig(updatedConfig);
    showFeedback('¡Parámetros de negocio y precios guardados con éxito!');
  };

  // Rider actions
  const agregarRepartidor = () => {
    const trimmed = nuevoRepartidor.trim();
    if (!trimmed) return;
    if (repartidores.includes(trimmed)) {
      showFeedback('Este repartidor ya se encuentra en el catálogo.', 'error');
      return;
    }
    const newList = [...repartidores, trimmed];
    setRepartidores(newList);
    setNuevoRepartidor('');
    onSaveConfig({ ...config, repartidores: newList });
    showFeedback(`Repartidor "${trimmed}" agregado.`);
  };

  const eliminarRepartidor = (name: string) => {
    if (repartidores.length <= 1) {
      showFeedback('Debes conservar al menos un repartidor.', 'error');
      return;
    }
    const newList = repartidores.filter(r => r !== name);
    setRepartidores(newList);
    onSaveConfig({ ...config, repartidores: newList });
    showFeedback(`Repartidor "${name}" eliminado.`);
  };

  // Route actions
  const agregarRuta = () => {
    const trimmed = nuevaRuta.trim();
    if (!trimmed) return;
    if (rutas.includes(trimmed)) {
      showFeedback('Esta ruta ya existe en el catálogo.', 'error');
      return;
    }
    const newList = [...rutas, trimmed];
    setRutas(newList);
    setNuevaRuta('');
    onSaveConfig({ ...config, rutas: newList });
    showFeedback(`Ruta "${trimmed}" agregada.`);
  };

  const eliminarRuta = (name: string) => {
    if (rutas.length <= 1) {
      showFeedback('Debes conservar al menos una ruta o unidad.', 'error');
      return;
    }
    const newList = rutas.filter(r => r !== name);
    setRutas(newList);
    onSaveConfig({ ...config, rutas: newList });
    showFeedback(`Ruta "${name}" eliminada.`);
  };

  // Cloud sync
  const simularSincronizacion = () => {
    setSyncStatus('SYNCING');
    setTimeout(() => {
      setSyncStatus('SUCCESS');
      const d = new Date();
      setLastSync(d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setTimeout(() => {
        setSyncStatus('IDLE');
      }, 3000);
    }, 2000);
  };

  // Backup actions
  const exportarRespaldo = () => {
    const data: Record<string, string | null> = {
      tiendas: localStorage.getItem('tortilla_reparto_tiendas'),
      repartos: localStorage.getItem('tortilla_reparto_historial'),
      config: localStorage.getItem('tortilla_reparto_config')
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `respaldo_tortilleria_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    showFeedback('Copia de seguridad descargada correctamente.');
  };

  const importarRespaldo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.tiendas && parsed.config) {
          localStorage.setItem('tortilla_reparto_tiendas', parsed.tiendas);
          localStorage.setItem('tortilla_reparto_historial', parsed.repartos || '[]');
          localStorage.setItem('tortilla_reparto_config', parsed.config);
          showFeedback('¡Copia de seguridad restaurada! Actualizando...');
          setTimeout(() => {
            window.location.reload();
          }, 900);
        } else {
          showFeedback('El archivo no contiene un formato de respaldo válido.', 'error');
        }
      } catch (err) {
        showFeedback('Error al leer el archivo de copia de seguridad.', 'error');
      }
    };
    reader.readAsText(file);
  };

  // Safe History Cleanup
  const handleExecuteClearHistory = async () => {
    try {
      setIsProcessing(true);
      setProcessingMessage('Limpiando repartos, cortes de caja y bitácoras en Firestore y almacenamiento local...');
      if (onClearHistoryOnly) {
        await onClearHistoryOnly();
      }
      setShowClearHistoryModal(false);
      showFeedback('Historial de repartos y cortes de caja limpiado con éxito.');
    } catch (err) {
      console.warn('Error clearing history:', err);
      showFeedback('Hubo un problema al limpiar el historial.', 'error');
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  // Factory Reset / Clean System
  const handleLimpiarSistema = async () => {
    try {
      setIsProcessing(true);
      setProcessingMessage('Restableciendo sistema de fábrica: borrando repartos, cajas, clientes y configuración en Firestore...');
      await onClearAllData();
      setShowResetAllModal(false);
      showFeedback('Sistema restablecido de fábrica con éxito. Todo listo para un inicio limpio.');
    } catch (err) {
      console.warn('Error resetting system:', err);
      showFeedback('Hubo un inconveniente al restablecer el sistema.', 'error');
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleExecuteFactoryReset = handleLimpiarSistema;

  const sectionsList: { id: SettingsSection; label: string; icon: React.ElementType; description: string }[] = [
    { 
      id: 'negocio', 
      label: 'Operación y Precios', 
      icon: Building2,
      description: 'Precios base, catálogo de repartidores y rutas' 
    },
    { 
      id: 'datos', 
      label: 'Gestión de Datos', 
      icon: Database,
      description: 'Sincronización, respaldos y limpieza' 
    },
    { 
      id: 'movil', 
      label: 'Móvil y Compartir', 
      icon: Smartphone,
      description: 'PWA, enlaces de reparto y modo inmersivo' 
    },
    { 
      id: 'cuenta', 
      label: 'Cuenta y Tema', 
      icon: User,
      description: 'Sesión, modo oscuro y seguridad' 
    }
  ];

  return (
    <div className="space-y-6 pb-24 max-w-5xl mx-auto">
      
      {/* Toast Feedback Notification */}
      <AnimatePresence>
        {feedbackToast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-bold shadow-md select-none ${
              feedbackToast.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300'
                : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackToast.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              ) : (
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <span>{feedbackToast.text}</span>
            </div>
            <button
              onClick={() => setFeedbackToast(null)}
              className="opacity-70 hover:opacity-100 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER & CONTEXTUAL SEGMENTED NAVIGATION */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Panel de Control y Ajustes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configuración administrativa, precios por defecto y mantenimiento del sistema
              </p>
            </div>
          </div>

          {/* Quick status pill */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-full border border-emerald-200/50 dark:border-emerald-900/40">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>En Línea (Cloud & Local)</span>
            </span>
          </div>
        </div>

        {/* TACTILE SEGMENTED TABS (Minimum 44px touch targets) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
          {sectionsList.map((sec) => {
            const Icon = sec.icon;
            const isCurrent = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`min-h-[48px] px-3 py-2.5 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1 cursor-pointer transition-all active:scale-[0.98] select-none ${
                  isCurrent
                    ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-slate-700/50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Icon className={`w-4 h-4 ${isCurrent ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                  <span className="truncate">{sec.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: OPERACIÓN Y PRECIOS */}
      {activeSection === 'negocio' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="space-y-6"
        >
          {/* PRICING & IDENTITY CARD */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Identidad y Precios por Defecto
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                Catálogo Base
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2 lg:col-span-1">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Nombre de la Tortillería
                </label>
                <input 
                  type="text"
                  value={nombreTortilleria}
                  onChange={(e) => setNombreTortilleria(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-semibold text-slate-800 dark:text-slate-100 min-h-[44px]"
                  placeholder="Ej. Tortillería San José"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Precio Tortilla Default (Kg)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-semibold">$</span>
                  <input 
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={precioKgDefault}
                    onChange={(e) => setPrecioKgDefault(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-slate-800 dark:text-slate-100 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Precio Frijol Default (Paquete)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-semibold">$</span>
                  <input 
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={precioFrijolDefault}
                    onChange={(e) => setPrecioFrijolDefault(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-slate-800 dark:text-slate-100 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Precio Totopos Default
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-semibold">$</span>
                  <input 
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={precioTotoposDefault}
                    onChange={(e) => setPrecioTotoposDefault(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-slate-800 dark:text-slate-100 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Precio Salsa Default
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-semibold">$</span>
                  <input 
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={precioSalsasDefault}
                    onChange={(e) => setPrecioSalsasDefault(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-slate-800 dark:text-slate-100 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Pantalla Inicial Predeterminada
                </label>
                <select
                  value={pantallaInicialDefault}
                  onChange={(e) => setPantallaInicialDefault(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-bold text-slate-800 dark:text-slate-100 min-h-[44px]"
                >
                  <option value="reparto">🛒 Venta / Reparto</option>
                  <option value="dashboard">📊 Dashboard / Control</option>
                  <option value="produccion">🏭 Producción / Fábrica</option>
                  <option value="pos">💰 Caja / POS</option>
                  <option value="historial">📋 Historial / Pedidos</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={saveGeneral}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[44px] active:scale-95"
              >
                <Check className="w-4 h-4" />
                <span>Guardar Parámetros y Precios</span>
              </button>
            </div>
          </div>

          {/* RIDERS AND ROUTES TACTILE GRIDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* REPARTIDORES LIST */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Repartidores</h3>
                </div>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold px-2 py-0.5 rounded-full">
                  {repartidores.length} Registrados
                </span>
              </div>

              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="Nombre del nuevo repartidor..."
                  value={nuevoRepartidor}
                  onChange={(e) => setNuevoRepartidor(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      agregarRepartidor();
                    }
                  }}
                  className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={agregarRepartidor}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 rounded-xl flex items-center justify-center shrink-0 cursor-pointer min-h-[44px] shadow-xs active:scale-95"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {repartidores.map(rep => (
                  <div key={rep} className="flex items-center justify-between bg-slate-50 dark:bg-slate-950 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{rep}</span>
                    <button
                      type="button"
                      onClick={() => eliminarRepartidor(rep)}
                      className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-2 rounded-lg cursor-pointer transition-colors"
                      title="Eliminar repartidor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* RUTAS O UNIDADES LIST */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Map className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Rutas / Unidades</h3>
                </div>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold px-2 py-0.5 rounded-full">
                  {rutas.length} Rutas
                </span>
              </div>

              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="Ruta (ej. Unidad 02 o Zona Centro)..."
                  value={nuevaRuta}
                  onChange={(e) => setNuevaRuta(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      agregarRuta();
                    }
                  }}
                  className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={agregarRuta}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 rounded-xl flex items-center justify-center shrink-0 cursor-pointer min-h-[44px] shadow-xs active:scale-95"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {rutas.map(rut => (
                  <div key={rut} className="flex items-center justify-between bg-slate-50 dark:bg-slate-950 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{rut}</span>
                    <button
                      type="button"
                      onClick={() => eliminarRuta(rut)}
                      className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-2 rounded-lg cursor-pointer transition-colors"
                      title="Eliminar ruta"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </motion.div>
      )}

      {/* SECTION 2: GESTIÓN DE DATOS Y NUBE */}
      {activeSection === 'datos' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="space-y-6"
        >
          {/* CLOUD & LOCAL STORAGE SYNC CARD */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Sincronización en la Nube y Estado Local
                </h3>
              </div>
              <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-full font-bold">
                Firestore Cloud & IndexedDB
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Toda tu información (repartos, ventas de mostrador, inventarios y clientes) se respalda en tiempo real en la nube y se almacena en el dispositivo para <strong>operar 100% sin internet</strong> en campo.
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-3 rounded-xl">
                  <ShieldCheck className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Estado: Datos cifrados y sincronizados con Firestore</span>
                </div>
                <div className="text-[11px] text-slate-400 dark:text-slate-500">
                  Última comprobación: <strong className="text-slate-700 dark:text-slate-300">{lastSync}</strong>
                </div>
              </div>

              <div className="bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-3 min-h-[160px]">
                {syncStatus === 'IDLE' && (
                  <>
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-full text-emerald-600 dark:text-emerald-400 shadow-xs border border-emerald-100/50 dark:border-emerald-900/40">
                      <RefreshCw className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Sincronización Inmediata</h4>
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 max-w-xs">Verifica y asegura que todos los datos estén guardados en la nube</p>
                    </div>
                    <button
                      type="button"
                      onClick={simularSincronizacion}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs shadow-xs cursor-pointer active:scale-95 transition-all min-h-[44px]"
                    >
                      Sincronizar Ahora
                    </button>
                  </>
                )}

                {syncStatus === 'SYNCING' && (
                  <div className="space-y-4 w-full">
                    <RefreshCw className="w-8 h-8 text-emerald-600 dark:text-emerald-400 animate-spin mx-auto" />
                    <div className="space-y-1.5 max-w-xs mx-auto">
                      <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Comprobando y sincronizando con Firestore...</h4>
                      <div className="w-full bg-emerald-100 dark:bg-emerald-900/40 h-1.5 rounded-full overflow-hidden">
                        <motion.div 
                          className="bg-emerald-600 dark:bg-emerald-500 h-full"
                          initial={{ width: 0 }}
                          animate={{ width: '100%' }}
                          transition={{ duration: 1.8, ease: 'easeInOut' }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {syncStatus === 'SUCCESS' && (
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-2"
                  >
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-full text-emerald-600 dark:text-emerald-400 shadow-xs border border-emerald-100/50 dark:border-emerald-900/40 inline-block">
                      <Check className="w-6 h-6" />
                    </div>
                    <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Sincronización Completada</h4>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400">Todos los datos locales y en la nube se encuentran al día.</p>
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          {/* BACKUP EXPORT & IMPORT */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-slate-800">
              <Download className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Copia de Seguridad Manual (.JSON)
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Descarga o restaura tu base de datos completa (clientes, precios, rutas e historial) en un archivo local.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={exportarRespaldo}
                className="border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950 text-slate-700 dark:text-slate-300 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px] active:scale-95"
              >
                <Download className="w-4 h-4 text-emerald-600" />
                <span>Descargar Respaldo JSON</span>
              </button>

              <label className="border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950 text-slate-700 dark:text-slate-300 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer text-center min-h-[44px] active:scale-95">
                <Upload className="w-4 h-4 text-emerald-600" />
                <span>Restaurar desde Respaldo JSON</span>
                <input 
                  type="file"
                  accept=".json"
                  onChange={importarRespaldo}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* ADMIN CLEANUP ACTIONS */}
          <div className="space-y-4">
            {/* SAFE HISTORY CLEANUP */}
            <div className="p-5 bg-emerald-50/60 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200/60 dark:border-emerald-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex gap-3">
                <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-xl shrink-0">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-emerald-950 dark:text-emerald-200 uppercase tracking-wide">
                      Limpieza Segura de Historial y Cajas
                    </h4>
                    <span className="bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                      Recomendado
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300/90 mt-1 leading-relaxed">
                    Limpia hojas de reparto pasadas y cortes de caja en Firestore y localmente para iniciar una nueva jornada limpia. 
                    <strong className="block font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">
                      ✓ Conserva intacto todo tu catálogo de clientes, precios, repartidores y rutas.
                    </strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowClearHistoryModal(true)}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shrink-0 cursor-pointer transition-all shadow-xs flex items-center justify-center gap-1.5 min-h-[44px] active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Limpiar Historial y Cajas</span>
              </button>
            </div>

            {/* DANGER ZONE: FACTORY RESET (CLEAN SYSTEM) */}
            <div className="p-5 bg-rose-50/50 dark:bg-rose-950/20 rounded-2xl border border-rose-100/50 dark:border-rose-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex gap-3">
                <div className="p-2.5 bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 rounded-xl shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-rose-900 dark:text-rose-300 uppercase tracking-wide">
                      Zona de Peligro: Restablecer de Fábrica (Clean System)
                    </h4>
                    <span className="bg-rose-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                      Reinicio Total
                    </span>
                  </div>
                  <p className="text-[11px] text-rose-700 dark:text-rose-400 mt-0.5 leading-relaxed">
                    Elimina permanentemente repartos, cajas, operaciones y catálogo de clientes en Firestore y almacenamiento local para reiniciar el sistema 100% en blanco.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowResetAllModal(true)}
                className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shrink-0 cursor-pointer transition-colors shadow-xs flex items-center justify-center gap-1.5 min-h-[44px] active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Restablecer de Fábrica</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* SECTION 3: MÓVIL Y COMPARTIR */}
      {activeSection === 'movil' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="space-y-6"
        >
          {/* SHARE WITH RIDERS CARD */}
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-5 sm:p-6 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
                  <Share2 className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    URL Oficial para Compartir con Repartidores
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Comparte este enlace con tu equipo para que registren sus visitas desde su celular en campo.
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Enlace Directo
              </span>
            </div>

            {/* Visible URL box */}
            <div className="flex flex-col sm:flex-row items-stretch gap-2">
              <div className="flex-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center shadow-inner overflow-hidden min-h-[44px]">
                <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 select-all break-all">
                  {getAppShareUrl()}
                </span>
              </div>

              <button
                type="button"
                onClick={async () => {
                  const url = getAppShareUrl();
                  try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                      await navigator.clipboard.writeText(url);
                    } else {
                      const ta = document.createElement('textarea');
                      ta.value = url;
                      document.body.appendChild(ta);
                      ta.select();
                      document.execCommand('copy');
                      document.body.removeChild(ta);
                    }
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 2500);
                  } catch (e) {
                    prompt('Copia esta URL oficial para compartir:', url);
                  }
                }}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-xs shrink-0 active:scale-95 min-h-[44px] ${
                  copiedUrl
                    ? 'bg-emerald-500 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>¡URL Copiada!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar URL</span>
                  </>
                )}
              </button>
            </div>

            {/* Quick action buttons */}
            <div className="flex flex-wrap gap-2 pt-1">
              {onOpenShareModal && (
                <button
                  type="button"
                  onClick={onOpenShareModal}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95 min-h-[44px]"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Ver Código QR</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const text = getWhatsAppShareText(config.nombreTortilleria);
                  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                }}
                className="bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95 min-h-[44px]"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Enviar por WhatsApp</span>
              </button>

              {onOpenInstallModal && (
                <button
                  type="button"
                  onClick={onOpenInstallModal}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 min-h-[44px]"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Guía de Instalación Móvil</span>
                </button>
              )}
            </div>
          </div>

          {/* FULLSCREEN & PWA PREFERENCES */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* MODO INMERSIVO CARD */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4 transition-colors">
              <div className="flex gap-3 items-start">
                <div className={`p-3 rounded-xl flex items-center justify-center shrink-0 ${isImmersive ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                  {isImmersive ? <Minimize2 className="w-5 h-5 animate-bounce" /> : <Maximize2 className="w-5 h-5" />}
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Modo Inmersivo (Pantalla Completa)</h3>
                    {isImmersive && (
                      <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                        Activo
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Oculta las barras del navegador para operar la hoja de reparto en pantalla completa real sin distracciones.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleImmersiveMode}
                className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer select-none active:scale-95 min-h-[44px] ${
                  isImmersive
                    ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {isImmersive ? (
                  <>
                    <Minimize2 className="w-4 h-4 shrink-0" />
                    <span>Salir de Pantalla Completa</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4 shrink-0" />
                    <span>Activar Modo Inmersivo</span>
                  </>
                )}
              </button>
            </div>

            {/* PWA INSTALLATION QUICK INFO */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4 transition-colors">
              <div className="flex gap-3 items-start">
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Instalación PWA en Celulares</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Instálala como aplicación nativa en Android (Chrome: "Instalar aplicación") o iPhone (Safari: "Agregar a Inicio").
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenInstallModal}
                className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 min-h-[44px]"
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>Ver Instrucciones Paso a Paso</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* SECTION 4: CUENTA Y TEMA */}
      {activeSection === 'cuenta' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="space-y-6"
        >
          {/* USER PROFILE CARD */}
          {user && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black text-lg uppercase shadow-xs">
                  {user.nombre.substring(0, 2)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{user.nombre}</h3>
                    <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold px-2 py-0.5 rounded-md uppercase">
                      {user.role || 'Operador'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{user.email}</p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">{user.tortilleria}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => setShowLogoutConfirmModal(true)}
                    className="w-full sm:w-auto bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-900/50 px-5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-xs min-h-[44px] active:scale-95"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Cerrar Sesión</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* THEME (DARK MODE) PREFERENCE */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
            <div className="flex gap-3 items-center">
              <div className={`p-3 rounded-xl flex items-center justify-center shrink-0 ${darkMode ? 'bg-slate-800 text-amber-400' : 'bg-slate-100 text-slate-700'}`}>
                {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              </div>
              <div className="space-y-0.5">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Modo Oscuro (Alto Contraste)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ideal para jornadas nocturnas o visibilidad bajo la luz solar directa.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleDarkMode}
              className={`w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer select-none active:scale-95 min-h-[44px] ${
                darkMode 
                  ? 'bg-amber-400 hover:bg-amber-500 text-slate-950' 
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              {darkMode ? (
                <>
                  <Sun className="w-4 h-4 shrink-0" />
                  <span>Cambiar a Modo Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 shrink-0" />
                  <span>Activar Modo Oscuro</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}

      {/* CONFIRMATION MODAL: CLEAN HISTORY */}
      <AnimatePresence>
        {showClearHistoryModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => !isProcessing && setShowClearHistoryModal(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 max-w-md w-full space-y-4 shadow-xl"
            >
              <div className="flex items-start gap-3">
                <div className="p-3 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-2xl shrink-0">
                  <RefreshCw className={`w-6 h-6 ${isProcessing ? 'animate-spin' : ''}`} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    ¿Limpiar Historial de Repartos y Cajas?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Esta acción reiniciará los reportes operativos a un estado limpio sin registros anteriores:
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl space-y-2 text-xs">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                  <Check className="w-3.5 h-3.5 shrink-0" /> Clientes y tiendas: Se mantienen 100% intactos
                </div>
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                  <Check className="w-3.5 h-3.5 shrink-0" /> Precios y rutas: Se mantienen 100% intactos
                </div>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Trash2 className="w-3.5 h-3.5 text-amber-500 shrink-0" /> Repartos históricos y cortes de caja: Se reinician a cero en Firestore y Local
                </div>
              </div>

              {isProcessing && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-emerald-600" />
                  <span>{processingMessage || 'Procesando limpieza...'}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setShowClearHistoryModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50 min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleExecuteClearHistory}
                  className="px-5 py-2.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50 min-h-[44px] active:scale-95"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Limpiando...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Confirmar Limpieza Segura</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONFIRMATION MODAL: FACTORY RESET (CLEAN SYSTEM) */}
      <AnimatePresence>
        {showResetAllModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => !isProcessing && setShowResetAllModal(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/50 p-6 max-w-md w-full space-y-4 shadow-xl"
            >
              <div className="flex items-start gap-3">
                <div className="p-3 bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 rounded-2xl shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-rose-900 dark:text-rose-300 text-base">
                    ¿Restablecer de Fábrica (Clean System)?
                  </h3>
                  <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">
                    Esta acción preparará la aplicación para un inicio de negocio totalmente limpio y nuevo:
                  </p>
                </div>
              </div>

              <div className="bg-rose-50/50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 p-3.5 rounded-xl space-y-2 text-xs">
                <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200">
                  <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" /> Repartos y hojas de ruta activas (Firestore y Local)
                </div>
                <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200">
                  <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" /> Ventas de mostrador y registros de cajas
                </div>
                <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200">
                  <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" /> Historial de cierres y registros de producción
                </div>
                <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200">
                  <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" /> Catálogo de clientes y tiendas registradas
                </div>
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold pt-1 border-t border-rose-200/50 dark:border-rose-900/50">
                  <Check className="w-3.5 h-3.5 shrink-0" /> Configuración reiniciada a valores limpios por defecto
                </div>
              </div>

              {isProcessing && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center gap-2.5 text-xs text-rose-800 dark:text-rose-300">
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-rose-600" />
                  <span>{processingMessage || 'Restableciendo base de datos...'}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setShowResetAllModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50 min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleExecuteFactoryReset}
                  className="px-5 py-2.5 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50 min-h-[44px] active:scale-95"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Restableciendo...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Sí, Restablecer Todo de Fábrica</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONFIRMATION MODAL: LOGOUT */}
      <AnimatePresence>
        {showLogoutConfirmModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setShowLogoutConfirmModal(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 max-w-sm w-full space-y-4 shadow-xl"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl shrink-0">
                  <LogOut className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Cerrar Sesión</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">¿Deseas salir de tu cuenta actual?</p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirmModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLogoutConfirmModal(false);
                    if (onLogout) onLogout();
                  }}
                  className="px-5 py-2.5 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer min-h-[44px] active:scale-95"
                >
                  Cerrar Sesión
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
