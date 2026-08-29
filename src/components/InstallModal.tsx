/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Smartphone, 
  Download, 
  X, 
  Share2, 
  ExternalLink, 
  CheckCircle2, 
  Laptop, 
  Apple, 
  ShieldCheck, 
  WifiOff, 
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { getAppShareUrl, isRunningInIframe } from '../utils/share';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt: any;
  onInstallSuccess?: () => void;
  onOpenShareModal?: () => void;
}

export default function InstallModal({ 
  isOpen, 
  onClose, 
  deferredPrompt, 
  onInstallSuccess,
  onOpenShareModal 
}: InstallModalProps) {
  const [platformTab, setPlatformTab] = useState<'android' | 'ios' | 'pc'>('android');
  const [installing, setInstalling] = useState(false);
  const inIframe = isRunningInIframe();
  const shareUrl = getAppShareUrl();

  if (!isOpen) return null;

  const handleNativeInstall = async () => {
    if (deferredPrompt) {
      setInstalling(true);
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          if (onInstallSuccess) onInstallSuccess();
          onClose();
        }
      } catch (err) {
        console.error('Error triggering install prompt:', err);
      } finally {
        setInstalling(false);
      }
    } else {
      // If no deferred prompt, open in standalone window
      window.open(shareUrl, '_blank');
    }
  };

  const handleOpenStandalone = () => {
    window.open(shareUrl, '_blank');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-6 text-slate-900 dark:text-slate-100"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-teal-700 to-emerald-600 p-5 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-2xl">
                <Smartphone className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-base font-black tracking-tight leading-tight">
                  Instalar Aplicación en Celular o PC
                </h3>
                <p className="text-xs text-emerald-100 font-medium">
                  Acceso directo tipo App nativa • Sin descargas pesadas
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            {/* Primary Action Banner */}
            {deferredPrompt ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Tu dispositivo es compatible para instalación directa en 1 toque</span>
                </div>
                <button
                  onClick={handleNativeInstall}
                  disabled={installing}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white font-extrabold py-3.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span>{installing ? 'Instalando...' : 'Instalar Aplicación en este Dispositivo'}</span>
                </button>
              </div>
            ) : inIframe ? (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-start gap-2.5 text-amber-800 dark:text-amber-300 text-xs">
                  <span className="text-base">💡</span>
                  <div>
                    <p className="font-bold">¿Estás en la vista previa del editor?</p>
                    <p className="text-[11px] text-amber-700/80 dark:text-amber-400/90 leading-relaxed mt-0.5">
                      Los navegadores (Chrome y Safari) no permiten instalar aplicaciones dentro de visores embebidos. Abre la URL en una pestaña independiente o en el celular de tus repartidores para instalarla en la pantalla de inicio.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    onClick={handleOpenStandalone}
                    className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir en Pestaña Completa</span>
                  </button>

                  {onOpenShareModal && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenShareModal();
                      }}
                      className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Ver Código QR</span>
                    </button>
                  )}
                </div>
              </div>
            ) : null}

            {/* Platform Selection Tabs */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Selecciona el sistema de tu teléfono o equipo
              </label>

              <div className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPlatformTab('android')}
                  className={`py-2 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    platformTab === 'android'
                      ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Android</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPlatformTab('ios')}
                  className={`py-2 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    platformTab === 'ios'
                      ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Apple className="w-3.5 h-3.5" />
                  <span>iPhone / iPad</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPlatformTab('pc')}
                  className={`py-2 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    platformTab === 'pc'
                      ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>PC / Mac</span>
                </button>
              </div>
            </div>

            {/* Step-by-Step Instructions Container */}
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              {platformTab === 'android' && (
                <div className="space-y-3 text-xs">
                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                      1
                    </span>
                    <span>Paso 1: Abre el enlace en Google Chrome o Samsung Internet</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 pl-7 text-[11px] leading-relaxed">
                    Escribe o pega la dirección oficial de la app en la barra de Chrome de tu celular Android.
                  </p>

                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                      2
                    </span>
                    <span>Paso 2: Toca el menú de tres puntos (⋮)</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 pl-7 text-[11px] leading-relaxed">
                    Se encuentra en la esquina superior derecha del navegador Chrome.
                  </p>

                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                      3
                    </span>
                    <span>Paso 3: Presiona "Instalar aplicación" o "Agregar a la pantalla principal"</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 pl-7 text-[11px] leading-relaxed">
                    Confirma y se creará el icono de <strong>GestiónReparto</strong> en tu pantalla de inicio como cualquier app descargada.
                  </p>
                </div>
              )}

              {platformTab === 'ios' && (
                <div className="space-y-3 text-xs">
                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                      1
                    </span>
                    <span>Paso 1: Abre el enlace en Safari</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 pl-7 text-[11px] leading-relaxed">
                    En iPhone y iPad, la instalación en pantalla de inicio debe hacerse desde el navegador <strong>Safari</strong> de Apple.
                  </p>

                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                      2
                    </span>
                    <span>Paso 2: Toca el botón Compartir</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 pl-7 text-[11px] leading-relaxed">
                    Es el icono del cuadrado con una flecha hacia arriba (<Share2 className="w-3 h-3 inline text-slate-500" />) en la barra inferior de Safari.
                  </p>

                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                      3
                    </span>
                    <span>Paso 3: Selecciona "Agregar al inicio"</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 pl-7 text-[11px] leading-relaxed">
                    Desplaza hacia abajo el menú de compartir y toca el icono <strong>(+) Agregar al inicio</strong>, luego confirma con "Agregar".
                  </p>
                </div>
              )}

              {platformTab === 'pc' && (
                <div className="space-y-3 text-xs">
                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                      1
                    </span>
                    <span>Paso 1: Abre la URL en Chrome o Microsoft Edge</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 pl-7 text-[11px] leading-relaxed">
                    Navega a la dirección del sistema en tu computadora de escritorio o laptop.
                  </p>

                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                      2
                    </span>
                    <span>Paso 2: Haz clic en el icono de Instalar en la barra de direcciones</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 pl-7 text-[11px] leading-relaxed">
                    Verás un icono de pantalla con una flecha hacia abajo en el lado derecho de la barra de direcciones de Chrome/Edge. Haz clic y presiona <strong>"Instalar"</strong>.
                  </p>
                </div>
              )}
            </div>

            {/* Key Advantages */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 bg-emerald-500/5 border border-emerald-500/15 rounded-xl space-y-1">
                <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold text-[11px]">
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>Modo 100% Offline</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal">
                  Los repartidores registran paradas aunque no tengan señal ni saldo en su teléfono.
                </p>
              </div>

              <div className="p-3 bg-teal-500/5 border border-teal-500/15 rounded-xl space-y-1">
                <div className="flex items-center gap-1 text-teal-700 dark:text-teal-400 font-bold text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Sin Descargar APK</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal">
                  No requiere permisos peligrosos ni ocupar la memoria del celular. Pesa menos de 2 MB.
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-slate-100 dark:bg-slate-950 p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <button
              onClick={handleOpenStandalone}
              className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 hover:underline cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir en navegador</span>
            </button>
            
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
            >
              Entendido
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
