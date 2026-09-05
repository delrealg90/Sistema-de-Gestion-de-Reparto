/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mail, 
  Lock, 
  User, 
  Building2, 
  ArrowRight, 
  KeyRound, 
  Wifi, 
  WifiOff, 
  ShieldCheck, 
  AlertCircle,
  HelpCircle,
  Share2,
  ExternalLink,
  Smartphone,
  Sparkles,
  CheckCircle2,
  X
} from 'lucide-react';
import { getTiendas, getConfig, saveConfig } from '../utils/storage';
import { registerWithEmail, loginWithEmail, loginWithGoogle } from '../lib/firebase';
import { getAppShareUrl, isRunningInIframe } from '../utils/share';
import { UserAccount } from '../types';

interface AuthScreenProps {
  onSuccess: (userInfo: UserAccount) => void;
  isOnline: boolean;
  onOpenShareModal?: () => void;
  onOpenInstallModal?: () => void;
}

const DEFAULT_DEMO_ACCOUNT: UserAccount = {
  uid: 'admin_demo_default',
  tenantId: 'tenant_demo_pro',
  email: 'admin@tcontrolpro.com',
  nombre: 'Administrador Demo',
  role: 'administrador',
  status: 'activo',
  tortilleria: 'Tortillería La Central',
  pin: '1234',
  authProvider: 'password',
  lastLoginAt: new Date().toISOString(),
  createdAt: new Date().toISOString()
};

export default function AuthScreen({ onSuccess, isOnline, onOpenShareModal, onOpenInstallModal }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  
  // Fields state
  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');
  const [tortilleria, setTortilleria] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [usePinLogin, setUsePinLogin] = useState(false);
  
  // UX states
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [registeredAccounts, setRegisteredAccounts] = useState<UserAccount[]>([DEFAULT_DEMO_ACCOUNT]);
  
  const inIframe = isRunningInIframe();
  const shareUrl = getAppShareUrl();

  // Load cached accounts for offline login (always preserving demo account)
  useEffect(() => {
    const loaded = localStorage.getItem('t_control_accounts');
    let accounts: UserAccount[] = [DEFAULT_DEMO_ACCOUNT];
    if (loaded) {
      try {
        const parsed = JSON.parse(loaded);
        const realAccounts = parsed.filter((a: any) => !a.isGuest);
        if (realAccounts.length > 0) {
          const hasDemo = realAccounts.some((a: any) => a.pin === '1234' || a.email === 'admin@tcontrolpro.com');
          accounts = hasDemo ? realAccounts : [...realAccounts, DEFAULT_DEMO_ACCOUNT];
        }
      } catch (e) {
        accounts = [DEFAULT_DEMO_ACCOUNT];
      }
    }
    setRegisteredAccounts(accounts);
  }, []);

  // Quick 1-click Demo Access handler
  const handleQuickDemoLogin = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setError(null);
    setLoading(true);

    const filtered = registeredAccounts.filter(acc => acc.email.toLowerCase() !== DEFAULT_DEMO_ACCOUNT.email.toLowerCase());
    const updated = [...filtered, DEFAULT_DEMO_ACCOUNT];
    setRegisteredAccounts(updated);
    localStorage.setItem('t_control_accounts', JSON.stringify(updated));
    localStorage.setItem('t_control_logged_user', JSON.stringify(DEFAULT_DEMO_ACCOUNT));

    try {
      const currentConfig = getConfig(DEFAULT_DEMO_ACCOUNT.tenantId);
      if (currentConfig) {
        currentConfig.nombreTortilleria = DEFAULT_DEMO_ACCOUNT.tortilleria;
        saveConfig(currentConfig, DEFAULT_DEMO_ACCOUNT.tenantId);
      }
    } catch (err) {
      console.warn(err);
    }

    setTimeout(() => {
      setLoading(false);
      onSuccess(DEFAULT_DEMO_ACCOUNT);
    }, 150);
  };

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
    setLoading(true);

    try {
      const userProfile = await loginWithGoogle();

      // Cache account locally
      const filtered = registeredAccounts.filter(acc => acc.email.toLowerCase() !== userProfile.email.toLowerCase());
      const updated = [...filtered, userProfile];
      setRegisteredAccounts(updated);
      localStorage.setItem('t_control_accounts', JSON.stringify(updated));
      localStorage.setItem('t_control_logged_user', JSON.stringify(userProfile));
      
      onSuccess(userProfile);
    } catch (err: any) {
      console.warn("Google login error:", err);
      const errorCode = err?.code || '';
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

      if (errorCode === 'auth/unauthorized-domain') {
        setError(`El dominio "${currentHost}" no está en la lista de dominios autorizados de Firebase Auth. Agrégalo en la consola de Firebase (Authentication > Ajustes > Dominios autorizados) o usa tu correo.`);
      } else if (errorCode === 'auth/popup-blocked') {
        setError('El navegador bloqueó la ventana emergente de Google. Habilita las ventanas emergentes (popups) para este sitio o usa tu correo.');
      } else if (errorCode === 'auth/popup-closed-by-user') {
        setError('La ventana de inicio de sesión de Google fue cerrada antes de completarse.');
      } else if (errorCode === 'auth/operation-not-allowed') {
        setError('El proveedor de Google no está activado en la consola de Firebase de este proyecto (Authentication > Sign-in method).');
      } else if (inIframe) {
        setError('El navegador bloqueó la ventana emergente de Google en esta vista previa integrada. Abre la app en una pestaña nueva o ingresa con tu correo.');
      } else {
        setError(err?.message ? `Error con Google: ${err.message}` : 'No se pudo iniciar sesión con Google. Intenta de nuevo o usa tu correo y contraseña.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // 1. PIN Login path
    if (isLogin && usePinLogin) {
      if (!pin || pin.length !== 4) {
        setError('El PIN de acceso debe tener exactamente 4 dígitos.');
        setLoading(false);
        return;
      }

      let account = registeredAccounts.find(acc => acc.pin === pin);
      // Fallback: 1234 always unlocks demo admin
      if (!account && pin === '1234') {
        account = DEFAULT_DEMO_ACCOUNT;
      }

      if (account) {
        localStorage.setItem('t_control_logged_user', JSON.stringify(account));
        onSuccess(account);
      } else {
        setError('PIN incorrecto. Usa el PIN demo 1234 o ingresa con correo.');
        setLoading(false);
      }
      return;
    }

    // 2. Standard Login path
    if (isLogin) {
      if (!email || !password) {
        setError('Por favor completa todos los campos.');
        setLoading(false);
        return;
      }

      const cleanEmail = email.toLowerCase().trim();

      // Intercept demo credentials directly for immediate entrance
      if (cleanEmail === 'admin@tcontrolpro.com' && password === 'admin123') {
        handleQuickDemoLogin();
        return;
      }

      if (!isOnline) {
        // Offline fallback login via local cache
        const account = registeredAccounts.find(
          acc => acc.email.toLowerCase().trim() === cleanEmail
        );
        if (account) {
          localStorage.setItem('t_control_logged_user', JSON.stringify(account));
          onSuccess(account);
        } else {
          setError('No hay ninguna sesión de este usuario guardada localmente. Conéctate a internet para iniciar sesión.');
          setLoading(false);
        }
        return;
      }

      try {
        const userProfile = await loginWithEmail(cleanEmail, password);
        
        // Cache account locally
        const filtered = registeredAccounts.filter(acc => acc.email.toLowerCase() !== cleanEmail);
        const updated = [...filtered, userProfile];
        setRegisteredAccounts(updated);
        localStorage.setItem('t_control_accounts', JSON.stringify(updated));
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
        console.error('Login error:', err);
        const code = err?.code;
        if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
          setError('Correo o contraseña incorrectos. Si no tienes cuenta, usa "¿No tienes una cuenta? Registra tu tortillería aquí" abajo o entra con el botón Demo.');
        } else if (code === 'auth/invalid-email') {
          setError('El formato del correo electrónico es inválido.');
        } else if (code === 'auth/too-many-requests') {
          setError('Demasiados intentos fallidos. Por favor espera unos minutos o usa el botón Demo.');
        } else if (code === 'auth/network-request-failed') {
          setError('Error de conexión a internet. Verifica tu red e intenta de nuevo.');
        } else {
          setError(err?.message || 'Error al iniciar sesión. Comprueba tus datos o usa acceso Demo.');
        }
      } finally {
        setLoading(false);
      }
    } 
    // 3. Register path
    else {
      if (!email || !nombre || !tortilleria || !password) {
        setError('Por favor completa todos los campos para el registro.');
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.');
        setLoading(false);
        return;
      }

      if (!isOnline) {
        setError('Debes estar conectado a internet para registrar una cuenta.');
        setLoading(false);
        return;
      }

      try {
        const userProfile = await registerWithEmail(email, password, nombre, tortilleria);
        
        // Cache account locally
        const filtered = registeredAccounts.filter(acc => acc.email.toLowerCase() !== email.toLowerCase().trim());
        const updated = [...filtered, userProfile];
        setRegisteredAccounts(updated);
        localStorage.setItem('t_control_accounts', JSON.stringify(updated));
        localStorage.setItem('t_control_logged_user', JSON.stringify(userProfile));
        
        // update config
        try {
          const currentConfig = getConfig(userProfile.tenantId);
          if (currentConfig) {
            currentConfig.nombreTortilleria = userProfile.tortilleria;
            saveConfig(currentConfig, userProfile.tenantId);
          }
        } catch (err) {
          console.warn(err);
        }

        alert(`¡Registro exitoso!\n\nTu PIN de acceso rápido asignado es: ${userProfile.pin}\n\nÚsalo para iniciar sesión más rápido desde tu celular.`);
        onSuccess(userProfile);
      } catch (err: any) {
        console.error(err);
        if (err.code === 'auth/email-already-in-use') {
          setError('Este correo ya está registrado en el sistema.');
        } else {
          setError(err.message || 'Error durante el registro. Intenta de nuevo.');
        }
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans select-none">
      
      {/* Dynamic Ambient Background Glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      
      {/* Floating subtle grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff02_1px,transparent_1px),linear-gradient(to_bottom,#ffffff02_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      {/* Main card panel */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md bg-slate-900/60 border border-slate-800 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10"
      >
        {/* Brand logo header */}
        <div className="flex flex-col items-center text-center mb-6 sm:mb-8">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-tr from-emerald-600 to-emerald-400 p-2.5 sm:p-3 rounded-2xl shadow-lg shadow-emerald-900/20 flex items-center justify-center mb-3">
            <ShieldCheck className="w-8 h-8 sm:w-9 sm:h-9 text-white" />
          </div>
          <div className="flex flex-col items-center">
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white uppercase text-center leading-tight">
              Sistema de Gestión
            </h2>
            <h3 className="text-emerald-500 font-extrabold text-[10px] sm:text-xs uppercase tracking-widest mt-1">
              de Reparto
            </h3>
          </div>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-2">
            {isLogin ? 'Acceso Seguro Corporativo' : 'Crea tu Cuenta Empresarial'}
          </p>
        </div>

        {/* Offline Status indicator inside auth card */}
        <div className="mb-5">
          {isOnline ? (
            <div className="flex items-center justify-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 py-2 px-3 rounded-xl text-xs font-semibold">
              <Wifi className="w-4 h-4 shrink-0 animate-pulse" />
              <span>Conexión Online Activa: Sincronización en la Nube</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 py-2 px-3 rounded-xl text-xs font-semibold">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>Modo Offline: Iniciando sesión desde Memoria Local</span>
            </div>
          )}
        </div>

        {/* Error notification block */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-5 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 flex items-start gap-2.5 text-rose-400 text-xs"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="font-semibold">{error}</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Login Tabs (Only if Logging In) */}
        {isLogin && (
          <div className="space-y-3 mb-6">
            {/* PROMINENT 1-CLICK DEMO ACCESS BUTTON */}
            <button
              type="button"
              onClick={handleQuickDemoLogin}
              disabled={loading}
              className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.98] text-white py-3 px-4 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/60 hover:shadow-emerald-600/20 transition-all border border-emerald-400/30 group"
            >
              <Sparkles className="w-4 h-4 text-emerald-200 animate-pulse group-hover:rotate-12 transition-transform" />
              <span>Entrar con Cuenta Demo (1 Clic)</span>
              <ArrowRight className="w-4 h-4 text-emerald-200 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => { setUsePinLogin(false); setError(null); }}
                className={`py-2 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer ${!usePinLogin ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-white'}`}
              >
                Contraseña
              </button>
              <button
                type="button"
                onClick={() => { setUsePinLogin(true); setError(null); }}
                className={`py-2 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer ${usePinLogin ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-white'}`}
              >
                PIN Rápido (1234)
              </button>
            </div>
          </div>
        )}

        {/* Form elements */}
        <form onSubmit={handleAuth} className="space-y-4">
          
          <AnimatePresence mode="popLayout">
            {/* REGISTER EXTRA FIELDS */}
            {!isLogin && (
              <motion.div
                key="register-fields"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-4 overflow-hidden"
              >
                {/* Full name */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">Nombre Completo</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Ej. Juan Carlos" 
                      value={nombre}
                      onChange={e => setNombre(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
                      required
                    />
                  </div>
                </div>

                {/* Tortilleria Business Name */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">Nombre de Tortillería</label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Ej. Tortillería La Mexicana" 
                      value={tortilleria}
                      onChange={e => setTortilleria(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
                      required
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* standard Email login */}
          {(!isLogin || !usePinLogin) && (
            <div className="space-y-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">Correo Electrónico</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                  <input 
                    type="email" 
                    placeholder="ejemplo@tcontrolpro.com" 
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">Contraseña</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                  <input 
                    type="password" 
                    placeholder="••••••••" 
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* PIN-based Login mode */}
          {isLogin && usePinLogin && (
            <div className="space-y-3 py-2">
              <label className="block text-center text-xs font-bold tracking-wider text-slate-400 uppercase">Ingresa tu PIN de Acceso Rápido (4 dígitos)</label>
              
              <div className="flex justify-center">
                <div className="relative w-48">
                  <KeyRound className="absolute left-3 top-3.5 w-4 h-4 text-emerald-500" />
                  <input 
                    type="text" 
                    pattern="[0-9]*" 
                    maxLength={4} 
                    placeholder="0000" 
                    value={pin}
                    onChange={e => {
                      const val = e.target.value.replace(/[^0-9]/g, '');
                      setPin(val);
                    }}
                    className="w-full text-center bg-slate-950 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-lg font-black tracking-[1em] text-emerald-400 placeholder-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                    required
                  />
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-500 font-medium">
                PIN de demostración pre-configurado: <strong className="text-slate-400">1234</strong>
              </div>
            </div>
          )}

          {/* Action button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white py-3.5 px-4 rounded-xl text-sm font-extrabold tracking-wide flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/40 hover:shadow-emerald-600/10 transition-all disabled:opacity-50 mt-6"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>{isLogin ? 'Iniciar Sesión Corporativa' : 'Confirmar Registro e Iniciar'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Subtle Divider */}
        <div className="relative flex py-4 items-center">
          <div className="grow border-t border-slate-800"></div>
          <span className="shrink mx-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">o</span>
          <div className="grow border-t border-slate-800"></div>
        </div>

        {/* Google Authentication Container */}
        <div className="w-full flex flex-col items-center justify-center gap-2 mb-2">
          {/* Google Sign-In / Register Button */}
          <button
            id="google-login-button"
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 active:scale-[0.98] text-slate-700 hover:text-slate-900 border border-slate-300/90 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer transition-all shadow-xs hover:shadow-sm disabled:opacity-50 select-none"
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

          {/* Informative helper text for Google Sign-in */}
          <div className="flex items-center justify-center gap-1.5 px-2 text-center mt-0.5">
            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
            <p className="text-[10px] text-slate-500 leading-tight">
              Acceso rápido con sincronización automática
            </p>
          </div>
        </div>

        {/* Auth Toggle footer */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 text-center">
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError(null);
            }}
            className="text-xs text-slate-400 hover:text-emerald-400 transition-colors font-semibold cursor-pointer"
          >
            {isLogin 
              ? '¿No tienes una cuenta? Registra tu tortillería aquí' 
              : '¿Ya estás registrado? Inicia sesión'
            }
          </button>
        </div>

        {/* Sharing / Installation bar for staff and drivers */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
              <span>Para Celulares de Repartidores:</span>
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
                <span>Ver URL y Código QR</span>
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

        {/* Demo instructions */}
        {isLogin && (
          <div 
            onClick={() => {
              setEmail('admin@tcontrolpro.com');
              setPassword('admin123');
              setPin('1234');
              setError(null);
            }}
            className="mt-4 p-3.5 bg-slate-950/80 hover:bg-slate-900/90 rounded-2xl border border-emerald-500/30 hover:border-emerald-500/60 text-[11px] text-slate-400 font-medium flex items-start justify-between gap-3 cursor-pointer transition-all shadow-md group"
            title="Haz clic aquí para autocompletar estas credenciales demo"
          >
            <div className="flex items-start gap-2.5">
              <HelpCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
              <div>
                <p className="font-bold text-white mb-1 flex items-center gap-2">
                  <span>Credenciales Demo (Administrador)</span>
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-semibold">Toca para autocompletar</span>
                </p>
                <ul className="space-y-0.5 text-slate-300 font-mono text-[10px]">
                  <li>Correo: <span className="text-emerald-400 font-bold">admin@tcontrolpro.com</span></li>
                  <li>Contraseña: <span className="text-emerald-400 font-bold">admin123</span></li>
                  <li>PIN rápido: <span className="text-emerald-400 font-bold">1234</span></li>
                </ul>
              </div>
            </div>
            <button
              type="button"
              onClick={handleQuickDemoLogin}
              className="shrink-0 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold px-2.5 py-1.5 rounded-xl mt-1 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
            >
              <span>Entrar</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
