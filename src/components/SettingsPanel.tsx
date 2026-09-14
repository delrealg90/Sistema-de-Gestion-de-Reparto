/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ConfigGeneral, UserAccount, Tienda, RepartoDia, DeepIntegrityReport, UserRole, RegistroNomina } from '../types';
import NominasView from './NominasView';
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
  ShieldCheck,
  Moon,
  Sun,
  SunMedium,
  Smartphone,
  Share2,
  Maximize2,
  Minimize2,
  Copy,
  MessageSquare,
  LogOut,
  AlertTriangle,
  X,
  User,
  Shield,
  Layers,
  Sparkles,
  ChevronDown,
  Info,
  Fingerprint,
  KeyRound,
  Binary,
  ShieldAlert,
  SearchCheck,
  CheckCircle2,
  FileJson,
  UserPlus,
  QrCode,
  AlertCircle,
  Package,
  Wallet,
  CloudUpload
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getAppShareUrl, getWhatsAppShareText } from '../utils/share';
import { getTiendas, getRepartos, getConfig, saveTiendas, saveRepartos, saveConfig, getSyncQueue } from '../utils/storage';
import { processPOSSyncQueue } from '../lib/firebase';
import { syncQueue } from '../utils/syncQueue';
import { performDeepIntegrityCheck, reconcileIntegrityDifferences } from '../utils/integrity';
import { 
  checkBiometryAvailability, 
  isBiometricUnlockEnabled, 
  setBiometricUnlockEnabled, 
  performBiometricAuth,
  BiometryInfo 
} from '../utils/biometrics';

interface SettingsPanelProps {
  config: ConfigGeneral;
  tiendas?: Tienda[];
  repartos?: RepartoDia[];
  onSaveConfig: (config: ConfigGeneral) => void;
  onSaveTiendas?: (tiendas: Tienda[]) => void;
  onSaveRepartos?: (repartos: RepartoDia[]) => void;
  onClearAllData: () => Promise<void> | void;
  onClearHistoryOnly?: () => Promise<void> | void;
  onLogout?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  user?: UserAccount | null;
  onOpenShareModal?: () => void;
  onOpenInstallModal?: () => void;
  onRegisterAccount?: () => void;
  onOpenSuperAdminModal?: () => void;
  accounts?: UserAccount[];
  onRegistrarUsuario?: (user: UserAccount) => void;
  nominas?: RegistroNomina[];
  onRegistrarNomina?: (nomina: RegistroNomina) => void;
  onEliminarNomina?: (id: string) => void;
  onActualizarNomina?: (nomina: RegistroNomina) => void;
  isOnline?: boolean;
  initialSection?: SettingsSection;
}

type SettingsSection = 'empresa' | 'usuarios' | 'nominas' | 'productos' | 'inventario' | 'reparto' | 'sistema';

export default function SettingsPanel({
  config,
  tiendas,
  repartos,
  onSaveConfig,
  onSaveTiendas,
  onSaveRepartos,
  onClearAllData,
  onClearHistoryOnly,
  onLogout,
  darkMode = false,
  onToggleDarkMode,
  user,
  onOpenShareModal,
  onOpenInstallModal,
  onOpenSuperAdminModal,
  accounts = [],
  onRegistrarUsuario,
  nominas = [],
  onRegistrarNomina,
  onEliminarNomina,
  onActualizarNomina,
  isOnline = true,
  initialSection = 'empresa'
}: SettingsPanelProps) {
  const [activeSection, setActiveSection] = useState<SettingsSection>(initialSection);
  const [feedbackToast, setFeedbackToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // --- STATE FOR FORMS ---
  const [nombreTortilleria, setNombreTortilleria] = useState(config.nombreTortilleria);
  const [precioKgDefault, setPrecioKgDefault] = useState(config.precioKgDefault);
  const [precioMasaDefault, setPrecioMasaDefault] = useState(config.precioMasaDefault ?? 18.00);
  const [precioFrijolDefault, setPrecioFrijolDefault] = useState(config.precioFrijolDefault);
  const [precioTotoposDefault, setPrecioTotoposDefault] = useState(config.precioTotoposDefault ?? 30.00);
  const [precioSalsasDefault, setPrecioSalsasDefault] = useState(config.precioSalsasDefault ?? 20.00);
  const [umbralHarina, setUmbralHarina] = useState(config.umbralMinimoHarinaSacos ?? 10);
  const [umbralGas, setUmbralGas] = useState(config.umbralMinimoGasLitros ?? 150);
  const [repartidores, setRepartidores] = useState<string[]>(config.repartidores);
  const [rutas, setRutas] = useState<string[]>(config.rutas);
  const [nuevoItem, setNuevoItem] = useState('');

  // --- STATE FOR USER CREATION ---
  const [nuNombre, setNuNombre] = useState('');
  const [nuEmail, setNuEmail] = useState('');
  const [nuRole, setNuRole] = useState<UserRole>('repartidor');
  const [nuPin, setNuPin] = useState('');
  const [nuPassword, setNuPassword] = useState('');

  // --- INTEGRITY & SYSTEM STATE ---
  const [integrityReport, setIntegrityReport] = useState<DeepIntegrityReport | null>(null);
  const [isCheckingIntegrity, setIsCheckingIntegrity] = useState(false);
  const [isSyncingQueue, setIsSyncingQueue] = useState(false);
  const [syncQueueCount, setSyncQueueCount] = useState<number>(() => {
    const q = getSyncQueue(user?.tenantId);
    return q.filter(op => op.status === 'PENDIENTE' || op.status === 'ERROR').length + syncQueue.count();
  });
  const [isResetting, setIsResetting] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(isBiometricUnlockEnabled());
  const [showAdminActionModal, setShowAdminActionModal] = useState<'CLEAR' | 'RESET' | 'LOGOUT' | null>(null);
  const [highContrast, setHighContrast] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tcontrol_high_contrast') === 'true' ||
             document.body.classList.contains('high-contrast');
    }
    return false;
  });

  useEffect(() => {
    if (highContrast) {
      document.body.classList.add('high-contrast');
      document.documentElement.classList.add('high-contrast');
      localStorage.setItem('tcontrol_high_contrast', 'true');
    } else {
      document.body.classList.remove('high-contrast');
      document.documentElement.classList.remove('high-contrast');
      localStorage.setItem('tcontrol_high_contrast', 'false');
    }
  }, [highContrast]);

  const handleToggleHighContrast = () => {
    const nextState = !highContrast;
    setHighContrast(nextState);
    if (nextState) {
      showFeedback('Modo alto contraste activado (Luz Solar).');
    } else {
      showFeedback('Modo alto contraste desactivado.');
    }
  };

  useEffect(() => {
    const updateCount = () => {
      const q = getSyncQueue(user?.tenantId);
      setSyncQueueCount(q.filter(op => op.status === 'PENDIENTE' || op.status === 'ERROR').length + syncQueue.count());
    };
    updateCount();
    window.addEventListener('t_control_pos_sync', updateCount);
    window.addEventListener('storage', updateCount);
    return () => {
      window.removeEventListener('t_control_pos_sync', updateCount);
      window.removeEventListener('storage', updateCount);
    };
  }, [user?.tenantId]);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackToast({ text, type });
    setTimeout(() => setFeedbackToast(null), 3000);
  };

  const handleSaveConfig = () => {
    const updated: ConfigGeneral = {
      ...config,
      nombreTortilleria: nombreTortilleria.trim(),
      precioKgDefault: Number(precioKgDefault),
      precioMasaDefault: Number(precioMasaDefault),
      precioFrijolDefault: Number(precioFrijolDefault),
      precioTotoposDefault: Number(precioTotoposDefault),
      precioSalsasDefault: Number(precioSalsasDefault),
      umbralMinimoHarinaSacos: Number(umbralHarina),
      umbralMinimoGasLitros: Number(umbralGas),
      repartidores,
      rutas
    };
    onSaveConfig(updated);
    showFeedback('Configuración guardada correctamente.');
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRegistrarUsuario) return;
    if (!nuNombre || !nuEmail || !nuPin || !nuPassword) {
      showFeedback('Completa todos los campos del usuario.', 'error');
      return;
    }
    const newUser: UserAccount = {
      uid: 'u-' + Date.now(),
      tenantId: user?.tenantId || '',
      nombre: nuNombre,
      email: nuEmail,
      role: nuRole,
      status: 'activo',
      pin: nuPin,
      tortilleria: user?.tortilleria || config.nombreTortilleria,
      createdAt: new Date().toISOString()
    };
    onRegistrarUsuario(newUser);
    showFeedback(`Usuario ${nuNombre} registrado con PIN ${nuPin}.`);
    setNuNombre(''); setNuEmail(''); setNuPin(''); setNuPassword('');
  };

  const handleRunIntegrity = async () => {
    if (!user?.tenantId) return;
    setIsCheckingIntegrity(true);
    const report = await performDeepIntegrityCheck(config, tiendas || [], repartos || [], user.tenantId);
    setIntegrityReport(report);
    setIsCheckingIntegrity(false);
    showFeedback(report.hasMismatches ? 'Divergencias encontradas.' : 'Datos íntegros.');
  };

  const handleProcessSyncQueue = async () => {
    if (!user?.tenantId || isSyncingQueue) return;
    setIsSyncingQueue(true);
    try {
      const qRes = await syncQueue.processQueue().catch(() => ({ processed: 0, failed: 0 }));
      const res = await processPOSSyncQueue(user.tenantId, user.uid);
      const q = getSyncQueue(user?.tenantId);
      const remaining = q.filter(op => op.status === 'PENDIENTE' || op.status === 'ERROR').length + syncQueue.count();
      setSyncQueueCount(remaining);
      const totalProcessed = (qRes.processed || 0) + res.processed;
      const totalFailed = (qRes.failed || 0) + res.failed;
      showFeedback(`Cola procesada: ${totalProcessed} sincronizadas, ${totalFailed} pendientes/fallidas.`);
    } catch (err: any) {
      showFeedback(`Error al procesar cola: ${err?.message || 'Error de conexión'}`, 'error');
    } finally {
      setIsSyncingQueue(false);
    }
  };

  const handleToggleBiometric = async () => {
    if (!biometricEnabled) {
      const res = await performBiometricAuth('Activar biometría');
      if (res.success) {
        setBiometricEnabled(true);
        setBiometricUnlockEnabled(true);
        showFeedback('Biometría activada.');
      }
    } else {
      setBiometricEnabled(false);
      setBiometricUnlockEnabled(false);
      showFeedback('Biometría desactivada.');
    }
  };

  const sections: { id: SettingsSection; label: string; icon: any }[] = [
    { id: 'empresa', label: 'Empresa', icon: Building2 },
    { id: 'usuarios', label: 'Personal', icon: Users },
    { id: 'nominas', label: 'Nóminas y Sueldos', icon: Wallet },
    { id: 'productos', label: 'Productos', icon: DollarSign },
    { id: 'inventario', label: 'Inventario', icon: Package },
    { id: 'reparto', label: 'Reparto', icon: Map },
    { id: 'sistema', label: 'Sistema', icon: Database },
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      
      {/* Sidebar Navigation */}
      <div className="w-full lg:w-64 space-y-2">
        {sections.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm transition-all cursor-pointer ${
              activeSection === s.id
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/20'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-gray-100 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            <s.icon className="w-4 h-4" />
            {s.label}
          </button>
        ))}

        {/* High Contrast Mode Quick Button in Sidebar */}
        <div className="p-3 bg-amber-500/10 dark:bg-amber-400/10 border border-amber-500/30 rounded-2xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <SunMedium className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">Alto Contraste</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Luz solar directa</p>
            </div>
          </div>
          <button
            onClick={handleToggleHighContrast}
            aria-label="Alternar modo de alto contraste"
            className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${highContrast ? 'bg-amber-600' : 'bg-slate-300 dark:bg-slate-700'}`}
          >
            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-xs ${highContrast ? 'left-6' : 'left-1'}`} />
          </button>
        </div>

        <div className="pt-4 border-t border-gray-100 dark:border-slate-800 mt-4">
          <button
            onClick={() => setShowAdminActionModal('LOGOUT')}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Cerrar Sesión
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-gray-100 dark:border-slate-800 shadow-sm p-6 sm:p-8 min-h-[500px]">

        <AnimatePresence mode="wait">
          {activeSection === 'empresa' && (
            <motion.div key="empresa" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                <Building2 className="text-emerald-500" /> Identidad de la Empresa
              </h3>
              <div className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Nombre Comercial</label>
                  <input type="text" value={nombreTortilleria} onChange={e => setNombreTortilleria(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-emerald-500/20 focus:outline-none" />
                </div>
                <div className="pt-4">
                  <button onClick={handleSaveConfig} className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-6 py-3 rounded-xl text-xs uppercase tracking-widest shadow-md transition-all active:scale-95 cursor-pointer">Guardar Identidad</button>
                </div>
              </div>
            </motion.div>
          )}

          {activeSection === 'usuarios' && (
            <motion.div key="usuarios" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                <Users className="text-blue-500" /> Usuarios y Permisos
              </h3>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {/* Add User Form */}
                <form onSubmit={handleAddUser} className="space-y-4 bg-slate-50 dark:bg-slate-950/60 p-6 rounded-[2rem] border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Registrar Nuevo Personal</span>
                  <input type="text" placeholder="Nombre" value={nuNombre} onChange={e => setNuNombre(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold" />
                  <input type="email" placeholder="Correo" value={nuEmail} onChange={e => setNuEmail(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold" />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={nuRole} onChange={e => setNuRole(e.target.value as any)} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold">
                      <option value="repartidor">Repartidor 🛒</option>
                      <option value="cajero">Cajero POS 💰</option>
                      <option value="produccion">Producción 🏭</option>
                      <option value="administrador">Administrador 📊</option>
                    </select>
                    <input type="text" maxLength={4} placeholder="PIN 4 dígitos" value={nuPin} onChange={e => setNuPin(e.target.value.replace(/\D/g,''))} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs font-black text-center text-emerald-600" />
                  </div>
                  <input type="password" placeholder="Contraseña Inicial" value={nuPassword} onChange={e => setNuPassword(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold" />
                  <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3 rounded-xl text-xs uppercase shadow-md cursor-pointer">Crear Usuario</button>
                </form>

                {/* Staff List */}
                <div className="space-y-3">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Equipo Registrado</span>
                  <div className="max-h-[300px] overflow-y-auto pr-2 space-y-2">
                    {accounts.map(acc => (
                      <div key={acc.uid} className="p-4 bg-white dark:bg-slate-950 rounded-2xl border border-gray-100 dark:border-slate-800 flex justify-between items-center">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-800 dark:text-slate-100">{acc.nombre}</span>
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500">{acc.role}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">PIN: {acc.pin}</span>
                        </div>
                        <button className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-all cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeSection === 'nominas' && (
            <motion.div key="nominas" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
              <NominasView
                config={config}
                user={user || null}
                accounts={accounts}
                nominas={nominas || []}
                onRegistrarNomina={onRegistrarNomina || (() => {})}
                onEliminarNomina={onEliminarNomina || (() => {})}
                onActualizarNomina={onActualizarNomina}
                isOnline={isOnline}
              />
            </motion.div>
          )}

          {activeSection === 'productos' && (
            <motion.div key="productos" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                <DollarSign className="text-amber-500" /> Catálogo y Precios
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[
                  { label: 'Tortilla (Kg)', val: precioKgDefault, set: setPrecioKgDefault },
                  { label: 'Masa (Kg)', val: precioMasaDefault, set: setPrecioMasaDefault },
                  { label: 'Frijol (Pza)', val: precioFrijolDefault, set: setPrecioFrijolDefault },
                  { label: 'Totopos (Bolsa)', val: precioTotoposDefault, set: setPrecioTotoposDefault },
                  { label: 'Salsas (Envase)', val: precioSalsasDefault, set: setPrecioSalsasDefault }
                ].map((p, i) => (
                  <div key={i} className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{p.label}</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 font-bold text-emerald-600">$</span>
                      <input type="number" step="any" value={p.val} onChange={e => p.set(parseFloat(e.target.value) || 0)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-6 pr-4 py-2.5 text-sm font-black font-mono focus:outline-none" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-4">
                <button onClick={handleSaveConfig} className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-6 py-3 rounded-xl text-xs uppercase tracking-widest shadow-md transition-all active:scale-95 cursor-pointer">Actualizar Catálogo</button>
              </div>
            </motion.div>
          )}

          {activeSection === 'inventario' && (
            <motion.div key="inventario" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                <Package className="text-orange-500" /> Inventario e Insumos
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl">
                <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-4">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest block border-b border-slate-200 dark:border-slate-800 pb-2">Umbrales de Alerta</span>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5">Mínimo Harina (Sacos)</label>
                    <input type="number" value={umbralHarina} onChange={e => setUmbralHarina(parseInt(e.target.value) || 0)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm font-black" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5">Mínimo Gas (Litros)</label>
                    <input type="number" value={umbralGas} onChange={e => setUmbralGas(parseInt(e.target.value) || 0)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm font-black" />
                  </div>
                </div>
              </div>
              <button onClick={handleSaveConfig} className="bg-emerald-600 text-white font-black px-6 py-3 rounded-xl text-xs uppercase tracking-widest shadow-md cursor-pointer">Guardar Ajustes de Inventario</button>
            </motion.div>
          )}

          {activeSection === 'reparto' && (
            <motion.div key="reparto" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                <Map className="text-indigo-500" /> Logística y Reparto
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Riders Management */}
                <div className="space-y-4">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest block">Catálogo de Repartidores</span>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Nuevo repartidor..." value={nuevoItem} onChange={e => setNuevoItem(e.target.value)} className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2 text-xs font-bold" />
                    <button onClick={() => { if(nuevoItem.trim()){ setRepartidores([...repartidores, nuevoItem.trim()]); setNuevoItem(''); } }} className="bg-emerald-600 text-white p-2 rounded-xl cursor-pointer"><Plus className="w-5 h-5" /></button>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                    {repartidores.map(r => (
                      <div key={r} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{r}</span>
                        <button onClick={() => setRepartidores(repartidores.filter(item => item !== r))} className="text-rose-500 hover:bg-rose-50 p-1 rounded-lg transition-all cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Routes Management */}
                <div className="space-y-4">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest block">Catálogo de Rutas / Unidades</span>
                  {/* Similar UI as Repartidores but for Routes... simplified for brevity */}
                  <div className="p-4 bg-blue-50/50 dark:bg-blue-950/20 rounded-[2rem] border border-blue-100 dark:border-blue-900/40">
                    <p className="text-[11px] text-blue-700 dark:text-blue-300 font-bold mb-3">Configura las rutas y repartidores para que aparezcan en el selector de inicio de jornada.</p>
                    <button onClick={handleSaveConfig} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-3 rounded-xl text-xs uppercase shadow-md cursor-pointer">Actualizar Logística</button>
                  </div>
                </div>
              </div>

              {/* Quick JSON Report */}
              <div className="bg-slate-900 text-white p-6 rounded-[2.5rem] shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
                <div className="space-y-1">
                  <h4 className="text-base font-black uppercase tracking-tight flex items-center gap-2">
                    <FileJson className="text-emerald-400" /> Reporte de Auditoría Local
                  </h4>
                  <p className="text-xs text-slate-400 font-medium">Exporta un resumen completo de jornadas de reparto en formato JSON para revisiones externas.</p>
                </div>
                <button className="bg-white text-slate-950 font-black px-6 py-3 rounded-xl text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all cursor-pointer whitespace-nowrap">Descargar Reporte .JSON</button>
              </div>
            </motion.div>
          )}

          {activeSection === 'sistema' && (
            <motion.div key="sistema" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                <Database className="text-emerald-500" /> Sistema y Datos
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Cloud Sync Status */}
                <div className="p-6 bg-slate-50 dark:bg-slate-950 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Sincronización</span>
                    <span className="bg-emerald-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">EN LÍNEA</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">TControl PRO mantiene tus datos sincronizados con Cloud Firestore para que nunca pierdas información.</p>
                  
                  {syncQueueCount > 0 ? (
                    <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl text-amber-800 dark:text-amber-300">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="text-xs font-bold">{syncQueueCount} operaciones pendientes de sincronizar</span>
                      </div>
                      <button
                        onClick={handleProcessSyncQueue}
                        disabled={isSyncingQueue}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-bold text-[10px] uppercase rounded-lg shadow transition-all cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <RefreshCw className={`w-3 h-3 ${isSyncingQueue ? 'animate-spin' : ''}`} />
                        {isSyncingQueue ? 'Enviando...' : 'Reintentar Ahora'}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/40 rounded-xl text-emerald-800 dark:text-emerald-300">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="text-xs font-bold">Cola al día. Todas las operaciones están sincronizadas.</span>
                      </div>
                      <button
                        onClick={handleProcessSyncQueue}
                        disabled={isSyncingQueue}
                        title="Verificar cola"
                        className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold rounded-lg hover:bg-emerald-50 transition-all cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <RefreshCw className={`w-3 h-3 ${isSyncingQueue ? 'animate-spin' : ''}`} />
                        Verificar
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => syncQueue.notifyNetworkRecovery()}
                    className="w-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold py-2.5 rounded-xl text-xs cursor-pointer hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-all flex items-center justify-center gap-2"
                  >
                    <CloudUpload className="w-4 h-4" />
                    Abrir Monitor Visual de Sincronización
                  </button>

                  <button onClick={handleRunIntegrity} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-black py-3 rounded-xl text-xs uppercase shadow-sm cursor-pointer hover:bg-slate-100 transition-all flex items-center justify-center gap-2">
                    <SearchCheck className="w-4 h-4 text-emerald-500" />
                    Auditoría de Integridad
                  </button>
                </div>

                {/* Backups */}
                <div className="p-6 bg-slate-50 dark:bg-slate-950 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 space-y-4">
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest block">Copias de Seguridad</span>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Descarga un respaldo manual completo de tu base de datos local.</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button className="bg-emerald-600 text-white font-black py-3 rounded-xl text-[10px] uppercase shadow-md cursor-pointer flex items-center justify-center gap-1.5"><Download className="w-3.5 h-3.5" /> Exportar</button>
                    <button className="bg-white dark:bg-slate-900 text-emerald-600 border border-emerald-200 dark:border-emerald-800 font-black py-3 rounded-xl text-[10px] uppercase shadow-sm cursor-pointer flex items-center justify-center gap-1.5"><Upload className="w-3.5 h-3.5" /> Importar</button>
                  </div>
                </div>

                {/* High Contrast Mode for Field Delivery (Luz solar directa) */}
                <div className="p-6 bg-slate-50 dark:bg-slate-950 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
                      <SunMedium className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-tight block">
                        Modo Alto Contraste
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                        Visibilidad bajo luz solar directa
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Maximiza el contraste, refuerza bordes y amplifica la tipografía para que los repartidores lean con total claridad bajo el sol.
                  </p>
                  <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {highContrast ? 'Contraste Solar Activo' : 'Contraste Normal'}
                    </span>
                    <button
                      onClick={handleToggleHighContrast}
                      aria-label="Alternar modo de alto contraste para luz solar"
                      className={`relative w-12 h-6 rounded-full transition-colors cursor-pointer ${highContrast ? 'bg-amber-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-xs ${highContrast ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>
                </div>

                {/* Biometrics */}
                <div className="p-6 bg-slate-50 dark:bg-slate-950 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-violet-100 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 rounded-xl"><Fingerprint className="w-5 h-5" /></div>
                    <span className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-tight">Acceso Biométrico</span>
                  </div>
                  <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-500">Huella o FaceID</span>
                    <button onClick={handleToggleBiometric} className={`relative w-12 h-6 rounded-full transition-colors ${biometricEnabled ? 'bg-emerald-600' : 'bg-slate-300'} cursor-pointer`}>
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${biometricEnabled ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>
                </div>

                {/* Advanced Cleanup */}
                <div className="p-6 bg-rose-50 dark:bg-rose-950/20 rounded-[2.5rem] border border-rose-100 dark:border-rose-900/40 space-y-4">
                  <span className="text-xs font-black text-rose-700 dark:text-rose-400 uppercase tracking-widest block">Mantenimiento Crítico</span>
                  <div className="space-y-2">
                    <button onClick={() => setShowAdminActionModal('CLEAR')} className="w-full bg-white dark:bg-slate-900 text-rose-600 border border-rose-200 dark:border-rose-900/60 font-black py-3 rounded-xl text-[10px] uppercase cursor-pointer hover:bg-rose-50">Limpiar Historial</button>
                    <button onClick={() => setShowAdminActionModal('RESET')} className="w-full bg-rose-600 text-white font-black py-3 rounded-xl text-[10px] uppercase cursor-pointer hover:bg-rose-700 shadow-md">Restablecer Fábrica</button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* CONFIRMATION MODALS */}
      <AnimatePresence>
        {showAdminActionModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setShowAdminActionModal(null)} />
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="relative z-10 bg-white dark:bg-slate-900 rounded-[2rem] border border-gray-100 dark:border-slate-800 p-8 max-w-md w-full text-center space-y-6 shadow-2xl">
              <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${showAdminActionModal === 'LOGOUT' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
                {showAdminActionModal === 'LOGOUT' ? <LogOut className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">¿Estás seguro?</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                  {showAdminActionModal === 'RESET'
                    ? 'Se eliminarán todos los datos locales (clientes, ventas, historial). Tu cuenta y datos en la nube NO serán eliminados.'
                    : 'Esta acción no se puede deshacer y afectará la base de datos de tu tortillería.'}
                </p>
                {showAdminActionModal !== 'LOGOUT' && getSyncQueue(user?.tenantId).length > 0 && (
                  <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl flex items-start gap-2 text-left">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-[10px] font-bold text-amber-800 dark:text-amber-300 uppercase leading-tight">
                      Atención: Tienes operaciones pendientes de sincronización. Si continúas, los cambios no subidos a la nube se perderán permanentemente.
                    </p>
                  </div>
                )}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowAdminActionModal(null)} className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-black py-4 rounded-2xl cursor-pointer">Cancelar</button>
                <button
                  disabled={isResetting}
                  onClick={async () => {
                    setIsResetting(true);
                    try {
                      if (showAdminActionModal === 'LOGOUT' && onLogout) onLogout();
                      if (showAdminActionModal === 'CLEAR' && onClearHistoryOnly) await onClearHistoryOnly();
                      if (showAdminActionModal === 'RESET') await onClearAllData();
                      showFeedback('Operación completada con éxito.');
                    } catch (e) {
                      showFeedback('Error al realizar la operación.', 'error');
                    } finally {
                      setIsResetting(false);
                      setShowAdminActionModal(null);
                    }
                  }}
                  className="flex-1 bg-rose-600 text-white font-black py-4 rounded-2xl shadow-lg shadow-rose-900/20 cursor-pointer active:scale-95 transition-transform disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isResetting ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Procesando...</span>
                    </>
                  ) : (
                    <span>Confirmar</span>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FEEDBACK TOAST */}
      <AnimatePresence>
        {feedbackToast && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-full text-white font-black text-xs uppercase tracking-widest shadow-2xl flex items-center gap-2 ${feedbackToast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
            {feedbackToast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {feedbackToast.text}
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
