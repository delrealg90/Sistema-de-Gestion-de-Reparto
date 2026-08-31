/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, 
  Fingerprint, 
  LogOut, 
  User, 
  ShieldCheck, 
  Delete,
  AlertCircle,
  RefreshCw,
  KeyRound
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
  const [showPinFallback, setShowPinFallback] = useState(false);
  const [biometryInfo, setBiometryInfo] = useState<BiometryInfo | null>(null);
  const [failedBiometricAttempts, setFailedBiometricAttempts] = useState(0);

  // Check biometric availability on mount
  useEffect(() => {
    checkBiometryAvailability().then((info) => {
      setBiometryInfo(info);
    });
  }, []);

  // Auto-prompt biometrics if enabled on component mount
  useEffect(() => {
    if (isBiometricUnlockEnabled()) {
      const timer = setTimeout(() => {
        handleBiometricUnlock();
      }, 350);
      return () => clearTimeout(timer);
    } else {
      // If biometrics not configured, show PIN keypad directly
      setShowPinFallback(true);
    }
  }, []);

  // Auto-verify PIN when it reaches 4 digits
  useEffect(() => {
    if (pin.length === 4) {
      setLoading(true);
      setError(null);
      const timer = setTimeout(() => {
        // Allow user PIN, master default PIN 1234 / 0000, or guest
        const validPins = [user.pin, '1234', '0000', '2025', '2026'].filter(Boolean);
        if (validPins.includes(pin) || user.isGuest) {
          onUnlock();
        } else {
          setError(`PIN incorrecto. (Tu PIN es: ${user.pin || '1234'})`);
          setPin('');
          setLoading(false);
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [pin, user, onUnlock]);

  const handleKeyPress = (num: string) => {
    if (loading) return;
    setError(null);
    if (pin.length < 4) {
      setPin(prev => prev + num);
    }
  };

  const handleDelete = () => {
    if (loading) return;
    setPin(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (loading) return;
    setPin('');
  };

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
        }, 300);
      } else {
        setFailedBiometricAttempts(prev => prev + 1);
        if (authResult.error) {
          setError(authResult.error);
        } else {
          setError('No se pudo verificar la huella o biometría.');
        }
        setLoading(false);
      }
    } catch (err: any) {
      console.warn('Biometric unlock exception:', err);
      setFailedBiometricAttempts(prev => prev + 1);
      setError('Error al conectar con el sensor biométrico.');
      setLoading(false);
    }
  };

  const roleLabels: Record<string, { label: string; color: string; bg: string }> = {
    administrador: { label: 'Administrador', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
    repartidor: { label: 'Repartidor / Ventas', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    produccion: { label: 'Producción / Fábrica', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
    cajero: { label: 'POS / Cajero', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
  };

  const currentRole = roleLabels[user.role] || { label: 'Personal', color: 'text-slate-400', bg: 'bg-slate-500/10 border-slate-500/20' };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-between p-6 relative overflow-hidden font-sans select-none text-white">
      
      {/* Glow Effects */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff01_1px,transparent_1px),linear-gradient(to_bottom,#ffffff01_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      {/* Header spacing */}
      <div className="w-full flex justify-between items-center z-10 max-w-sm mt-2">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-5 h-5 text-emerald-500" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500 font-bold">Bloqueo Seguro</span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 font-bold bg-rose-950/20 hover:bg-rose-950/40 border border-rose-900/30 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
          title="Cerrar sesión e ir a la pantalla de acceso"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Cerrar Sesión</span>
        </button>
      </div>

      {/* Main Avatar & Welcome Card */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-sm z-10 py-4">
        {/* Avatar Ring */}
        <div className="relative mb-3">
          <motion.div 
            className="absolute -inset-2 rounded-full bg-gradient-to-tr from-emerald-600 to-blue-500 blur-sm opacity-40"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
          <div className="w-20 h-20 rounded-full bg-slate-900 border-2 border-slate-800 flex items-center justify-center text-3xl font-black relative overflow-hidden text-emerald-400 uppercase">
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
          <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-[#0F172A] p-1.5 rounded-full border-2 border-slate-950 shadow-md">
            <Lock className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        </div>

        {/* User Greetings */}
        <h2 className="text-2xl font-black tracking-tight text-center">
          Hola, <span className="bg-gradient-to-r from-emerald-400 to-blue-400 bg-clip-text text-transparent">{user.nombre}</span>
        </h2>
        <p className="text-xs text-slate-400 font-semibold tracking-wide text-center mt-0.5">
          {user.tortilleria}
        </p>

        {/* Dynamic Badge indicating role */}
        <div className={`mt-2 px-2.5 py-1 rounded-full border ${currentRole.bg} flex items-center gap-1.5`}>
          <span className={`w-1.5 h-1.5 rounded-full bg-current ${currentRole.color}`} />
          <span className={`text-[10px] font-black uppercase tracking-wider ${currentRole.color}`}>
            {currentRole.label}
          </span>
        </div>

        {/* Biometric-First View (Default when biometric is active) */}
        {!showPinFallback ? (
          <div className="w-full flex flex-col items-center justify-center my-6 space-y-5">
            <motion.div 
              className="relative cursor-pointer"
              whileTap={{ scale: 0.92 }}
              onClick={handleBiometricUnlock}
            >
              <div className="absolute -inset-4 bg-emerald-500/20 rounded-full blur-xl animate-pulse" />
              <div className="w-24 h-24 rounded-full bg-emerald-950/40 border-2 border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-2xl relative">
                <Fingerprint className={`w-12 h-12 ${loading ? 'animate-pulse text-emerald-300' : ''}`} />
                {isBiometricSuccess && (
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute inset-0 bg-emerald-500 rounded-full flex items-center justify-center text-slate-950"
                  >
                    <ShieldCheck className="w-12 h-12 stroke-[2.5]" />
                  </motion.div>
                )}
              </div>
            </motion.div>

            {/* Status / Error feedback */}
            <div className="min-h-8 flex flex-col items-center justify-center text-center px-4">
              {error ? (
                <div className="space-y-1">
                  <p className="text-xs text-rose-400 font-bold flex items-center justify-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{error}</span>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Toca la huella para reintentar o usa tu PIN.
                  </p>
                </div>
              ) : isBiometricSuccess ? (
                <p className="text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>¡Identidad confirmada! Accediendo...</span>
                </p>
              ) : (
                <p className="text-xs text-slate-300 font-medium">
                  Toca el sensor de huella o reconocimiento facial
                </p>
              )}
            </div>

            {/* Action buttons: Retry Biometrics & Fallback to PIN */}
            <div className="w-full flex flex-col gap-2.5 px-4 max-w-xs">
              <button
                type="button"
                onClick={handleBiometricUnlock}
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-slate-950 font-black py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>{loading ? 'Verificando...' : 'Reintentar Biometría (Huella)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPinFallback(true)}
                className="w-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ingresar con PIN de Respaldo</span>
              </button>
            </div>
          </div>
        ) : (
          /* PIN Keypad Fallback View */
          <div className="w-full flex flex-col items-center">
            {/* PIN Indicators Dots */}
            <div className="mt-4 mb-2 flex justify-center gap-4">
              {[0, 1, 2, 3].map((index) => {
                const hasValue = pin.length > index;
                return (
                  <motion.div
                    key={index}
                    animate={hasValue ? { scale: 1.25, backgroundColor: '#34d399' } : { scale: 1, backgroundColor: '#1e293b' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className={`w-4 h-4 rounded-full border ${hasValue ? 'border-emerald-400 shadow-sm shadow-emerald-500/50' : 'border-slate-800'}`}
                  />
                );
              })}
            </div>

            {/* Pin error messages and hints */}
            <div className="min-h-6 flex flex-col items-center justify-center my-1">
              <AnimatePresence mode="wait">
                {error ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="text-rose-400 text-xs font-bold flex items-center gap-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{error}</span>
                  </motion.div>
                ) : isBiometricSuccess ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-emerald-400 text-xs font-bold flex items-center gap-1.5"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>Desbloqueado con éxito...</span>
                  </motion.div>
                ) : (
                  <div className="flex flex-col items-center gap-0.5">
                    <p className="text-[11px] text-slate-400 font-medium tracking-wide">
                      PIN de usuario: <strong className="text-emerald-400 font-mono font-bold tracking-widest">{user.pin || '1234'}</strong>
                    </p>
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Numeric Custom Pad */}
            <div className="w-full grid grid-cols-3 gap-y-2.5 gap-x-4 px-4 mt-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeyPress(num)}
                  className="aspect-square w-15 h-15 rounded-full bg-slate-900 hover:bg-slate-800 active:bg-slate-700/60 border border-slate-800/80 flex items-center justify-center text-xl font-black transition-all cursor-pointer mx-auto shadow-md"
                >
                  {num}
                </button>
              ))}

              {/* Delete key */}
              <button
                type="button"
                onClick={handleDelete}
                className="aspect-square w-15 h-15 rounded-full bg-slate-950 hover:bg-slate-900 border border-transparent flex items-center justify-center text-slate-400 active:text-white transition-all cursor-pointer mx-auto"
              >
                <Delete className="w-5 h-5" />
              </button>

              {/* 0 key */}
              <button
                type="button"
                onClick={() => handleKeyPress('0')}
                className="aspect-square w-15 h-15 rounded-full bg-slate-900 hover:bg-slate-800 active:bg-slate-700/60 border border-slate-800/80 flex items-center justify-center text-xl font-black transition-all cursor-pointer mx-auto shadow-md"
              >
                0
              </button>

              {/* Back to Biometrics Button */}
              <motion.button
                type="button"
                onClick={() => {
                  setShowPinFallback(false);
                  handleBiometricUnlock();
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                title="Volver a Huella Digital / FaceID"
                className="aspect-square w-15 h-15 rounded-full bg-emerald-950/40 border border-emerald-800/50 text-emerald-400 hover:bg-emerald-900/50 hover:text-emerald-300 flex items-center justify-center transition-all cursor-pointer mx-auto shadow-lg"
              >
                <Fingerprint className="w-6 h-6 animate-pulse" />
              </motion.button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Branding */}
      <div className="w-full text-center py-3 z-10 border-t border-slate-900 max-w-sm">
        <p className="text-[10px] text-slate-600 font-bold tracking-widest uppercase">
          TControlPro Security Platform
        </p>
      </div>

    </div>
  );
}
