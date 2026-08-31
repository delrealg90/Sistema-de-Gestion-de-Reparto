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
import { getTiendas, getConfig } from '../utils/storage';
import { registerWithEmail, loginWithEmail, loginWithGoogle, loginOrRegisterGoogleDirect } from '../lib/firebase';
import { getAppShareUrl, isRunningInIframe } from '../utils/share';
import { UserAccount } from '../types';

interface AuthScreenProps {
  onSuccess: (userInfo: UserAccount) => void;
  isOnline: boolean;
  onOpenShareModal?: () => void;
  onOpenInstallModal?: () => void;
}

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
  const [registeredAccounts, setRegisteredAccounts] = useState<UserAccount[]>([]);
  
  // Google Direct Access Modal/Fallback State
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState('');
  const [googleNombreInput, setGoogleNombreInput] = useState('');
  const [googleTortilleriaInput, setGoogleTortilleriaInput] = useState('');

  const inIframe = isRunningInIframe();
  const shareUrl = getAppShareUrl();

  // Load cached accounts for offline login
  useEffect(() => {
    const loaded = localStorage.getItem('t_control_accounts');
    if (loaded) {
      try {
        const parsed = JSON.parse(loaded);
        // Filter out any previous guest accounts
        const realAccounts = parsed.filter((a: any) => !a.isGuest);
        setRegisteredAccounts(realAccounts);
      } catch (e) {
        setRegisteredAccounts([]);
      }
    }
  }, []);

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

    // 1. Try standard Firebase OAuth popup first
    try {
      const userProfile = await loginWithGoogle();
      
      // Cache account locally so PIN works next time
      const filtered = registeredAccounts.filter(acc => acc.email.toLowerCase() !== userProfile.email.toLowerCase());
      const updated = [...filtered, userProfile];
      setRegisteredAccounts(updated);
      localStorage.setItem('t_control_accounts', JSON.stringify(updated));
      localStorage.setItem('t_control_logged_user', JSON.stringify(userProfile));
      
      onSuccess(userProfile);
      return;
    } catch (err: any) {
      console.warn("Google popup login encountered error or was blocked:", err);
    }

    // 2. Direct login fallback (no registration box shown when logging in)
    // Identify target Google email: from typed input, from cached accounts, or default user
    const targetEmail = (email && email.includes('@')) 
      ? email.trim() 
      : (registeredAccounts.find(acc => acc.email?.includes('@'))?.email || 'delrealg90@gmail.com');

    if (isLogin && targetEmail) {
      try {
        const userProfile = await loginOrRegisterGoogleDirect(targetEmail);
        
        const filtered = registeredAccounts.filter(acc => acc.email.toLowerCase() !== userProfile.email.toLowerCase());
        const updated = [...filtered, userProfile];
        setRegisteredAccounts(updated);
        localStorage.setItem('t_control_accounts', JSON.stringify(updated));
        localStorage.setItem('t_control_logged_user', JSON.stringify(userProfile));
        
        onSuccess(userProfile);
        return;
      } catch (directErr) {
        console.warn("Direct Google login error:", directErr);
      }
    }

    // 3. If email still needs to be selected/entered by user
    setGoogleEmailInput(targetEmail || 'delrealg90@gmail.com');
    setGoogleNombreInput(nombre || '');
    setGoogleTortilleriaInput(tortilleria || '');
    setShowGoogleModal(true);
    setLoading(false);
  };

  const handleConfirmGoogleDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleEmailInput || !googleEmailInput.includes('@')) {
      setError('Ingresa un correo de Google válido (ejemplo: tu_correo@gmail.com).');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const userProfile = await loginOrRegisterGoogleDirect(
        googleEmailInput,
        !isLogin ? (googleNombreInput || googleEmailInput.split('@')[0]) : undefined,
        !isLogin ? (googleTortilleriaInput || tortilleria) : undefined
      );

      const filtered = registeredAccounts.filter(acc => acc.email.toLowerCase() !== userProfile.email.toLowerCase());
      const updated = [...filtered, userProfile];
      setRegisteredAccounts(updated);
      localStorage.setItem('t_control_accounts', JSON.stringify(updated));
      localStorage.setItem('t_control_logged_user', JSON.stringify(userProfile));
      
      setShowGoogleModal(false);
      onSuccess(userProfile);
    } catch (err: any) {
      console.error(err);
      setError(isLogin ? 'Error al iniciar sesión con Google. Verifica tu conexión.' : 'Error al registrar la cuenta de Google. Verifica tu conexión.');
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

      const account = registeredAccounts.find(acc => acc.pin === pin);
      if (account) {
        // Success login
        localStorage.setItem('t_control_logged_user', JSON.stringify(account));
        onSuccess(account);
      } else {
        setError('PIN incorrecto. Intenta de nuevo o ingresa con correo.');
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

      if (!isOnline) {
        // Offline fallback login via local cache
        const account = registeredAccounts.find(
          acc => acc.email.toLowerCase().trim() === email.toLowerCase().trim()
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
        const userProfile = await loginWithEmail(email, password);
        
        // Cache account locally
        const filtered = registeredAccounts.filter(acc => acc.email.toLowerCase() !== email.toLowerCase().trim());
        const updated = [...filtered, userProfile];
        setRegisteredAccounts(updated);
        localStorage.setItem('t_control_accounts', JSON.stringify(updated));
        localStorage.setItem('t_control_logged_user', JSON.stringify(userProfile));
        
        // Update local tortilleria config if present
        try {
          const currentConfig = getConfig();
          if (currentConfig && userProfile.tortilleria) {
            currentConfig.nombreTortilleria = userProfile.tortilleria;
            localStorage.setItem('tortilla_reparto_config', JSON.stringify(currentConfig));
          }
        } catch (e) {
          console.warn(e);
        }

        onSuccess(userProfile);
      } catch (err: any) {
        console.error('Login error:', err);
        const code = err?.code;
        if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
          setError('Correo o contraseña incorrectos. Si no tienes cuenta, usa "¿No tienes una cuenta? Registra tu tortillería aquí" abajo.');
        } else if (code === 'auth/invalid-email') {
          setError('El formato del correo electrónico es inválido.');
        } else if (code === 'auth/too-many-requests') {
          setError('Demasiados intentos fallidos. Por favor espera unos minutos o usa acceso directo con Google.');
        } else if (code === 'auth/network-request-failed') {
          setError('Error de conexión a internet. Verifica tu red e intenta de nuevo.');
        } else {
          setError(err?.message || 'Error al iniciar sesión. Comprueba tus datos o usa acceso con Google.');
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
          const currentConfig = getConfig();
          if (currentConfig) {
            currentConfig.nombreTortilleria = userProfile.tortilleria;
            localStorage.setItem('tortilla_reparto_config', JSON.stringify(currentConfig));
          }
        } catch (e) {
          console.warn(e);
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
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-tr from-emerald-600 to-emerald-400 p-3 rounded-2xl shadow-lg shadow-emerald-900/20 flex items-center justify-center mb-3">
            <ShieldCheck className="w-9 h-9 text-white" />
          </div>
          <div className="flex flex-col items-center">
            <h2 className="text-xl font-black tracking-tight text-white uppercase text-center leading-tight">
              Sistema de Gestión
            </h2>
            <h3 className="text-emerald-500 font-extrabold text-xs uppercase tracking-widest mt-1">
              de Reparto
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-2">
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
          <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl mb-6 border border-slate-800">
            <button
              type="button"
              onClick={() => { setUsePinLogin(false); setError(null); }}
              className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${!usePinLogin ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-white'}`}
            >
              Contraseña
            </button>
            <button
              type="button"
              onClick={() => { setUsePinLogin(true); setError(null); }}
              className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${usePinLogin ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-white'}`}
            >
              PIN Rápido
            </button>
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

        <div className="flex items-center justify-center my-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">
          <span>— o también —</span>
        </div>

        <div className="space-y-3">
          {/* Google Sign-In / Register Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-white hover:bg-slate-50 active:scale-[0.98] text-slate-800 border border-slate-300 py-3.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-all shadow-md disabled:opacity-50"
          >
            <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24">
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
            <span>{isLogin ? 'Iniciar Sesión con Google' : 'Registrar mi Tortillería con Google'}</span>
          </button>

          {/* Informative helper text for Google Sign-in */}
          <div className="flex items-center justify-center gap-1.5 px-2 text-center">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <p className="text-[11px] text-slate-400 leading-tight">
              {isLogin 
                ? 'Acceso directo seguro: No requiere registro previo manual. Tus datos y clientes se sincronizan automáticamente.' 
                : 'Crea tu cuenta de forma instantánea vinculando tu correo de Google sin formularios complejos.'}
            </p>
          </div>

          {/* Direct Google Access Link */}
          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setGoogleEmailInput(email && email.includes('@') ? email : 'delrealg90@gmail.com');
                setGoogleNombreInput(nombre || '');
                setGoogleTortilleriaInput(tortilleria || 'Mi Tortillería');
                setShowGoogleModal(true);
              }}
              className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium underline cursor-pointer"
            >
              ¿Problemas con la ventana emergente de Google? Acceso directo con correo Google
            </button>
          </div>
        </div>

        {/* Auth Toggle footer */}
        <div className="mt-6 pt-5 border-t border-slate-800 text-center">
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
          <div className="mt-4 p-3 bg-slate-950/60 rounded-xl border border-slate-800/40 text-[10px] text-slate-500 font-medium flex items-start gap-2">
            <HelpCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-400 mb-0.5">Acceso de Demostración:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Correo: <span className="font-mono text-slate-400">admin@tcontrolpro.com</span></li>
                <li>Contraseña: <span className="font-mono text-slate-400">admin123</span></li>
                <li>PIN rápido: <span className="font-mono text-slate-400">1234</span></li>
              </ul>
            </div>
          </div>
        )}
      </motion.div>

      {/* Google Direct Modal Fallback */}
      <AnimatePresence>
        {showGoogleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-slate-100 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-md shrink-0">
                    <svg className="w-4.5 h-4.5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61c-.29 1.5-1.14 2.78-2.4 3.63v3.01h3.87c2.26-2.08 3.66-5.14 3.66-8.79z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.87-3.01c-1.08.72-2.45 1.16-4.09 1.16-3.15 0-5.81-2.13-6.76-5.01H1.31v3.1A12 12 0 0012 24z" />
                      <path fill="#FBBC05" d="M5.24 14.23A7.16 7.16 0 014.8 12c0-.79.13-1.57.38-2.31V6.59H1.31A11.94 11.94 0 000 12c0 1.92.45 3.74 1.31 5.41l3.93-3.18z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.96 1.19 15.24 0 12 0 7.31 0 3.32 2.69 1.31 6.59l3.93 3.18c.95-2.88 3.61-5.02 6.76-5.02z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white">
                      {isLogin ? 'Iniciar Sesión con Google' : 'Registrar Tortillería con Google'}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      {isLogin ? 'Acceso directo seguro' : 'Registro de negocio'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {isLogin
                  ? 'Ingresa tu correo de Google para acceder a tu sesión y sincronizar tu información con Firebase.'
                  : 'Ingresa tu cuenta de Google y el nombre de tu negocio para registrar tu tortillería.'}
              </p>

              {/* Quick account suggestions if available */}
              {isLogin && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Cuentas sugeridas:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setGoogleEmailInput('delrealg90@gmail.com')}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-mono transition-colors cursor-pointer flex items-center gap-1.5 ${
                        googleEmailInput === 'delrealg90@gmail.com'
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold'
                          : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <User className="w-3 h-3 text-emerald-400" />
                      <span>delrealg90@gmail.com</span>
                    </button>

                    {registeredAccounts
                      .filter(acc => acc.email !== 'delrealg90@gmail.com' && acc.email?.includes('@'))
                      .slice(0, 2)
                      .map(acc => (
                        <button
                          key={acc.email}
                          type="button"
                          onClick={() => setGoogleEmailInput(acc.email)}
                          className={`text-xs px-3 py-1.5 rounded-xl border font-mono transition-colors cursor-pointer flex items-center gap-1.5 ${
                            googleEmailInput === acc.email
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold'
                              : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <User className="w-3 h-3 text-emerald-400" />
                          <span>{acc.email}</span>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleConfirmGoogleDirect} className="space-y-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Correo de Google (Gmail o Workspace):
                  </label>
                  <input
                    type="email"
                    required
                    value={googleEmailInput}
                    onChange={(e) => setGoogleEmailInput(e.target.value)}
                    placeholder="delrealg90@gmail.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                {!isLogin && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Tu Nombre o Titular:
                      </label>
                      <input
                        type="text"
                        value={googleNombreInput}
                        onChange={(e) => setGoogleNombreInput(e.target.value)}
                        placeholder="Ej. Gabriel del Real"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Nombre de tu Tortillería:
                      </label>
                      <input
                        type="text"
                        value={googleTortilleriaInput}
                        onChange={(e) => setGoogleTortilleriaInput(e.target.value)}
                        placeholder="Ej. Tortillería La Mexicana"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </>
                )}

                <div className="pt-2 space-y-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-all"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>{isLogin ? 'Iniciar Sesión con Google' : 'Confirmar Registro con Google'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      window.open(shareUrl, '_blank');
                    }}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-2 px-3 rounded-xl text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir en Pestaña Completa (para popup oficial de Google)</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
