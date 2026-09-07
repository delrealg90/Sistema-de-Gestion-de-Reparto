/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mail, 
  Lock, 
  User, 
  Building2, 
  ArrowRight, 
  Wifi, 
  WifiOff, 
  ShieldCheck, 
  AlertCircle,
  Share2,
  Smartphone,
  CheckCircle2,
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
  Send,
  HelpCircle,
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { getConfig, saveConfig } from '../utils/storage';
import { registerWithEmail, loginWithEmail, loginWithGoogle, resetPasswordWithEmail } from '../lib/firebase';
import { isRunningInIframe } from '../utils/share';
import { UserAccount } from '../types';

interface AuthScreenProps {
  onSuccess: (userInfo: UserAccount) => void;
  isOnline: boolean;
  onOpenShareModal?: () => void;
  onOpenInstallModal?: () => void;
}

export default function AuthScreen({ onSuccess, isOnline, onOpenShareModal, onOpenInstallModal }: AuthScreenProps) {
  // Navigation: 'login' | 'register'
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  
  // Login & Registration fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Registration-only fields
  const [nombre, setNombre] = useState('');
  const [tortilleria, setTortilleria] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Field touch states for real-time validation feedback
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmPasswordTouched, setConfirmPasswordTouched] = useState(false);
  
  // Password reset modal state
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  
  // UX states
  const [error, setError] = useState<string | null>(null);
  const [errorHelpType, setErrorHelpType] = useState<'unauthorized-domain' | 'operation-not-allowed' | 'api-key-not-valid' | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  const inIframe = isRunningInIframe();

  const handleCopyText = (text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedDomain(true);
      setTimeout(() => setCopiedDomain(false), 2500);
    }
  };

  // Helper to validate email format
  const isValidEmail = (emailStr: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr.trim());
  };

  // Human-readable error translator for Firebase Auth
  const mapFirebaseAuthError = (err: any, isRegistration: boolean = false): string => {
    const code = err?.code || '';
    const message = err?.message || '';

    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return isRegistration 
          ? 'Error al procesar las credenciales. Intenta de nuevo.' 
          : 'El correo electrónico o la contraseña son incorrectos. Por favor verifica tus datos.';
      case 'auth/invalid-email':
        return 'El formato del correo electrónico no es válido. Ejemplo: usuario@gmail.com';
      case 'auth/email-already-in-use':
        return 'Ya existe una cuenta registrada con este correo electrónico. Pulsa en "Iniciar Sesión" para ingresar con tu contraseña.';
      case 'auth/weak-password':
        return 'La contraseña es demasiado débil. Debe tener al menos 6 caracteres seguros.';
      case 'auth/user-disabled':
        return 'Esta cuenta ha sido inhabilitada por administración. Por favor contacta al soporte técnico.';
      case 'auth/too-many-requests':
        return 'Demasiados intentos fallidos. Por seguridad, la cuenta se ha bloqueado temporalmente. Espera unos minutos o restablece tu contraseña.';
      case 'auth/network-request-failed':
        return 'Error de conexión con los servidores de Firebase. Verifica tu conexión a internet.';
      case 'auth/operation-not-allowed':
        return 'El inicio de sesión con correo y contraseña no está habilitado en la consola de Firebase.';
      case 'auth/unauthorized-domain':
        return 'El dominio actual no está en la lista de dominios autorizados de Firebase Auth.';
      case 'auth/popup-blocked':
        return 'El navegador bloqueó la ventana emergente. Habilita las ventanas emergentes en este sitio.';
      case 'auth/popup-closed-by-user':
        return 'La ventana emergente de autenticación fue cerrada antes de finalizar.';
      default:
        return message || 'Ocurrió un error durante la autenticación. Intenta nuevamente.';
    }
  };

  // Google Sign-In handler (federated Firebase Auth)
  const handleGoogleLogin = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!isOnline) {
      setError('Debes estar conectado a internet para iniciar sesión con Google.');
      return;
    }
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      const userProfile = await loginWithGoogle();

      if (userProfile) {
        // Cache account in local store
        localStorage.setItem('t_control_logged_user', JSON.stringify(userProfile));
        onSuccess(userProfile);
      } else {
        // In redirect flow, the page will navigate away
        console.log('Redirecting for Google Auth...');
      }
    } catch (err: any) {
      console.warn("Google login error:", err);
      const errorCode = err?.code || '';
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

      if (errorCode === 'auth/unauthorized-domain' || err?.message?.includes('unauthorized domain')) {
        setError(`El dominio "${currentHost || 'tortilleria-gestion.web.app'}" no está en los dominios autorizados de Firebase Auth.`);
        setErrorHelpType('unauthorized-domain');
      } else if (errorCode === 'auth/operation-not-allowed' || err?.message?.includes('operation-not-allowed')) {
        setError('El proveedor de inicio de sesión con Google no está habilitado en la consola de Firebase.');
        setErrorHelpType('operation-not-allowed');
      } else if (errorCode === 'auth/popup-blocked') {
        setError('El navegador bloqueó la ventana de Google. Habilita las ventanas emergentes para este sitio.');
        setErrorHelpType(null);
      } else if (errorCode === 'auth/popup-closed-by-user') {
        setError('La ventana de Google se cerró antes de completar la autenticación.');
        setErrorHelpType(null);
      } else if (inIframe) {
        setError('El navegador bloqueó la ventana emergente de Google en este visor. Abre la app en una nueva pestaña o ingresa con tu correo y contraseña.');
        setErrorHelpType(null);
      } else {
        setError(mapFirebaseAuthError(err));
        setErrorHelpType(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Submit handler for Email and Password (Login or Register)
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    setEmailTouched(true);
    setPasswordTouched(true);
    if (activeTab === 'register') {
      setConfirmPasswordTouched(true);
    }

    const cleanEmail = email.trim().toLowerCase();

    // Basic common validations
    if (!cleanEmail) {
      setError('Por favor ingresa tu correo electrónico.');
      return;
    }

    if (!isValidEmail(cleanEmail)) {
      setError('El formato del correo electrónico es inválido. Ejemplo: usuario@gmail.com');
      return;
    }

    if (!password) {
      setError('Por favor ingresa tu contraseña.');
      return;
    }

    if (!isOnline) {
      setError('Se requiere conexión a internet para autenticar con Firebase.');
      return;
    }

    setLoading(true);

    // 1. LOGIN FLOW
    if (activeTab === 'login') {
      try {
        const userProfile = await loginWithEmail(cleanEmail, password);
        
        // Cache account locally
        localStorage.setItem('t_control_logged_user', JSON.stringify(userProfile));
        
        // Update local tortilleria config if present
        try {
          const currentConfig = getConfig(userProfile.tenantId);
          if (currentConfig && userProfile.tortilleria) {
            currentConfig.nombreTortilleria = userProfile.tortilleria;
            saveConfig(currentConfig, userProfile.tenantId);
          }
        } catch (err) {
          console.warn(err);
        }

        onSuccess(userProfile);
      } catch (err: any) {
        console.error('Firebase Login error:', err);
        const errorCode = err?.code || '';
        setError(mapFirebaseAuthError(err, false));
        if (errorCode === 'auth/unauthorized-domain' || err?.message?.includes('unauthorized domain')) {
          setErrorHelpType('unauthorized-domain');
        } else if (errorCode === 'auth/operation-not-allowed' || err?.message?.includes('operation-not-allowed')) {
          setErrorHelpType('operation-not-allowed');
        } else if (errorCode === 'auth/invalid-api-key' || err?.message?.includes('invalid-api-key')) {
          setErrorHelpType('api-key-not-valid');
        } else {
          setErrorHelpType(null);
        }
      } finally {
        setLoading(false);
      }
    } 
    // 2. REGISTRATION FLOW
    else {
      const cleanNombre = nombre.trim();
      const cleanTortilleria = tortilleria.trim();

      if (!cleanNombre) {
        setError('Por favor ingresa tu nombre completo.');
        setLoading(false);
        return;
      }

      if (!cleanTortilleria) {
        setError('Por favor ingresa el nombre de tu tortillería o empresa.');
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.');
        setLoading(false);
        return;
      }

      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden. Por favor revísalas.');
        setLoading(false);
        return;
      }

      try {
        const userProfile = await registerWithEmail(cleanEmail, password, cleanNombre, cleanTortilleria);
        
        // Cache user session
        localStorage.setItem('t_control_logged_user', JSON.stringify(userProfile));
        
        // Update local tortilleria config
        try {
          const currentConfig = getConfig(userProfile.tenantId);
          if (currentConfig) {
            currentConfig.nombreTortilleria = userProfile.tortilleria;
            saveConfig(currentConfig, userProfile.tenantId);
          }
        } catch (err) {
          console.warn(err);
        }

        onSuccess(userProfile);
      } catch (err: any) {
        console.error('Firebase Registration error:', err);
        const errorCode = err?.code || '';
        setError(mapFirebaseAuthError(err, true));
        if (errorCode === 'auth/operation-not-allowed' || err?.message?.includes('operation-not-allowed')) {
          setErrorHelpType('operation-not-allowed');
        } else if (errorCode === 'auth/unauthorized-domain' || err?.message?.includes('unauthorized domain')) {
          setErrorHelpType('unauthorized-domain');
        } else if (errorCode === 'auth/invalid-api-key' || err?.message?.includes('invalid-api-key')) {
          setErrorHelpType('api-key-not-valid');
        } else {
          setErrorHelpType(null);
        }
      } finally {
        setLoading(false);
      }
    }
  };

  // Password reset submit handler
  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetSuccess(null);

    const cleanEmail = resetEmail.trim().toLowerCase();
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      setResetError('Por favor ingresa un correo electrónico válido.');
      return;
    }

    if (!isOnline) {
      setResetError('Debes estar conectado a internet para restablecer tu contraseña.');
      return;
    }

    setResetLoading(true);
    try {
      await resetPasswordWithEmail(cleanEmail);
      setResetSuccess(`Se ha enviado un enlace de recuperación a ${cleanEmail}. Revisa tu bandeja de entrada o spam.`);
    } catch (err: any) {
      console.error('Password reset error:', err);
      setResetError(mapFirebaseAuthError(err));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden font-sans select-none">
      
      {/* Ambient Background Glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      
      {/* Subtle grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff02_1px,transparent_1px),linear-gradient(to_bottom,#ffffff02_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      {/* Main card panel */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="w-full max-w-md bg-slate-900/90 border border-slate-800 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10"
      >
        {/* Brand logo header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-tr from-emerald-600 to-emerald-400 p-2.5 rounded-2xl shadow-lg shadow-emerald-900/30 flex items-center justify-center mb-3">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <div className="flex flex-col items-center">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase text-center leading-tight">
              TControlPRO
            </h1>
            <h2 className="text-emerald-400 font-extrabold text-[11px] sm:text-xs uppercase tracking-widest mt-1">
              Sistema de Gestión y Reparto
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-2">
            {activeTab === 'login' 
              ? 'Ingresa tu correo y contraseña para acceder' 
              : 'Registra tu tortillería y cuenta de administrador'
            }
          </p>
        </div>

        {/* PROMINENT TABS: INICIAR SESIÓN vs CREAR CUENTA */}
        <div className="grid grid-cols-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800 mb-6 gap-1 shadow-inner">
          <button
            type="button"
            id="tab-iniciar-sesion"
            onClick={() => { 
              setActiveTab('login'); 
              setError(null); 
              setErrorHelpType(null);
              setSuccessMessage(null);
            }}
            className={`py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'login'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/50'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>Iniciar Sesión</span>
          </button>

          <button
            type="button"
            id="tab-crear-cuenta"
            onClick={() => { 
              setActiveTab('register'); 
              setError(null); 
              setErrorHelpType(null);
              setSuccessMessage(null);
            }}
            className={`py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'register'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/50'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Crear Cuenta</span>
          </button>
        </div>

        {/* Online status indicator */}
        <div className="mb-4">
          {isOnline ? (
            <div className="flex items-center justify-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 py-1.5 px-3 rounded-xl text-[11px] font-semibold">
              <Wifi className="w-3.5 h-3.5 shrink-0 animate-pulse" />
              <span>Conexión segura a Firebase Auth & Cloud Firestore</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 py-1.5 px-3 rounded-xl text-[11px] font-semibold">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>Sin conexión: Se requiere internet para validar credenciales</span>
            </div>
          )}
        </div>

        {/* Notifications / Errors */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 space-y-3"
            >
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 flex items-start gap-2.5 text-rose-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="font-semibold leading-relaxed">{error}</div>
              </div>

              {/* Guía Interactiva de Solución para Firebase Console */}
              {errorHelpType === 'unauthorized-domain' && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 text-xs text-slate-300 space-y-3">
                  <div className="flex items-center gap-2 text-amber-400 font-bold">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Cómo autorizar el dominio en Firebase Console</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Firebase Auth bloquea solicitudes desde dominios no registrados previamente por motivos de seguridad.
                  </p>

                  <div className="space-y-1.5">
                    <span className="text-[11px] text-slate-400 font-medium">Dominio que debes agregar:</span>
                    <div className="flex items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2">
                      <code className="text-emerald-400 font-mono text-xs select-all">tortilleria-gestion.web.app</code>
                      <button
                        type="button"
                        onClick={() => handleCopyText('tortilleria-gestion.web.app')}
                        className="flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                      >
                        {copiedDomain ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedDomain ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-950/40 rounded-xl p-3 space-y-1.5 text-[11px] text-slate-400 leading-relaxed">
                    <p className="font-semibold text-slate-300">Pasos rápidos:</p>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Haz clic en el enlace inferior para ir a la pestaña <b>Settings</b> de Firebase Auth.</li>
                      <li>Busca la sección <b>Dominios autorizados</b> (Authorized domains).</li>
                      <li>Pulsa <b>Agregar dominio</b> y pega <code className="text-emerald-300">tortilleria-gestion.web.app</code>.</li>
                      <li>Guarda y recarga esta página.</li>
                    </ol>
                  </div>

                  <a
                    href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-950/30 transition-all cursor-pointer"
                  >
                    <span>Abrir Configuración de Firebase Console</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {errorHelpType === 'operation-not-allowed' && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 text-xs text-slate-300 space-y-3">
                  <div className="flex items-center gap-2 text-amber-400 font-bold">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Cómo habilitar el inicio de sesión en Firebase Console</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Los proyectos nuevos de Firebase vienen con todos los métodos de acceso desactivados por defecto hasta que tú los actives.
                  </p>

                  <div className="bg-slate-950/40 rounded-xl p-3 space-y-1.5 text-[11px] text-slate-400 leading-relaxed">
                    <p className="font-semibold text-slate-300">Pasos para activar (1 minuto):</p>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Haz clic en el botón inferior para abrir <b>Métodos de acceso</b> en Firebase.</li>
                      <li>Haz clic sobre <b>Correo electrónico/Contraseña</b> y activa el switch <b>Habilitar</b> (guarda los cambios).</li>
                      <li>(Opcional) Haz clic sobre <b>Google</b>, actívalo y selecciona tu correo de soporte.</li>
                      <li>Regresa aquí y pulsa nuevamente en Iniciar Sesión o Crear Cuenta.</li>
                    </ol>
                  </div>

                  <a
                    href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-950/30 transition-all cursor-pointer"
                  >
                    <span>Abrir Métodos de Acceso en Firebase Console</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {errorHelpType === 'api-key-not-valid' && (
                <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 text-xs text-slate-300 space-y-3">
                  <div className="flex items-center gap-2 text-rose-400 font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>La API Key configurada no es válida</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Esto ocurre si eliminaste proyectos de Firebase y la llave actual quedó huérfana. Necesitas obtener la nueva llave del proyecto activo.
                  </p>

                  <div className="bg-slate-950/40 rounded-xl p-3 space-y-1.5 text-[11px] text-slate-400 leading-relaxed">
                    <p className="font-semibold text-slate-300">Cómo obtener la llave correcta:</p>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Haz clic abajo para abrir <b>Configuración del proyecto</b>.</li>
                      <li>En la pestaña <b>General</b>, busca la sección "Tus apps".</li>
                      <li>Copia el valor de <b>Clave de API web</b>.</li>
                      <li>Pégalo en el archivo <code className="text-emerald-300">firebase-applet-config.json</code> en el código.</li>
                    </ol>
                  </div>

                  <a
                    href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/settings/general`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs shadow-md shadow-rose-950/30 transition-all cursor-pointer"
                  >
                    <span>Ir a Configuración del Proyecto</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </motion.div>
          )}

          {successMessage && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 flex items-start gap-2.5 text-emerald-400 text-xs"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="font-semibold leading-relaxed">{successMessage}</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Authentication Form */}
        <form onSubmit={handleAuth} className="space-y-4">
          
          {/* REGISTRATION FIELDS */}
          {activeTab === 'register' && (
            <div className="space-y-3.5">
              {/* Nombre Completo */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Nombre Completo
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                  <input 
                    type="text" 
                    id="register-nombre"
                    placeholder="Ej. Juan Carlos Pérez" 
                    value={nombre}
                    onChange={e => setNombre(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
                    required
                  />
                </div>
              </div>

              {/* Nombre de Tortillería */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Nombre de tu Tortillería o Empresa
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                  <input 
                    type="text" 
                    id="register-tortilleria"
                    placeholder="Ej. Tortillería La Esperanza" 
                    value={tortilleria}
                    onChange={e => setTortilleria(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* COMMON FIELD: EMAIL */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Correo Electrónico
              </label>
              {emailTouched && email && isValidEmail(email) && (
                <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Válido
                </span>
              )}
            </div>
            <div className="relative">
              <Mail className={`absolute left-3 top-3.5 w-4 h-4 transition-colors ${
                emailTouched && email && !isValidEmail(email) ? 'text-rose-500' : 'text-slate-500'
              }`} />
              <input 
                type="email" 
                id="auth-email"
                autoComplete="email"
                placeholder="tu-correo@ejemplo.com" 
                value={email}
                onChange={e => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                onBlur={() => {
                  setEmail(email.trim());
                  setEmailTouched(true);
                }}
                className={`w-full bg-slate-950 border rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none transition-all font-medium ${
                  emailTouched && email && !isValidEmail(email)
                    ? 'border-rose-500/60 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
                    : 'border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
                }`}
                required
              />
            </div>
            {emailTouched && email && !isValidEmail(email) && (
              <p className="text-[11px] text-rose-400 flex items-center gap-1 mt-1 font-medium">
                <AlertCircle className="w-3 h-3 shrink-0" />
                Ingresa un formato de correo válido (ej. nombre@ejemplo.com)
              </p>
            )}
          </div>

          {/* COMMON FIELD: PASSWORD */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Contraseña
              </label>
              {activeTab === 'login' ? (
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email.trim());
                    setShowResetModal(true);
                    setResetError(null);
                    setResetSuccess(null);
                  }}
                  className="text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer transition-colors"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              ) : (
                <span className="text-[10px] text-slate-500">Mín. 6 caracteres</span>
              )}
            </div>
            <div className="relative">
              <Lock className={`absolute left-3 top-3.5 w-4 h-4 transition-colors ${
                passwordTouched && password && password.length < 6 ? 'text-rose-500' : 'text-slate-500'
              }`} />
              <input 
                type={showPassword ? 'text' : 'password'}
                id="auth-password"
                autoComplete={activeTab === 'login' ? 'current-password' : 'new-password'}
                placeholder="••••••••" 
                value={password}
                onChange={e => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                onBlur={() => setPasswordTouched(true)}
                className={`w-full bg-slate-950 border rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-slate-600 focus:outline-none transition-all font-medium ${
                  passwordTouched && password && password.length < 6 && activeTab === 'register'
                    ? 'border-rose-500/60 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
                    : 'border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
                }`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 cursor-pointer p-0.5"
                title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {passwordTouched && password && password.length < 6 && activeTab === 'register' && (
              <p className="text-[11px] text-rose-400 flex items-center gap-1 mt-1 font-medium">
                <AlertCircle className="w-3 h-3 shrink-0" />
                La contraseña debe contener al menos 6 caracteres
              </p>
            )}
          </div>

          {/* REGISTRATION FIELD: CONFIRM PASSWORD */}
          {activeTab === 'register' && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Confirmar Contraseña
              </label>
              <div className="relative">
                <Lock className={`absolute left-3 top-3.5 w-4 h-4 transition-colors ${
                  confirmPasswordTouched && confirmPassword && confirmPassword !== password ? 'text-rose-500' : 'text-slate-500'
                }`} />
                <input 
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="register-confirm-password"
                  autoComplete="new-password"
                  placeholder="••••••••" 
                  value={confirmPassword}
                  onChange={e => {
                    setConfirmPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  onBlur={() => setConfirmPasswordTouched(true)}
                  className={`w-full bg-slate-950 border rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-slate-600 focus:outline-none transition-all font-medium ${
                    confirmPasswordTouched && confirmPassword && confirmPassword !== password
                      ? 'border-rose-500/60 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
                      : 'border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 cursor-pointer p-0.5"
                  title={showConfirmPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPasswordTouched && confirmPassword && confirmPassword !== password && (
                <p className="text-[11px] text-rose-400 flex items-center gap-1 mt-1 font-medium">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  Las contraseñas no coinciden
                </p>
              )}
            </div>
          )}

          {/* Submit Action Button */}
          <button
            type="submit"
            disabled={loading}
            id={activeTab === 'register' ? 'btn-crear-cuenta' : 'btn-iniciar-sesion'}
            className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white py-3.5 px-4 rounded-xl text-sm font-extrabold tracking-wide flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/40 hover:shadow-emerald-600/10 transition-all disabled:opacity-50 mt-4"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>
                  {activeTab === 'register' 
                    ? 'Crear Cuenta y Registrar Tortillería' 
                    : 'Iniciar Sesión con Correo'
                  }
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative flex py-4 items-center">
          <div className="grow border-t border-slate-800"></div>
          <span className="shrink mx-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">o</span>
          <div className="grow border-t border-slate-800"></div>
        </div>

        {/* Google Authentication */}
        <div className="w-full flex flex-col items-center justify-center gap-2">
          <button
            id="google-login-button"
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 active:scale-[0.98] text-slate-800 border border-slate-300 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all shadow-xs hover:shadow-sm disabled:opacity-50 select-none"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61c-.29 1.5-1.14 2.78-2.4 3.63v3.01h3.87c2.26-2.08 3.66-5.14 3.66-8.79z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.87-3.01c-1.08.72-2.45 1.16-4.09 1.16-3.15 0-5.81-2.13-6.76-5.01H1.31v3.1A12 12 0 0012 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.24 14.23A7.16 7.16 0 014.8 12c0-.79.13-1.57.38-2.31V6.59H1.31A11.94 11.94 0 000 12c0 1.92.45 3.74 1.31 5.41l3.93-3.18z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.96 1.19 15.24 0 12 0 7.31 0 3.32 2.69 1.31 6.59l3.93 3.18c.95-2.88 3.61-5.02 6.76-5.02z"
              />
            </svg>
            <span>Continuar con Google</span>
          </button>
        </div>

        {/* Footer switch prompt */}
        <div className="mt-5 pt-4 border-t border-slate-800 text-center">
          {activeTab === 'login' ? (
            <button
              type="button"
              onClick={() => {
                setActiveTab('register');
                setError(null);
                setSuccessMessage(null);
              }}
              className="text-xs text-slate-400 hover:text-emerald-400 transition-colors font-medium cursor-pointer"
            >
              ¿No tienes una cuenta aún? <strong className="text-emerald-400 font-bold underline ml-1">Regístrate y crea tu tortillería aquí</strong>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                setError(null);
                setSuccessMessage(null);
              }}
              className="text-xs text-slate-400 hover:text-emerald-400 transition-colors font-medium cursor-pointer"
            >
              ¿Ya tienes una cuenta registrada? <strong className="text-emerald-400 font-bold underline ml-1">Inicia sesión con tu correo aquí</strong>
            </button>
          )}
        </div>

        {/* Sharing / Installation bar for field staff */}
        {(onOpenShareModal || onOpenInstallModal) && (
          <div className="mt-5 pt-4 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span>Acceso móvil para repartidores:</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              {onOpenShareModal && (
                <button
                  type="button"
                  onClick={onOpenShareModal}
                  className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/20 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Código QR</span>
                </button>
              )}

              {onOpenInstallModal && (
                <button
                  type="button"
                  onClick={onOpenInstallModal}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Instalar App</span>
                </button>
              )}
            </div>
          </div>
        )}
      </motion.div>

      {/* Password Reset Modal */}
      <AnimatePresence>
        {showResetModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Recuperar Contraseña</h3>
                  <p className="text-xs text-slate-400">Te enviaremos un correo para restablecerla</p>
                </div>
              </div>

              {resetError && (
                <div className="mb-4 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-rose-400 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{resetError}</span>
                </div>
              )}

              {resetSuccess && (
                <div className="mb-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-emerald-400 text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{resetSuccess}</span>
                </div>
              )}

              {!resetSuccess ? (
                <form onSubmit={handlePasswordReset} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      Correo Registrado
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                      <input 
                        type="email" 
                        placeholder="tu-correo@ejemplo.com"
                        value={resetEmail}
                        onChange={e => setResetEmail(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-medium"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowResetModal(false)}
                      className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={resetLoading}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {resetLoading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Enviar Enlace</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
