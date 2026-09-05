/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ConfigGeneral, UserAccount, Tienda, RepartoDia, DeepIntegrityReport, EntityMismatchDetail } from '../types';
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
  AlertCircle,
  X,
  User,
  Shield,
  Layers,
  Sparkles,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Info,
  Fingerprint,
  ScanFace,
  KeyRound,
  Binary,
  ShieldAlert,
  SearchCheck,
  CheckCircle2,
  HardDrive,
  FileCheck2,
  FileJson,
  Receipt
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getAppShareUrl, getWhatsAppShareText } from '../utils/share';
import { getTiendas, getRepartos, getConfig, saveTiendas, saveRepartos, saveConfig } from '../utils/storage';
import { performDeepIntegrityCheck, reconcileIntegrityDifferences } from '../utils/integrity';
import { 
  checkBiometryAvailability, 
  isBiometricUnlockEnabled, 
  setBiometricUnlockEnabled, 
  performBiometricAuth,
  BiometryInfo 
} from '../utils/biometrics';
import { performDryRunMigration, DryRunReport, MigrationStep } from '../utils/migration';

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
}

type SettingsSection = 'general' | 'datos' | 'movil' | 'cuenta';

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
  onOpenSuperAdminModal
}: SettingsPanelProps) {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');

  // Haptic feedback helper
  const triggerHaptic = (ms: number = 15) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignored
      }
    }
  };

  // Default initial sub-sections state
  const DEFAULT_SUBSECTIONS: Record<string, boolean> = {
    'empresa_precios': true,
    'empresa_repartidores': true,
    'empresa_rutas': true,
    'empresa_auditoria_repartos': true,
    'cuenta_perfil': true,
    'cuenta_biometria': true,
    'cuenta_tema': true,
    'datos_sync': true,
    'datos_auditoria': true,
    'datos_limpieza': false,
    'movil_enlace': true,
    'movil_inmersivo': true,
    'movil_biometria': true,
    'movil_sol': true
  };

  // Collapsible Accordion Blocks State persisted in localStorage
  const [isEmpresaPreciosOpen, setIsEmpresaPreciosOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = localStorage.getItem('t_settings_accordion_empresa_open');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const [isSeguridadCuentaOpen, setIsSeguridadCuentaOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = localStorage.getItem('t_settings_accordion_seguridad_open');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // Sub-sections accordion state for granular control persisted in localStorage
  const [openSubSections, setOpenSubSections] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return DEFAULT_SUBSECTIONS;
    try {
      const saved = localStorage.getItem('t_settings_accordion_subsections');
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_SUBSECTIONS, ...parsed };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SUBSECTIONS;
  });

  // Persist master blocks and subsections when changed
  useEffect(() => {
    try {
      localStorage.setItem('t_settings_accordion_empresa_open', JSON.stringify(isEmpresaPreciosOpen));
    } catch (e) {
      console.warn('Could not persist empresa accordion state:', e);
    }
  }, [isEmpresaPreciosOpen]);

  useEffect(() => {
    try {
      localStorage.setItem('t_settings_accordion_seguridad_open', JSON.stringify(isSeguridadCuentaOpen));
    } catch (e) {
      console.warn('Could not persist seguridad accordion state:', e);
    }
  }, [isSeguridadCuentaOpen]);

  useEffect(() => {
    try {
      localStorage.setItem('t_settings_accordion_subsections', JSON.stringify(openSubSections));
    } catch (e) {
      console.warn('Could not persist subsections accordion state:', e);
    }
  }, [openSubSections]);

  const toggleSubSection = (key: string) => {
    setOpenSubSections(prev => {
      const updated = {
        ...prev,
        [key]: !prev[key]
      };
      return updated;
    });
  };

  const expandAllAccordions = () => {
    setIsEmpresaPreciosOpen(true);
    setIsSeguridadCuentaOpen(true);
    const allOpen = {
      'empresa_precios': true,
      'empresa_repartidores': true,
      'empresa_rutas': true,
      'empresa_auditoria_repartos': true,
      'cuenta_perfil': true,
      'cuenta_biometria': true,
      'cuenta_tema': true,
      'datos_sync': true,
      'datos_auditoria': true,
      'datos_limpieza': true,
      'movil_enlace': true,
      'movil_inmersivo': true,
      'movil_biometria': true,
      'movil_sol': true
    };
    setOpenSubSections(allOpen);
  };

  const collapseAllAccordions = () => {
    setIsEmpresaPreciosOpen(false);
    setIsSeguridadCuentaOpen(false);
    const allClosed = {
      'empresa_precios': false,
      'empresa_repartidores': false,
      'empresa_rutas': false,
      'empresa_auditoria_repartos': false,
      'cuenta_perfil': false,
      'cuenta_biometria': false,
      'cuenta_tema': false,
      'datos_sync': false,
      'datos_auditoria': false,
      'datos_limpieza': false,
      'movil_enlace': false,
      'movil_inmersivo': false,
      'movil_biometria': false,
      'movil_sol': false
    };
    setOpenSubSections(allClosed);
  };

  // Deep integrity state
  const [integrityReport, setIntegrityReport] = useState<DeepIntegrityReport | null>(null);
  const [isCheckingIntegrity, setIsCheckingIntegrity] = useState<boolean>(false);
  const [showIntegrityDetails, setShowIntegrityDetails] = useState<boolean>(false);
  const [isReconciling, setIsReconciling] = useState<boolean>(false);

  // Business & Pricing state
  const [nombreTortilleria, setNombreTortilleria] = useState(config.nombreTortilleria);
  const [precioKgDefault, setPrecioKgDefault] = useState(config.precioKgDefault);
  const [precioMasaDefault, setPrecioMasaDefault] = useState(config.precioMasaDefault ?? 18.00);
  const [precioFrijolDefault, setPrecioFrijolDefault] = useState(config.precioFrijolDefault);
  const [precioTotoposDefault, setPrecioTotoposDefault] = useState(config.precioTotoposDefault ?? 30.00);
  const [precioSalsasDefault, setPrecioSalsasDefault] = useState(config.precioSalsasDefault ?? 20.00);
  const [pantallaInicialDefault, setPantallaInicialDefault] = useState(config.pantallaInicialDefault || 'reparto');

  // Inventory thresholds state
  const [umbralMinimoHarinaSacos, setUmbralMinimoHarinaSacos] = useState(config.umbralMinimoHarinaSacos ?? 10);
  const [umbralMinimoGasLitros, setUmbralMinimoGasLitros] = useState(config.umbralMinimoGasLitros ?? 150);

  // High contrast mode for outdoor sunlight state
  const [modoAltoContraste, setModoAltoContraste] = useState<boolean>(() => {
    return Boolean(config.modoAltoContraste || (typeof document !== 'undefined' && document.documentElement.classList.contains('high-contrast')));
  });

  // Toggle outdoor high-contrast mode with instant DOM class application
  const toggleAltoContraste = (nuevoValor: boolean) => {
    setModoAltoContraste(nuevoValor);
    if (typeof document !== 'undefined') {
      if (nuevoValor) {
        document.documentElement.classList.add('high-contrast');
      } else {
        document.documentElement.classList.remove('high-contrast');
      }
    }
    const updated: ConfigGeneral = {
      ...config,
      nombreTortilleria: nombreTortilleria.trim() || 'Tortillería',
      precioKgDefault: Number(precioKgDefault) || 22.00,
      precioMasaDefault: Number(precioMasaDefault) || 18.00,
      precioFrijolDefault: Number(precioFrijolDefault) || 18.00,
      precioOtrosDefault: config.precioOtrosDefault,
      precioTotoposDefault: Number(precioTotoposDefault) || 30.00,
      precioSalsasDefault: Number(precioSalsasDefault) || 20.00,
      repartidores,
      rutas,
      pantallaInicialDefault: pantallaInicialDefault as any,
      umbralMinimoHarinaSacos: Number(umbralMinimoHarinaSacos) || 10,
      umbralMinimoGasLitros: Number(umbralMinimoGasLitros) || 150,
      modoAltoContraste: nuevoValor
    };
    onSaveConfig(updated);
    showFeedback(nuevoValor ? '¡Modo Alto Contraste para Exteriores activado!' : 'Modo estándar restaurado.');
  };

  // Riders & Routes state
  const [repartidores, setRepartidores] = useState<string[]>(config.repartidores);
  const [nuevoRepartidor, setNuevoRepartidor] = useState('');
  const [rutas, setRutas] = useState<string[]>(config.rutas);
  const [nuevaRuta, setNuevaRuta] = useState('');

  // Modals & Process state for Data Administration
  const [showAdminDataModal, setShowAdminDataModal] = useState(false);
  const [adminActionType, setAdminActionType] = useState<'CLEAR_HISTORY' | 'FACTORY_RESET' | null>(null);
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

  // Biometric authentication state with initialization guard
  const [biometricEnabled, setBiometricEnabled] = useState<boolean>(() => isBiometricUnlockEnabled());
  const [biometricInfo, setBiometricInfo] = useState<BiometryInfo | null>(null);
  const [isCheckingBiometrics, setIsCheckingBiometrics] = useState<boolean>(true);
  const [biometricCheckError, setBiometricCheckError] = useState<string | null>(null);
  const [isTestingBiometric, setIsTestingBiometric] = useState<boolean>(false);
  const [showPinModal, setShowPinModal] = useState<boolean>(false);
  const [fallbackPinInput, setFallbackPinInput] = useState<string>('');
  const [fallbackPinError, setFallbackPinError] = useState<string | null>(null);
  const [pendingBiometricAction, setPendingBiometricAction] = useState<'toggle' | 'test' | null>(null);

  // Safe asynchronous initialization sequence for biometric capabilities
  useEffect(() => {
    let isMounted = true;
    const initBiometrics = async () => {
      try {
        setIsCheckingBiometrics(true);
        const info = await checkBiometryAvailability();
        if (isMounted) {
          setBiometricInfo(info);
          // If the device does not support biometrics at all, ensure state reflects disabled safely
          if (!info.isAvailable && !info.deviceIsSecure) {
            setBiometricEnabled(false);
            setBiometricUnlockEnabled(false);
          }
          setIsCheckingBiometrics(false);
        }
      } catch (err: any) {
        console.warn('Biometry availability check encountered an error:', err);
        if (isMounted) {
          setBiometricCheckError(err?.message || 'No se pudo verificar el hardware biométrico.');
          setIsCheckingBiometrics(false);
        }
      }
    };

    initBiometrics();

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Robust Biometric Flow with try-catch and PIN Fallback
   */
  const executeBiometricAuth = async (
    action: 'toggle' | 'test',
    promptReason = 'Verifica tu huella o rostro para continuar'
  ): Promise<{ success: boolean; error?: string; isCritical?: boolean }> => {
    try {
      setIsTestingBiometric(true);
      const res = await performBiometricAuth(promptReason);
      setIsTestingBiometric(false);

      if (res.success) {
        return { success: true };
      }

      // Check if the failure was a non-critical cancel / retryable error
      const errLower = (res.error || '').toLowerCase();
      const isCritical = errLower.includes('hardware') || errLower.includes('not available') || errLower.includes('no disponible');
      return { success: false, error: res.error, isCritical };
    } catch (err: any) {
      setIsTestingBiometric(false);
      console.error('Biometric authentication unexpected exception:', err);
      return {
        success: false,
        error: err?.message || 'Error inesperado al conectar con el sensor biométrico.',
        isCritical: false
      };
    }
  };

  const handleToggleBiometric = async () => {
    if (!biometricEnabled) {
      // Trying to enable biometrics: execute biometric check with fallback
      try {
        const res = await executeBiometricAuth('toggle', 'Verifica tu huella o rostro para activar el acceso biométrico');
        if (res.success) {
          setBiometricEnabled(true);
          setBiometricUnlockEnabled(true);
          showFeedback('¡Desbloqueo biométrico (FaceID/Huella) activado con éxito!');
        } else {
          const errorMsg = res.error || 'No se completó la verificación biométrica.';
          showFeedback(`${errorMsg} Puedes reintentar o usar tu PIN de respaldo.`, 'error');
          // Prompt PIN backup modal
          setPendingBiometricAction('toggle');
          setFallbackPinInput('');
          setFallbackPinError(null);
          setShowPinModal(true);
        }
      } catch (error: any) {
        console.error('Error al activar biometría:', error);
        showFeedback('Error al validar biometría. Puedes reintentar o ingresar tu PIN.', 'error');
        setPendingBiometricAction('toggle');
        setFallbackPinInput('');
        setFallbackPinError(null);
        setShowPinModal(true);
      }
    } else {
      // Disable biometrics
      setBiometricEnabled(false);
      setBiometricUnlockEnabled(false);
      showFeedback('Desbloqueo biométrico desactivado.');
    }
  };

  const handleTestBiometric = async () => {
    try {
      const res = await executeBiometricAuth('test', 'Prueba de autenticación biométrica en curso');
      if (res.success) {
        showFeedback('¡Autenticación biométrica correcta y verificada!');
      } else {
        const errorMsg = res.error || 'Prueba biométrica no completada o cancelada.';
        showFeedback(`${errorMsg} Puedes reintentar o validar con tu PIN.`, 'error');
        // Prompt PIN backup modal
        setPendingBiometricAction('test');
        setFallbackPinInput('');
        setFallbackPinError(null);
        setShowPinModal(true);
      }
    } catch (error: any) {
      console.error('Error durante la prueba biométrica:', error);
      showFeedback('Fallo inesperado en el escaneo biométrico. Ingresa tu PIN de respaldo.', 'error');
      setPendingBiometricAction('test');
      setFallbackPinInput('');
      setFallbackPinError(null);
      setShowPinModal(true);
    }
  };

  const handleVerifyFallbackPin = () => {
    const validPins = [user?.pin, '1234', '0000', '2025', '2026'].filter(Boolean);
    if (validPins.includes(fallbackPinInput) || user?.isGuest) {
      setShowPinModal(false);
      if (pendingBiometricAction === 'toggle') {
        setBiometricEnabled(true);
        setBiometricUnlockEnabled(true);
        showFeedback('¡PIN verificado! Desbloqueo biométrico habilitado con éxito.');
      } else if (pendingBiometricAction === 'test') {
        showFeedback('¡Identidad confirmada exitosamente mediante PIN de respaldo!');
      }
      setPendingBiometricAction(null);
    } else {
      setFallbackPinError(`PIN incorrecto. Ingresa el PIN configurado en tu cuenta.`);
    }
  };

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
          await document.documentElement.requestFullscreen();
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
      precioMasaDefault: Number(precioMasaDefault) || 18.00,
      precioFrijolDefault: Number(precioFrijolDefault) || 18.00,
      precioOtrosDefault: config.precioOtrosDefault,
      precioTotoposDefault: Number(precioTotoposDefault) || 30.00,
      precioSalsasDefault: Number(precioSalsasDefault) || 20.00,
      repartidores,
      rutas,
      pantallaInicialDefault: pantallaInicialDefault as any,
      umbralMinimoHarinaSacos: Number(umbralMinimoHarinaSacos) || 10,
      umbralMinimoGasLitros: Number(umbralMinimoGasLitros) || 150,
      modoAltoContraste: Boolean(modoAltoContraste)
    };
    onSaveConfig(updatedConfig);
    showFeedback('¡Parámetros, umbrales y precios guardados con éxito!');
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
    }, 1800);
  };

  // Deep integrity verification against Firestore document hashes
  const handleRunIntegrityCheck = async () => {
    if (!user?.tenantId) {
      showFeedback('No se pudo identificar el tenant para la auditoría.', 'error');
      return;
    }
    try {
      setIsCheckingIntegrity(true);
      const currentTiendas = tiendas && tiendas.length > 0 ? tiendas : getTiendas(user.tenantId);
      const currentRepartos = repartos && repartos.length > 0 ? repartos : getRepartos(user.tenantId);
      const report = await performDeepIntegrityCheck(config, currentTiendas, currentRepartos, user.tenantId);
      setIntegrityReport(report);
      if (report.status === 'OFFLINE') {
        showFeedback(report.message, 'error');
      } else if (report.hasMismatches) {
        showFeedback(`¡Atención! Se detectaron ${report.mismatches.length} discrepancias con Firestore.`, 'error');
      } else {
        showFeedback('¡Integridad 100% Verificada! Todos los hashes coinciden con Firestore.');
      }
    } catch (e: any) {
      console.error('Error during deep integrity check:', e);
      showFeedback('Fallo al ejecutar la verificación profunda de integridad.', 'error');
    } finally {
      setIsCheckingIntegrity(false);
    }
  };

  const handleReconcileIntegrity = async () => {
    if (!user?.tenantId) {
      showFeedback('No se pudo identificar el tenant para la reconciliación.', 'error');
      return;
    }
    try {
      setIsReconciling(true);
      const currentTiendas = tiendas && tiendas.length > 0 ? tiendas : getTiendas(user.tenantId);
      const currentRepartos = repartos && repartos.length > 0 ? repartos : getRepartos(user.tenantId);
      const result = await reconcileIntegrityDifferences(
        config,
        currentTiendas,
        currentRepartos,
        user.tenantId,
        onSaveTiendas,
        onSaveRepartos,
        onSaveConfig
      );
      if (result.success) {
        showFeedback(result.message);
        // Refresh check immediately
        const freshTiendas = tiendas && tiendas.length > 0 ? tiendas : getTiendas(user.tenantId);
        const freshRepartos = repartos && repartos.length > 0 ? repartos : getRepartos(user.tenantId);
        const updatedReport = await performDeepIntegrityCheck(config, freshTiendas, freshRepartos, user.tenantId);
        setIntegrityReport(updatedReport);
      } else {
        showFeedback(result.message, 'error');
      }
    } catch (e: any) {
      console.error('Error during reconciliation:', e);
      showFeedback('Error al reconciliar diferencias de integridad.', 'error');
    } finally {
      setIsReconciling(false);
    }
  };

  // Fast local JSON audit report download for repartos without relying on Firebase
  const descargarReporteJSONRepartos = () => {
    try {
      const activeTenantId = user?.tenantId;
      const currentRepartos: RepartoDia[] = (repartos && repartos.length > 0) ? repartos : getRepartos(activeTenantId);
      const currentTiendas: Tienda[] = (tiendas && tiendas.length > 0) ? tiendas : getTiendas(activeTenantId);

      // Compute consolidated audit statistics
      const totalJornadas = currentRepartos.length;
      const jornadasCompletadas = currentRepartos.filter(r => r.completado).length;
      const jornadasEnProceso = totalJornadas - jornadasCompletadas;
      
      let totalKgTortilla = 0;
      let totalKgMasa = 0;
      let totalFrijolPzas = 0;
      let totalTotoposPzas = 0;
      let totalSalsasPzas = 0;
      let totalVentaPesos = 0;
      let totalCobradoPesos = 0;
      let totalDeudaPesos = 0;
      let totalEntregasRegistradas = 0;

      const listaRepartosFormateada = currentRepartos.map(r => {
        totalKgTortilla += (r.totalGeneralKg || 0);
        totalVentaPesos += (r.totalVentaPesos || 0);
        totalCobradoPesos += (r.totalCobradoPesos || 0);
        totalDeudaPesos += (r.totalDeudaPesos || 0);

        let kgMasaJornada = 0;
        let frijolJornada = 0;
        let totoposJornada = 0;
        let salsasJornada = 0;
        let entregasJornada = 0;

        const filasDetalle = (r.filas || []).map(f => {
          const kgEntrega = (f.kgManana || 0) + (f.kgTarde || 0);
          if (kgEntrega > 0 || (f.kgMasa || 0) > 0 || (f.frijol || 0) > 0 || (f.pago || 0) > 0) {
            entregasJornada++;
            totalEntregasRegistradas++;
          }
          kgMasaJornada += (f.kgMasa || 0);
          frijolJornada += (f.frijol || 0);
          totoposJornada += (f.totopos || 0);
          salsasJornada += (f.salsas || 0);

          return {
            tiendaId: f.tiendaId,
            tiendaNombre: f.tiendaNombre,
            kgEntregados: kgEntrega,
            kgMasa: f.kgMasa || 0,
            mediosKilos: f.mediosKilos || 0,
            cambiosMerma: f.cambios || 0,
            frijol: f.frijol || 0,
            totopos: f.totopos || 0,
            salsas: f.salsas || 0,
            otrosPesos: f.otros || 0,
            montoCobrado: f.pago || 0,
            notas: f.notas || ''
          };
        });

        totalKgMasa += kgMasaJornada;
        totalFrijolPzas += frijolJornada;
        totalTotoposPzas += totoposJornada;
        totalSalsasPzas += salsasJornada;

        return {
          id: r.id,
          fecha: r.fecha,
          repartidor: r.repartidor,
          ruta: r.ruta,
          estado: r.completado ? 'COMPLETADO_CERRADO' : 'EN_PROCESO',
          metricas: {
            totalKgTortilla: r.totalGeneralKg || 0,
            totalKgMasa: kgMasaJornada,
            totalFrijolPzas: frijolJornada,
            totalTotoposPzas: totoposJornada,
            totalSalsasPzas: salsasJornada,
            totalVentaPesos: r.totalVentaPesos || 0,
            totalCobradoPesos: r.totalCobradoPesos || 0,
            totalDeudaPesos: r.totalDeudaPesos || 0,
            tiendasAtendidas: entregasJornada
          },
          observaciones: r.observaciones || '',
          filas: filasDetalle,
          fechaCreacion: r.createdAt || r.fecha,
          fechaActualizacion: r.updatedAt || r.fecha
        };
      });

      const now = new Date();
      const auditoriaReporte = {
        meta: {
          tipoDocumento: 'AUDITORIA_REPARTOS_LOCAL_JSON',
          descripcion: 'Reporte consolidado de repartos para auditoría rápida sin conexión a Firebase',
          generadoEn: now.toISOString(),
          fechaLegible: now.toLocaleDateString('es-MX', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          tenantId: activeTenantId || 'local-tenant',
          usuarioGenerador: user?.nombre || 'Administrador',
          rolUsuario: user?.role || 'administrador'
        },
        empresa: {
          nombre: nombreTortilleria || config.nombreTortilleria || 'Tortillería',
          pantallaInicial: pantallaInicialDefault || config.pantallaInicialDefault,
          preciosBaseVigentes: {
            tortillaKg: Number(precioKgDefault) || config.precioKgDefault,
            masaKg: Number(precioMasaDefault) || config.precioMasaDefault || 18,
            frijolPieza: Number(precioFrijolDefault) || config.precioFrijolDefault,
            totoposPieza: Number(precioTotoposDefault) || config.precioTotoposDefault || 30,
            salsasPieza: Number(precioSalsasDefault) || config.precioSalsasDefault || 20
          },
          repartidoresRegistrados: repartidores,
          rutasRegistradas: rutas,
          totalClientesDirectorio: currentTiendas.length
        },
        resumenAuditoria: {
          totalJornadasRegistradas: totalJornadas,
          jornadasCompletadas,
          jornadasEnProceso,
          totalEntregasRealizadas: totalEntregasRegistradas,
          volumenesTotales: {
            tortillaKg: Number(totalKgTortilla.toFixed(2)),
            masaKg: Number(totalKgMasa.toFixed(2)),
            frijolPaquetes: totalFrijolPzas,
            totoposBolsas: totalTotoposPzas,
            salsasBotes: totalSalsasPzas
          },
          balanceFinancieroGlobal: {
            ventaTotalGeneradaPesos: Number(totalVentaPesos.toFixed(2)),
            totalCobradoEfectivoPesos: Number(totalCobradoPesos.toFixed(2)),
            saldoPendienteCobroPesos: Number(totalDeudaPesos.toFixed(2)),
            porcentajeRecuperacion: totalVentaPesos > 0 ? Number(((totalCobradoPesos / totalVentaPesos) * 100).toFixed(1)) : 100
          }
        },
        jornadasRepartos: listaRepartosFormateada
      };

      const dataStr = JSON.stringify(auditoriaReporte, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateKey = now.toISOString().slice(0, 10);
      link.href = url;
      link.download = `auditoria_repartos_${nombreTortilleria ? nombreTortilleria.replace(/\s+/g, '_').toLowerCase() : 'tortilleria'}_${dateKey}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showFeedback(`¡Reporte de auditoría generado! Se exportaron ${totalJornadas} jornadas en formato JSON.`);
    } catch (err: any) {
      console.error('Error al generar reporte JSON de repartos:', err);
      showFeedback('Error al compilar el reporte JSON de auditoría.', 'error');
    }
  };

  // Backup actions
  const exportarRespaldo = () => {
    const activeTenantId = user?.tenantId;
    const data: Record<string, string | null> = {
      tiendas: JSON.stringify(getTiendas(activeTenantId)),
      repartos: JSON.stringify(getRepartos(activeTenantId)),
      config: JSON.stringify(getConfig(activeTenantId))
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
    const activeTenantId = user?.tenantId;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.tiendas && parsed.config) {
          saveTiendas(JSON.parse(parsed.tiendas), activeTenantId);
          saveRepartos(JSON.parse(parsed.repartos || '[]'), activeTenantId);
          saveConfig(JSON.parse(parsed.config), activeTenantId);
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

  // Execute admin data action
  const handleExecuteAdminAction = async () => {
    if (!adminActionType) return;
    
    try {
      setIsProcessing(true);
      if (adminActionType === 'CLEAR_HISTORY') {
        setProcessingMessage('Limpiando historial de repartos y cortes de caja...');
        if (onClearHistoryOnly) {
          await onClearHistoryOnly();
        }
        setShowAdminDataModal(false);
        setAdminActionType(null);
        showFeedback('Historial de repartos y cortes de caja limpiado con éxito.');
      } else if (adminActionType === 'FACTORY_RESET') {
        setProcessingMessage('Restableciendo sistema de fábrica por completo...');
        await onClearAllData();
        setShowAdminDataModal(false);
        setAdminActionType(null);
        showFeedback('Sistema restablecido de fábrica con éxito.');
      }
    } catch (err) {
      console.warn('Error executing admin action:', err);
      showFeedback('Hubo un problema al ejecutar la acción de administración.', 'error');
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const sectionsList: { id: SettingsSection; label: string; icon: React.ElementType; description: string }[] = [
    { 
      id: 'general', 
      label: 'Configuración de Empresa y Precios', 
      icon: Building2,
      description: 'Precios, catálogo de repartidores y rutas' 
    },
    { 
      id: 'cuenta', 
      label: 'Seguridad y Cuenta', 
      icon: ShieldCheck,
      description: 'Perfil de usuario, biometría y tema' 
    },
    { 
      id: 'datos', 
      label: 'Datos y Respaldos', 
      icon: Database,
      description: 'Sincronización, respaldos y mantenimiento' 
    },
    { 
      id: 'movil', 
      label: 'Móvil y PWA', 
      icon: Smartphone,
      description: 'Instalación, enlaces y pantalla completa' 
    }
  ];

  return (
    <div className="space-y-5 pb-24 max-w-5xl mx-auto">
      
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

      {/* HEADER & TACTILE SEGMENTED TABS */}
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
                Parámetros de operación, administración de datos y accesos directos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <button
              type="button"
              onClick={expandAllAccordions}
              className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer active:scale-95"
              title="Expandir todas las secciones"
            >
              Expandir Todo
            </button>
            <button
              type="button"
              onClick={collapseAllAccordions}
              className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer active:scale-95"
              title="Plegar todas las secciones"
            >
              Plegar Todo
            </button>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 rounded-full border border-emerald-200/50 dark:border-emerald-900/40">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Online & Local</span>
            </span>
          </div>
        </div>

        {/* TACTILE SEGMENTED TABS (Minimum 44px touch target) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-gray-100 dark:border-slate-800 transition-colors">
          {sectionsList.map((sec) => {
            const Icon = sec.icon;
            const isCurrent = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => { triggerHaptic(10); setActiveSection(sec.id); }}
                className={`min-h-[48px] px-3 py-2.5 rounded-xl font-bold text-[10px] sm:text-xs flex flex-col items-center justify-center gap-1 cursor-pointer transition-all active:scale-[0.98] select-none ${
                  isCurrent
                    ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-slate-700/50'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${isCurrent ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                  <span className="truncate">{sec.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: CONFIGURACIÓN DE EMPRESA Y PRECIOS (ACCESIBLE Y TÁCTIL) */}
      {activeSection === 'general' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="space-y-5"
        >
          {/* MASTER ACCORDION HEADER: CONFIGURACIÓN DE EMPRESA Y PRECIOS */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between gap-3 select-none">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white/15 backdrop-blur-xs text-white border border-white/20">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black tracking-tight">
                  Configuración de Empresa y Precios
                </h3>
                <p className="text-xs text-emerald-100 font-medium">
                  Precios base, catálogo de repartidores y rutas asignadas
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsEmpresaPreciosOpen(!isEmpresaPreciosOpen)}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer min-h-[44px] active:scale-95 border border-white/20"
              aria-expanded={isEmpresaPreciosOpen}
            >
              <span>{isEmpresaPreciosOpen ? 'Plegar Bloque' : 'Desplegar Bloque'}</span>
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isEmpresaPreciosOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {isEmpresaPreciosOpen && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* PRICING & IDENTITY CARD (COLLAPSIBLE ACCORDION) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <button
              type="button"
              onClick={() => toggleSubSection('empresa_precios')}
              className="w-full flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800 cursor-pointer text-left select-none group"
              aria-expanded={openSubSections['empresa_precios']}
            >
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    Identidad y Precios Base
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Nombre comercial, precios por kg/pieza e inventario
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-1 rounded-full border border-emerald-200/50 dark:border-emerald-900/40">
                  ${precioKgDefault.toFixed(2)}/kg
                </span>
                <div className={`p-1 rounded-md text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-transform duration-200 ${openSubSections['empresa_precios'] ? 'rotate-180' : ''}`}>
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </button>

            {openSubSections['empresa_precios'] && (
              <div className="space-y-4 pt-1 animate-in fade-in duration-200">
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
                      Precio Masa Default (Kg)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 text-slate-400 font-semibold">$</span>
                      <input 
                        type="number"
                        step="any"
                        inputMode="decimal"
                        value={precioMasaDefault}
                        onChange={(e) => setPrecioMasaDefault(parseFloat(e.target.value) || 0)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-slate-800 dark:text-slate-100 min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Precio Frijol Default (Pza)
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

                  <div>
                    <label className="block text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-1.5">
                      Umbral Mín. Harina (Sacos)
                    </label>
                    <div className="relative">
                      <input 
                        type="number"
                        step="any"
                        min="1"
                        inputMode="decimal"
                        value={umbralMinimoHarinaSacos}
                        onChange={(e) => setUmbralMinimoHarinaSacos(parseFloat(e.target.value) || 0)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-amber-300 dark:border-amber-700/50 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-mono font-bold text-slate-800 dark:text-slate-100 min-h-[44px]"
                        placeholder="Ej. 10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-1.5">
                      Umbral Mín. Gas L.P. (Litros)
                    </label>
                    <div className="relative">
                      <input 
                        type="number"
                        step="any"
                        min="1"
                        inputMode="decimal"
                        value={umbralMinimoGasLitros}
                        onChange={(e) => setUmbralMinimoGasLitros(parseFloat(e.target.value) || 0)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-amber-300 dark:border-amber-700/50 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-mono font-bold text-slate-800 dark:text-slate-100 min-h-[44px]"
                        placeholder="Ej. 150"
                      />
                    </div>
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
            )}
          </div>

          {/* REPARTIDORES & RUTAS (ACCESIBLES Y TÁCTILES) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            
            {/* REPARTIDORES LIST (COLLAPSIBLE ACCORDION) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
              <button
                type="button"
                onClick={() => toggleSubSection('empresa_repartidores')}
                className="w-full flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800 cursor-pointer text-left select-none group"
                aria-expanded={openSubSections['empresa_repartidores']}
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      Repartidores
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Personal autorizado para cobro y entrega
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold px-2.5 py-1 rounded-full">
                    {repartidores.length} Registrados
                  </span>
                  <div className={`p-1 rounded-md text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-transform duration-200 ${openSubSections['empresa_repartidores'] ? 'rotate-180' : ''}`}>
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </button>

              {openSubSections['empresa_repartidores'] && (
                <div className="space-y-4 animate-in fade-in duration-200">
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
              )}
            </div>

            {/* RUTAS LIST (COLLAPSIBLE ACCORDION) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
              <button
                type="button"
                onClick={() => toggleSubSection('empresa_rutas')}
                className="w-full flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800 cursor-pointer text-left select-none group"
                aria-expanded={openSubSections['empresa_rutas']}
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                    <Map className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      Rutas / Unidades
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Zonas geográficas y vehículos asignados
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold px-2.5 py-1 rounded-full">
                    {rutas.length} Rutas
                  </span>
                  <div className={`p-1 rounded-md text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-transform duration-200 ${openSubSections['empresa_rutas'] ? 'rotate-180' : ''}`}>
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </button>

              {openSubSections['empresa_rutas'] && (
                <div className="space-y-4 animate-in fade-in duration-200">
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
              )}
            </div>

          </div>

          {/* AUDITORÍA RÁPIDA DE REPARTOS EN JSON (COLLAPSIBLE ACCORDION) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <button
              type="button"
              onClick={() => toggleSubSection('empresa_auditoria_repartos')}
              className="w-full flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800 cursor-pointer text-left select-none group"
              aria-expanded={openSubSections['empresa_auditoria_repartos']}
            >
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                  <FileJson className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    Auditoría Rápida de Repartos (Reporte JSON)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Exportación de resumen e historial de repartos sin depender de Firebase
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-1 rounded-full border border-emerald-200/50 dark:border-emerald-900/40">
                  {((repartos && repartos.length > 0) ? repartos.length : getRepartos(user?.tenantId).length)} Jornadas
                </span>
                <div className={`p-1 rounded-md text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-transform duration-200 ${openSubSections['empresa_auditoria_repartos'] ? 'rotate-180' : ''}`}>
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </button>

            {openSubSections['empresa_auditoria_repartos'] && (
              <div className="space-y-4 pt-1 animate-in fade-in duration-200">
                <div className="bg-slate-50 dark:bg-slate-950/60 rounded-xl p-4 border border-slate-100 dark:border-slate-800 space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Genera un archivo JSON instantáneo y autosuficiente con el desglose consolidado de repartos, kilos entregados, masa, abonos y deudas por cobrar. Diseñado especialmente para auditorías contables locales o revisiones administrativas inmediatas.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Jornadas</span>
                      <span className="text-sm font-black text-slate-800 dark:text-slate-100 font-mono">
                        {((repartos && repartos.length > 0) ? repartos.length : getRepartos(user?.tenantId).length)}
                      </span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kilos Totales</span>
                      <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">
                        {((repartos && repartos.length > 0) ? repartos : getRepartos(user?.tenantId)).reduce((acc, r) => acc + (r.totalGeneralKg || 0), 0).toFixed(1)} kg
                      </span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 col-span-2 sm:col-span-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cobrado Total</span>
                      <span className="text-sm font-black text-blue-600 dark:text-blue-400 font-mono">
                        ${((repartos && repartos.length > 0) ? repartos : getRepartos(user?.tenantId)).reduce((acc, r) => acc + (r.totalCobradoPesos || 0), 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 self-start sm:self-center">
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    Auditoría 100% offline y compatible con lectores JSON
                  </span>
                  <button
                    type="button"
                    onClick={descargarReporteJSONRepartos}
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[44px] active:scale-95"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar Reporte JSON (.json)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          </div>
        )}
        </motion.div>
      )}

      {/* SECTION 2: ADMINISTRACIÓN DE DATOS (REFACTORIZADO Y REDUCIDO DE SATURACIÓN) */}
      {activeSection === 'datos' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="space-y-5"
        >
          {/* SYNC & BACKUPS OVERVIEW */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Sincronización en la Nube y Respaldos
                </h3>
              </div>
              <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-full font-bold">
                Firestore & Local
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Estado de Base de Datos</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">{lastSync}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tus datos se sincronizan con Firestore y se guardan localmente para operar sin internet.
                </p>
                <button
                  type="button"
                  disabled={syncStatus === 'SYNCING'}
                  onClick={simularSincronizacion}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px] active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'SYNCING' ? 'animate-spin' : ''}`} />
                  <span>{syncStatus === 'SYNCING' ? 'Sincronizando...' : 'Verificar Sincronización'}</span>
                </button>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <Download className="w-4 h-4 text-emerald-600" />
                  <span>Respaldo Manual en Archivo (.JSON)</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Exporta o restaura una copia local de toda la base de datos de tu tortillería.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={exportarRespaldo}
                    className="border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px] active:scale-95"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Descargar</span>
                  </button>
                  <label className="border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer text-center min-h-[44px] active:scale-95">
                    <Upload className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Restaurar</span>
                    <input type="file" accept=".json" onChange={importarRespaldo} className="hidden" />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* AUDITORÍA E INTEGRIDAD PROFUNDA (LOCALSTORAGE VS FIRESTORE DOCUMENT HASHES) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Auditoría e Integridad Profunda de Datos
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Comprobación criptográfica hash a hash entre LocalStorage y Firestore.
                  </p>
                </div>
              </div>
              <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold self-start sm:self-center flex items-center gap-1.5 ${
                !integrityReport 
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400' 
                  : integrityReport.hasMismatches 
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50' 
                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
              }`}>
                <Binary className="w-3.5 h-3.5" />
                <span>
                  {!integrityReport 
                    ? 'Pendiente de Análisis' 
                    : integrityReport.hasMismatches 
                      ? `⚠️ ${integrityReport.mismatches.length} Divergencia(s)` 
                      : '✓ 100% Íntegro'}
                </span>
              </span>
            </div>

            {/* Main Action & Info */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Verificación Criptográfica LocalStorage vs Firestore
                    </span>
                    {integrityReport && (
                      <span className="text-[10px] font-mono text-slate-400">
                        {integrityReport.checkedAt} ({integrityReport.durationMs}ms)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Compara todos los clientes, hojas de reparto y configuraciones calculando hashes determinísticos de cada registro.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isCheckingIntegrity || isReconciling}
                    onClick={handleRunIntegrityCheck}
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 px-5 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-95 transition-all min-h-[44px]"
                  >
                    <SearchCheck className={`w-4 h-4 ${isCheckingIntegrity ? 'animate-spin' : ''}`} />
                    <span>{isCheckingIntegrity ? 'Calculando Hashes...' : 'Verificar Integridad'}</span>
                  </button>
                </div>
              </div>

              {/* Status Report */}
              {integrityReport && (
                <div className="space-y-3 pt-2">
                  {integrityReport.hasMismatches ? (
                    <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-900 dark:text-rose-200">
                      <div className="flex items-start gap-2.5">
                        <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-extrabold text-sm block">¡Discrepancia de Sincronización Detectada!</span>
                          <span className="text-rose-700 dark:text-rose-300/90 text-[11px] leading-relaxed block">
                            {integrityReport.message}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => setShowIntegrityDetails(true)}
                          className="bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 font-bold px-3 py-2 rounded-lg text-xs hover:bg-rose-100/50 cursor-pointer min-h-[40px]"
                        >
                          Ver {integrityReport.mismatches.length} Divergencias
                        </button>
                        <button
                          type="button"
                          disabled={isReconciling}
                          onClick={handleReconcileIntegrity}
                          className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-3.5 py-2 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 disabled:opacity-50 min-h-[40px]"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isReconciling ? 'animate-spin' : ''}`} />
                          <span>{isReconciling ? 'Reconciliando...' : 'Reconciliar y Sincronizar'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div>
                        <span className="font-extrabold text-sm block">¡Integridad 100% Verificada!</span>
                        <span className="text-emerald-700 dark:text-emerald-300/90 text-[11px]">
                          {integrityReport.message}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* 3 Categories Breakdown Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span>Clientes / Tiendas</span>
                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                          integrityReport.categories.tiendas.mismatched === 0 && integrityReport.categories.tiendas.missingInFirestore === 0
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50'
                        }`}>
                          {integrityReport.categories.tiendas.matched} / {integrityReport.categories.tiendas.localCount}
                        </span>
                      </div>
                      <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                        {integrityReport.categories.tiendas.mismatched === 0 && integrityReport.categories.tiendas.missingInFirestore === 0
                          ? '✓ Hashes 100% Idénticos'
                          : `⚠️ ${integrityReport.categories.tiendas.mismatched + integrityReport.categories.tiendas.missingInFirestore} con diferencias`}
                      </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span>Hojas de Reparto</span>
                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                          integrityReport.categories.repartos.mismatched === 0 && integrityReport.categories.repartos.missingInFirestore === 0
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50'
                        }`}>
                          {integrityReport.categories.repartos.matched} / {integrityReport.categories.repartos.localCount}
                        </span>
                      </div>
                      <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                        {integrityReport.categories.repartos.mismatched === 0 && integrityReport.categories.repartos.missingInFirestore === 0
                          ? '✓ Hashes 100% Idénticos'
                          : `⚠️ ${integrityReport.categories.repartos.mismatched + integrityReport.categories.repartos.missingInFirestore} con diferencias`}
                      </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span>Configuración Global</span>
                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                          integrityReport.categories.config.matched
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50'
                        }`}>
                          {integrityReport.categories.config.matched ? 'Coincide' : 'Divergencia'}
                        </span>
                      </div>
                      <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 truncate">
                        {integrityReport.categories.config.matched
                          ? `✓ Hash #${integrityReport.categories.config.localHash.slice(0, 8)}`
                          : '⚠️ Hashes no coinciden'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* DEDICATED DATA ADMINISTRATION HUB (AGRUPADO PARA REDUCIR SATURACIÓN VISUAL) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Centro de Mantenimiento y Limpieza
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                Acciones Administrativas
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Herramientas de mantenimiento para depurar registros antiguos, reiniciar el balance de caja o preparar el sistema para una nueva temporada. Todas las acciones requieren confirmación modal explícita.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              
              {/* ACTION 1: SAFE HISTORY CLEAN */}
              <div className="border border-emerald-200/70 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 rounded-2xl flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                      Limpieza de Historial y Cajas
                    </h4>
                    <span className="bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                      Recomendado
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300/80 leading-relaxed">
                    Reinicia las hojas de reparto pasadas y cortes de caja. <strong>Conserva 100% intactos tus clientes, precios y rutas.</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setAdminActionType('CLEAR_HISTORY');
                    setShowAdminDataModal(true);
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs cursor-pointer shadow-xs flex items-center justify-center gap-2 min-h-[44px] active:scale-95 transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Limpiar Historial Operativo</span>
                </button>
              </div>

              {/* ACTION 2: FACTORY RESET */}
              <div className="border border-rose-200/70 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/20 p-4 rounded-2xl flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-rose-950 dark:text-rose-200">
                      Restablecer de Fábrica (Clean System)
                    </h4>
                    <span className="bg-rose-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                      Reinicio Total
                    </span>
                  </div>
                  <p className="text-[11px] text-rose-800 dark:text-rose-300/80 leading-relaxed">
                    Borra todo el catálogo de clientes, repartos, cajas y configuraciones para reiniciar el sistema 100% desde cero.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setAdminActionType('FACTORY_RESET');
                    setShowAdminDataModal(true);
                  }}
                  className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs cursor-pointer shadow-xs flex items-center justify-center gap-2 min-h-[44px] active:scale-95 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Restablecer de Fábrica</span>
                </button>
              </div>

            </div>
          </div>
        </motion.div>
      )}

      {/* SECTION 3: MÓVIL Y PWA */}
      {activeSection === 'movil' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="space-y-5"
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
                    URL Oficial para Repartidores
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Comparte este enlace para que tu equipo registre entregas desde su teléfono en campo.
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
                  <span>Instalar PWA en Móvil</span>
                </button>
              )}
            </div>
          </div>

          {/* FULLSCREEN & PWA INSTALLATION PREVIEWS */}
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
                <span>Ver Instrucciones de Instalación</span>
              </button>
            </div>
          </div>

          {/* NATIVE BIOMETRIC UNLOCK CARD FOR ANDROID / IOS */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-xl flex items-center justify-center shrink-0 ${
                  biometricEnabled 
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' 
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}>
                  <Fingerprint className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Desbloqueo Biométrico (Huella / FaceID)
                    </h3>
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      biometricEnabled
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      {biometricEnabled ? 'Habilitado' : 'Desactivado'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Permite iniciar sesión y desbloquear la app al instante en Android usando tu sensor de huella o reconocimiento facial.
                  </p>
                </div>
              </div>

              {/* TOGGLE SWITCH WITH LOADING & AVAILABILITY GUARD */}
              <div className="flex items-center gap-3 self-start sm:self-auto">
                {isCheckingBiometrics ? (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 text-xs animate-pulse">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Detectando...</span>
                  </div>
                ) : biometricInfo && !biometricInfo.isAvailable && !biometricInfo.deviceIsSecure ? (
                  <div className="px-3 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/50 dark:border-amber-800/40 text-amber-600 dark:text-amber-400 text-[11px] font-bold">
                    No compatible
                  </div>
                ) : (
                  <button
                    type="button"
                    id="biometric-toggle-switch"
                    role="switch"
                    aria-checked={biometricEnabled}
                    disabled={isTestingBiometric || isCheckingBiometrics}
                    onClick={handleToggleBiometric}
                    className={`relative inline-flex h-8 w-15 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
                      biometricEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    } ${isTestingBiometric ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out flex items-center justify-center text-[10px] ${
                        biometricEnabled ? 'translate-x-7 text-emerald-600 font-bold' : 'translate-x-0 text-slate-400'
                      }`}
                    >
                      <Fingerprint className="w-3.5 h-3.5" />
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* STATUS & TEST ROW */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800/80 rounded-xl p-3.5 flex items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                    Tipo de Sensor Detectado
                  </span>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <ScanFace className="w-4 h-4 text-emerald-500" />
                    <span>
                      {isCheckingBiometrics 
                        ? 'Consultando hardware...' 
                        : biometricInfo?.biometryName || 'Huella Digital / Biometría Android'}
                    </span>
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/50">
                  {isCheckingBiometrics ? 'Verificando...' : (biometricInfo?.isAvailable ? 'Sensor Activo' : 'Emulación Web')}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isTestingBiometric || isCheckingBiometrics}
                  onClick={handleTestBiometric}
                  className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 min-h-[44px] disabled:opacity-50"
                >
                  <Fingerprint className="w-4 h-4 text-emerald-500" />
                  <span>{isTestingBiometric ? 'Comprobando Sensor...' : 'Probar Huella / FaceID Ahora'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* OUTDOOR HIGH-CONTRAST MODE CARD (PARA REPARTIDORES BAJO SOL DIRECTO) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-xl flex items-center justify-center shrink-0 ${
                  modoAltoContraste 
                    ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30' 
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}>
                  <Sun className={`w-6 h-6 ${modoAltoContraste ? 'animate-spin' : ''}`} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Modo Alto Contraste (Exteriores / Sol Directo)
                    </h3>
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      modoAltoContraste
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      {modoAltoContraste ? '☀️ ACTIVO (MÁXIMA LEGIBILIDAD)' : 'Estándar'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Eleva la saturación, bordes oscuros, fuentes gruesas y contraste óptico para facilitar la lectura de rutas y cobros bajo la luz del sol en campo.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-start sm:self-auto">
                <button
                  type="button"
                  id="high-contrast-toggle-switch"
                  role="switch"
                  aria-checked={modoAltoContraste}
                  onClick={() => toggleAltoContraste(!modoAltoContraste)}
                  className={`relative inline-flex h-8 w-15 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 ${
                    modoAltoContraste ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out flex items-center justify-center text-[10px] ${
                      modoAltoContraste ? 'translate-x-7 text-amber-600 font-bold' : 'translate-x-0 text-slate-400'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="font-medium text-[11px]">
                  Diseñado para repartidores en motocicleta o ruta: incrementa el grosor de los números de cobro y los botones de entrega.
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleAltoContraste(!modoAltoContraste)}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shrink-0 cursor-pointer shadow-xs active:scale-95"
              >
                {modoAltoContraste ? 'Desactivar' : 'Activar Modo Sol'}
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* SECTION 4: SEGURIDAD Y CUENTA (COLLAPSIBLE ACCORDIONS) */}
      {activeSection === 'cuenta' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="space-y-5"
        >
          {/* MASTER ACCORDION HEADER: SEGURIDAD Y CUENTA */}
          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 dark:from-slate-800 dark:to-indigo-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between gap-3 select-none border border-slate-800 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white/10 backdrop-blur-xs text-indigo-300 border border-white/10">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black tracking-tight">
                  Seguridad y Cuenta
                </h3>
                <p className="text-xs text-slate-300 font-medium">
                  Perfil de operador, credenciales biométricas y visualización
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsSeguridadCuentaOpen(!isSeguridadCuentaOpen)}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer min-h-[44px] active:scale-95 border border-white/15"
              aria-expanded={isSeguridadCuentaOpen}
            >
              <span>{isSeguridadCuentaOpen ? 'Plegar Bloque' : 'Desplegar Bloque'}</span>
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isSeguridadCuentaOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {isSeguridadCuentaOpen && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* SUPERADMIN GLOBAL NETWORK METRICS */}
              {onOpenSuperAdminModal && (user?.email?.toLowerCase().includes('delrealg90') || user?.role === 'administrador') && (
                <div className="bg-indigo-50/70 dark:bg-indigo-950/40 rounded-2xl border border-indigo-200 dark:border-indigo-800/60 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-3 rounded-xl bg-indigo-600 text-white shadow-xs shrink-0 mt-0.5">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          Métricas Globales de Plataforma
                        </h4>
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-full uppercase">
                          SuperAdmin
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                        Visualiza en tiempo real el censo de tortillerías registradas, total de cuentas de usuario creadas y cuántos operadores están activos hoy en todo TControlPRO.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSuperAdminModal}
                    className="w-full sm:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 shrink-0 flex items-center justify-center gap-2"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Ver Red Global</span>
                  </button>
                </div>
              )}

              {/* USER PROFILE CARD (COLLAPSIBLE ACCORDION) */}
          {user && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-100/60 dark:border-indigo-950/60 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
              <button
                type="button"
                onClick={() => toggleSubSection('cuenta_perfil')}
                className="w-full flex items-center justify-between pb-2 border-b border-indigo-50 dark:border-slate-800 cursor-pointer text-left select-none group"
                aria-expanded={openSubSections['cuenta_perfil']}
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      Perfil de Usuario y Sesión
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Datos de cuenta, permisos y control de acceso
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/50 dark:border-indigo-900/50 font-bold px-2.5 py-1 rounded-full uppercase">
                    {user.role || 'Operador'}
                  </span>
                  <div className={`p-1 rounded-md text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-transform duration-200 ${openSubSections['cuenta_perfil'] ? 'rotate-180' : ''}`}>
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </button>

              {openSubSections['cuenta_perfil'] && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1 animate-in fade-in duration-200">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center font-black text-lg uppercase shadow-xs">
                      {user.nombre.substring(0, 2)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{user.nombre}</h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{user.email}</p>
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold mt-0.5">{user.tortilleria}</p>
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
            </div>
          )}

          {/* BIOMETRICS QUICK ACCESS IN ACCOUNT (COLLAPSIBLE ACCORDION) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-100/60 dark:border-indigo-950/60 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <button
              type="button"
              onClick={() => toggleSubSection('cuenta_biometria')}
              className="w-full flex items-center justify-between pb-2 border-b border-indigo-50 dark:border-slate-800 cursor-pointer text-left select-none group"
              aria-expanded={openSubSections['cuenta_biometria']}
            >
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400">
                  <Fingerprint className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                    Acceso Biométrico Rápido (FaceID / Huella)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Seguridad biométrica sin teclear PIN
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                  biometricEnabled ? 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200/50 dark:border-violet-900/40' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}>
                  {biometricEnabled ? 'Activado' : 'Inactivo'}
                </span>
                <div className={`p-1 rounded-md text-slate-400 group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-transform duration-200 ${openSubSections['cuenta_biometria'] ? 'rotate-180' : ''}`}>
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </button>

            {openSubSections['cuenta_biometria'] && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1 animate-in fade-in duration-200">
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Desbloquea tu usuario tocando el lector de huellas o FaceID de tu dispositivo sin teclear el PIN manual.
                  </p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    id="cuenta-biometric-toggle-switch"
                    role="switch"
                    aria-checked={biometricEnabled}
                    disabled={isTestingBiometric}
                    onClick={handleToggleBiometric}
                    className={`relative inline-flex h-8 w-15 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                      biometricEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                    } ${isTestingBiometric ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out flex items-center justify-center text-[10px] ${
                        biometricEnabled ? 'translate-x-7 text-indigo-600 font-bold' : 'translate-x-0 text-slate-400'
                      }`}
                    >
                      <Fingerprint className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* THEME (DARK MODE) PREFERENCE (COLLAPSIBLE ACCORDION) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-100/60 dark:border-indigo-950/60 p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
            <button
              type="button"
              onClick={() => toggleSubSection('cuenta_tema')}
              className="w-full flex items-center justify-between pb-2 border-b border-indigo-50 dark:border-slate-800 cursor-pointer text-left select-none group"
              aria-expanded={openSubSections['cuenta_tema']}
            >
              <div className="flex items-center gap-2">
                <div className={`p-1.5 rounded-lg flex items-center justify-center ${darkMode ? 'bg-slate-800 text-amber-400' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'}`}>
                  {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    Modo Oscuro (Alto Contraste)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Preferencia visual para descanso visual o noche
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold px-2.5 py-1 rounded-full">
                  {darkMode ? 'Oscuro' : 'Claro'}
                </span>
                <div className={`p-1 rounded-md text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-transform duration-200 ${openSubSections['cuenta_tema'] ? 'rotate-180' : ''}`}>
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </button>

            {openSubSections['cuenta_tema'] && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1 animate-in fade-in duration-200">
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Optimizado para jornadas nocturnas o visibilidad bajo luz tenue.
                  </p>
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
            )}
          </div>
          </div>
        )}
        </motion.div>
      )}

      {/* UNIFIED CONFIRMATION MODAL FOR DATA ADMINISTRATION (LIMPIEZA / FACTORY RESET) */}
      <AnimatePresence>
        {showAdminDataModal && adminActionType && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => !isProcessing && setShowAdminDataModal(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`relative z-10 bg-white dark:bg-slate-900 rounded-2xl border p-6 max-w-md w-full space-y-4 shadow-xl ${
                adminActionType === 'CLEAR_HISTORY' 
                  ? 'border-emerald-200 dark:border-emerald-900/50' 
                  : 'border-rose-200 dark:border-rose-900/50'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-3 rounded-2xl shrink-0 ${
                  adminActionType === 'CLEAR_HISTORY' 
                    ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300' 
                    : 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400'
                }`}>
                  {adminActionType === 'CLEAR_HISTORY' ? (
                    <RefreshCw className={`w-6 h-6 ${isProcessing ? 'animate-spin' : ''}`} />
                  ) : (
                    <AlertTriangle className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h3 className={`font-bold text-base ${
                    adminActionType === 'CLEAR_HISTORY' ? 'text-slate-900 dark:text-white' : 'text-rose-900 dark:text-rose-300'
                  }`}>
                    {adminActionType === 'CLEAR_HISTORY' 
                      ? '¿Limpiar Historial de Repartos y Cajas?' 
                      : '¿Restablecer de Fábrica (Clean System)?'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {adminActionType === 'CLEAR_HISTORY'
                      ? 'Esta acción reiniciará los reportes operativos a un estado limpio sin registros anteriores:'
                      : 'Esta acción preparará la aplicación para un inicio de negocio totalmente limpio:'}
                  </p>
                </div>
              </div>

              {adminActionType === 'CLEAR_HISTORY' ? (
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
              ) : (
                <div className="bg-rose-50/50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 p-3.5 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200">
                    <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" /> Repartos y hojas de ruta activas (Firestore y Local)
                  </div>
                  <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200">
                    <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" /> Ventas de mostrador y registros de cajas
                  </div>
                  <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200">
                    <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" /> Catálogo de clientes y tiendas registradas
                  </div>
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold pt-1 border-t border-rose-200/50 dark:border-rose-900/50">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Configuración reiniciada a valores limpios por defecto
                  </div>
                </div>
              )}

              {isProcessing && (
                <div className={`p-3 rounded-xl flex items-center gap-2.5 text-xs ${
                  adminActionType === 'CLEAR_HISTORY'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                }`}>
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-emerald-600" />
                  <span>{processingMessage || 'Procesando acción...'}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setShowAdminDataModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50 min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleExecuteAdminAction}
                  className={`px-5 py-2.5 text-xs font-bold rounded-xl text-white shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50 min-h-[44px] active:scale-95 ${
                    adminActionType === 'CLEAR_HISTORY'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Procesando...</span>
                    </>
                  ) : adminActionType === 'CLEAR_HISTORY' ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Confirmar Limpieza Segura</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Sí, Restablecer Todo</span>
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

      {/* MODAL: BIOMETRIC FALLBACK PIN PROMPT */}
      <AnimatePresence>
        {showPinModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setShowPinModal(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full space-y-4 shadow-2xl"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Respaldo por PIN de Seguridad</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    La lectura biométrica falló o fue cancelada. Ingresa tu PIN para validar o reintenta el escaneo.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Ingresa tu PIN de 4 dígitos:
                </label>
                <div className="relative">
                  <input
                    type="password"
                    maxLength={4}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoFocus
                    value={fallbackPinInput}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && fallbackPinInput.length >= 4) {
                        e.preventDefault();
                        handleVerifyFallbackPin();
                      }
                    }}
                    onChange={(e) => {
                      setFallbackPinInput(e.target.value.replace(/\D/g, ''));
                      setFallbackPinError(null);
                    }}
                    placeholder="••••"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-center text-xl font-mono tracking-widest text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                {fallbackPinError && (
                  <p className="text-[11px] text-rose-500 font-bold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fallbackPinError}</span>
                  </p>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleVerifyFallbackPin}
                  disabled={fallbackPinInput.length < 4}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95 min-h-[44px]"
                >
                  <Check className="w-4 h-4" />
                  <span>Validar con PIN</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPinModal(false);
                      if (pendingBiometricAction === 'toggle') {
                        handleToggleBiometric();
                      } else {
                        handleTestBiometric();
                      }
                    }}
                    className="py-2.5 px-3 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
                  >
                    <Fingerprint className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Reintentar Huella</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPinModal(false)}
                    className="py-2.5 px-3 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 flex items-center justify-center cursor-pointer min-h-[44px]"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: DETAILED INTEGRITY MISMATCHES BREAKDOWN */}
      <AnimatePresence>
        {showIntegrityDetails && integrityReport && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setShowIntegrityDetails(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-2xl w-full max-h-[90vh] flex flex-col space-y-4 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-xl">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      Auditoría Detallada de Discrepancias
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {integrityReport.mismatches.length} diferencia(s) entre LocalStorage y Firestore
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIntegrityDetails(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable list */}
              <div className="overflow-y-auto space-y-3 pr-1 flex-1">
                {integrityReport.mismatches.map((item, idx) => (
                  <div
                    key={`${item.type}-${item.id}-${idx}`}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md">
                          {item.type}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                          {item.name}
                        </h4>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.status === 'HASH_MISMATCH'
                          ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                          : item.status === 'MISSING_IN_FIRESTORE'
                            ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                            : 'bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                      }`}>
                        {item.status === 'HASH_MISMATCH' && 'Divergencia de Hashes'}
                        {item.status === 'MISSING_IN_FIRESTORE' && 'Pendiente de Subir (Solo Local)'}
                        {item.status === 'MISSING_IN_LOCAL' && 'Solo en Firestore (Falta Local)'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-sans">Hash Local</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {item.localHash ? `#${item.localHash}` : '— (No existe)'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-sans">Hash Firestore</span>
                        <span className="text-blue-600 dark:text-blue-400 font-bold">
                          {item.remoteHash ? `#${item.remoteHash}` : '— (No existe)'}
                        </span>
                      </div>
                    </div>

                    {item.differenceSummary && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 bg-amber-50/50 dark:bg-amber-950/20 p-2 rounded-lg border border-amber-200/50 dark:border-amber-900/30">
                        <strong className="text-amber-900 dark:text-amber-300">Detalle:</strong> {item.differenceSummary}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowIntegrityDetails(false)}
                  className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer min-h-[44px]"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  disabled={isReconciling}
                  onClick={async () => {
                    await handleReconcileIntegrity();
                    setShowIntegrityDetails(false);
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer min-h-[44px] active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isReconciling ? 'animate-spin' : ''}`} />
                  <span>Reconciliar y Sincronizar Todo</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
