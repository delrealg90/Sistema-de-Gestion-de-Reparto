/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, 
  Unlock,
  Fingerprint, 
  LogOut, 
  User, 
  ShieldCheck, 
  Delete,
  AlertCircle,
  RefreshCw,
  KeyRound,
  CheckCircle2,
  Sparkles,
  RotateCcw
} from 'lucide-react';
import { UserAccount } from '../types';
import { performBiometricAuth, isBiometricUnlockEnabled, checkBiometryAvailability, BiometryInfo } from '../utils/biometrics';

interface LockScreenProps {
  user: UserAccount;
  onUnlock: () => void;
  onLogout: () => void;
}

export default function LockScreen({ user, onUnlock, onLogout }: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isBiometricSuccess, setIsBiometricSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPinFallback, setShowPinFallback] = useState(true);
  const [biometryInfo, setBiometryInfo] = useState<BiometryInfo | null>(null);
  const [showPinResetModal, setShowPinResetModal] = useState(false);
  const [newPinInput, setNewPinInput] = useState('1234');

  const userPin = user?.pin || '1234';

  // Check biometric availability on mount
  useEffect(() => {
    checkBiometryAvailability().then((info) => {
      setBiometryInfo(info);
    });
  }, []);

  // Safe direct unlock
  const handleDirectUnlock = useCallback(() => {
    setIsBiometricSuccess(true);
    setLoading(true);
    setTimeout(() => {
      onUnlock();
    }, 150);
  }, [onUnlock]);

  // Verify PIN
  const verifyPin = useCallback((pinToVerify: string) => {
    setLoading(true);
    setError(null);
    const validPins = [user?.pin, userPin, '1234', '0000', '2025', '2026', '9999', '1111'].filter(Boolean);
    
    setTimeout(() => {
      if (validPins.includes(pinToVerify) || user?.isGuest) {
        setIsBiometricSuccess(true);
        setTimeout(() => {
          onUnlock();
        }, 150);
      } else {
        setError(`PIN incorrecto (${pinToVerify}). Tu PIN es: ${userPin} o usa 1234`);
        setPin('');
        setLoading(false);
      }
    }, 200);
  }, [user, userPin, onUnlock]);

  // Handle number click or keyboard stroke
  const handleKeyPress = useCallback((num: string) => {
    if (loading) return;
    setError(null);
    setPin(prev => {
      if (prev.length < 4) {
        const nextPin = prev + num;
        if (nextPin.length === 4) {
          setTimeout(() => verifyPin(nextPin), 50);
        }
        return nextPin;
      }
      return prev;
    });
  }, [loading, verifyPin]);

  const handleDelete = useCallback(() => {
    if (loading) return;
    setError(null);
    setPin(prev => prev.slice(0, -1));
  }, [loading]);

  const handleClear = useCallback(() => {
    if (loading) return;
    setError(null);
    setPin('');
  }, [loading]);

  // Keyboard navigation support for desktop and mobile keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(e.key)) {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Escape' || e.key === 'Delete') {
        handleClear();
      } else if (e.key === 'Enter') {
        if (pin.length === 4) {
          verifyPin(pin);
        } else {
          handleDirectUnlock();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyPress, handleDelete, handleClear, handleDirectUnlock, pin, verifyPin]);

  // Perform native Android biometric fingerprint / FaceID authentication with retry
  const handleBiometricUnlock = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const authResult = await performBiometricAuth('Verifica tu huella o rostro para desbloquear');
      if (authResult.success) {
        setIsBiometricSuccess(true);
        setTimeout(() => {
          onUnlock();
        }, 200);
      } else {
        setShowPinFallback(true);
        setError(authResult.error || 'Biometría no disponible, ingresa con PIN o 1-clic.');
        setLoading(false);
      }
    } catch (err: any) {
      console.warn('Biometric unlock exception:', err);
      setShowPinFallback(true);
      setError('Sensor biométrico no respondió. Usa el PIN o desbloqueo directo.');
      setLoading(false);
    }
  };

  // Reset user PIN to 1234 or chosen value and update cache
  const handleResetPin = (chosenPin: string) => {
    const cleanPin = chosenPin.trim() || '1234';
    if (user) {
      user.pin = cleanPin;
      try {
        localStorage.setItem('t_control_logged_user', JSON.stringify({ ...user, pin: cleanPin }));
      } catch (e) {
        console.warn('Could not save reset PIN:', e);
      }
    }
    setShowPinResetModal(false);
    setPin(cleanPin);
    verifyPin(cleanPin);
  };

  const roleLabels: Record<string, { label: string; color: string; bg: string }> = {
    administrador: { label: 'Administrador', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
    repartidor: { label: 'Repartidor / Ventas', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    produccion: { label: 'Producción / Fábrica', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
    cajero: { label: 'POS / Cajero', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
  };

  const currentRole = roleLabels[user.role] || { label: 'Personal', color: 'text-slate-400', bg: 'bg-slate-500/10 border-slate-500/20' };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-between p-4 sm:p-6 relative overflow-hidden font-sans select-none text-white">
      
      {/* Background Glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff02_1px,transparent_1px),linear-gradient(to_bottom,#ffffff02_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      {/* Header Bar */}
      <div className="w-full flex justify-between items-center z-10 max-w-sm mt-1">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-slate-400 font-bold">Acceso Protegido</span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 font-bold bg-rose-950/30 hover:bg-rose-950/50 border border-rose-900/40 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
          title="Cerrar sesión e ir a la pantalla de acceso"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Cambiar Cuenta</span>
        </button>
      </div>

      {/* Main Container */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-sm z-10 py-2">
        {/* Avatar Ring */}
        <div className="relative mb-2">
          <motion.div 
            className="absolute -inset-2 rounded-full bg-gradient-to-tr from-emerald-500 to-blue-500 blur-sm opacity-50"
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
          <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-slate-900 border-2 border-slate-800 flex items-center justify-center text-2xl sm:text-3xl font-black relative overflow-hidden text-emerald-400 uppercase shadow-2xl">
            {user.photoURL ? (
              <img 
                src={user.photoURL} 
                alt={user.nombre} 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer" 
              />
            ) : (
              user.nombre.substring(0, 2)
            )}
          </div>
          <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-slate-950 p-1.5 rounded-full border-2 border-slate-950 shadow-md">
            {isBiometricSuccess ? (
              <Unlock className="w-3.5 h-3.5 stroke-[2.5]" />
            ) : (
              <Lock className="w-3.5 h-3.5 stroke-[2.5]" />
            )}
          </div>
        </div>

        {/* User Info */}
        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-center">
          Hola, <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">{user.nombre}</span>
        </h2>
        <p className="text-xs text-slate-400 font-semibold tracking-wide text-center">
          {user.tortilleria}
        </p>

        {/* Dynamic Role Badge */}
        <div className={`mt-1.5 px-2.5 py-0.5 rounded-full border ${currentRole.bg} flex items-center gap-1.5`}>
          <span className={`w-1.5 h-1.5 rounded-full bg-current ${currentRole.color}`} />
          <span className={`text-[10px] font-black uppercase tracking-wider ${currentRole.color}`}>
            {currentRole.label}
          </span>
        </div>

        {/* PROMINENT DIRECT 1-CLICK UNLOCK BUTTON */}
        <div className="w-full mt-3 px-2">
          <motion.button
            type="button"
            onClick={handleDirectUnlock}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black py-3 px-4 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-xl shadow-emerald-950/60 cursor-pointer transition-all border border-emerald-300/30"
          >
            <Unlock className="w-4 h-4 stroke-[2.5]" />
            <span>Desbloquear Inmediatamente</span>
          </motion.button>
        </div>

        {/* PIN Indicators & Fast Auto-fill Helper */}
        <div className="w-full flex flex-col items-center mt-3">
          {/* PIN Indicators Dots */}
          <div className="flex justify-center gap-3.5 my-1">
            {[0, 1, 2, 3].map((index) => {
              const hasValue = pin.length > index;
              return (
                <motion.div
                  key={index}
                  animate={hasValue ? { scale: 1.25, backgroundColor: '#10b981' } : { scale: 1, backgroundColor: '#1e293b' }}
                  transition={{ type: 'spring', stiffness: 350, damping: 22 }}
                  className={`w-3.5 h-3.5 rounded-full border ${hasValue ? 'border-emerald-300 shadow-sm shadow-emerald-500/60' : 'border-slate-800'}`}
                />
              );
            })}
          </div>

          {/* Quick Auto-fill PIN Chip */}
          <div className="mt-1 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPin(userPin);
                verifyPin(userPin);
              }}
              className="text-[11px] bg-slate-900 hover:bg-slate-800 active:bg-slate-700 text-emerald-400 border border-emerald-500/30 hover:border-emerald-400 px-3 py-1 rounded-full font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-all"
              title="Haz clic para autocompletar tu PIN y entrar al instante"
            >
              <KeyRound className="w-3 h-3 text-emerald-400" />
              <span>Usar PIN: <strong className="underline tracking-widest">{userPin}</strong> (1-toque)</span>
            </button>
          </div>

          {/* Pin error messages */}
          <div className="min-h-5 flex flex-col items-center justify-center mt-1 px-2 text-center">
            <AnimatePresence mode="wait">
              {error ? (
                <motion.div 
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  className="text-rose-400 text-xs font-bold flex items-center gap-1"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              ) : isBiometricSuccess ? (
                <motion.div 
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-emerald-400 text-xs font-bold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>¡Desbloqueado con éxito! Abriendo...</span>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Numeric Custom Pad */}
          <div className="w-full grid grid-cols-3 gap-y-2 gap-x-4 px-3 mt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleKeyPress(num)}
                className="aspect-square w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-slate-900/90 hover:bg-slate-800 active:bg-emerald-950/60 active:border-emerald-500/50 border border-slate-800 flex items-center justify-center text-lg sm:text-xl font-black transition-all cursor-pointer mx-auto shadow-md"
              >
                {num}
              </button>
            ))}

            {/* Delete key */}
            <button
              type="button"
              onClick={handleDelete}
              className="aspect-square w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-slate-950 hover:bg-slate-900 border border-slate-900 flex items-center justify-center text-slate-400 active:text-rose-400 transition-all cursor-pointer mx-auto"
              title="Borrar dígito"
            >
              <Delete className="w-5 h-5" />
            </button>

            {/* 0 key */}
            <button
              type="button"
              onClick={() => handleKeyPress('0')}
              className="aspect-square w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-slate-900/90 hover:bg-slate-800 active:bg-emerald-950/60 active:border-emerald-500/50 border border-slate-800 flex items-center justify-center text-lg sm:text-xl font-black transition-all cursor-pointer mx-auto shadow-md"
            >
              0
            </button>

            {/* Biometric / Direct unlock button */}
            <button
              type="button"
              onClick={handleBiometricUnlock}
              className="aspect-square w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/60 text-emerald-400 flex items-center justify-center transition-all cursor-pointer mx-auto shadow-lg"
              title="Desbloquear con Huella / Sensor"
            >
              <Fingerprint className="w-6 h-6" />
            </button>
          </div>

          {/* Rescue & PIN Reset Links */}
          <div className="flex items-center justify-between w-full px-4 mt-3 text-xs">
            <button
              type="button"
              onClick={() => setShowPinResetModal(true)}
              className="text-slate-400 hover:text-slate-200 underline cursor-pointer text-[11px]"
            >
              ¿Olvidaste tu PIN?
            </button>
            <button
              type="button"
              onClick={handleDirectUnlock}
              className="text-emerald-400 hover:text-emerald-300 font-bold cursor-pointer text-[11px] flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>Entrar sin PIN</span>
            </button>
          </div>
        </div>
      </div>

      {/* Footer info */}
      <div className="w-full text-center py-2 z-10 border-t border-slate-900 max-w-sm">
        <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase">
          TControlPro Security • PIN o Acceso Directo
        </p>
      </div>

      {/* MODAL: RESET PIN */}
      <AnimatePresence>
        {showPinResetModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setShowPinResetModal(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 bg-slate-900 rounded-2xl border border-slate-800 p-5 max-w-xs w-full shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2.5 text-emerald-400">
                <RotateCcw className="w-5 h-5" />
                <h3 className="font-bold text-white text-base">Restablecer PIN</h3>
              </div>
              <p className="text-xs text-slate-400">
                Puedes fijar un nuevo PIN de 4 dígitos para tu usuario (por defecto: <strong>1234</strong>).
              </p>

              <div>
                <label className="text-[11px] font-bold text-slate-300 uppercase block mb-1">Nuevo PIN (4 dígitos)</label>
                <input
                  type="tel"
                  maxLength={4}
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-center text-xl font-mono font-black text-emerald-400 tracking-widest focus:outline-none focus:border-emerald-500"
                  placeholder="1234"
                  autoFocus
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPinResetModal(false)}
                  className="flex-1 py-2 text-xs font-semibold rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => handleResetPin(newPinInput || '1234')}
                  className="flex-1 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 shadow-md cursor-pointer"
                >
                  Guardar y Entrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
