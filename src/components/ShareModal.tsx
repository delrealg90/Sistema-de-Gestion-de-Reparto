/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import { 
  Share2, 
  Copy, 
  Check, 
  ExternalLink, 
  Download, 
  QrCode, 
  MessageSquare, 
  X, 
  Smartphone, 
  ShieldCheck,
  Building2,
  Users
} from 'lucide-react';
import { getAppShareUrl, isRunningInIframe, getWhatsAppShareText } from '../utils/share';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  tortilleriaName?: string;
}

export default function ShareModal({ isOpen, onClose, tortilleriaName }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [shareUrl, setShareUrl] = useState<string>('');
  const inIframe = isRunningInIframe();

  useEffect(() => {
    if (isOpen) {
      const url = getAppShareUrl();
      setShareUrl(url);
      
      // Generate high-resolution QR code
      QRCode.toDataURL(url, {
        width: 360,
        margin: 2,
        color: {
          dark: '#022c22',
          light: '#ffffff'
        },
        errorCorrectionLevel: 'H'
      })
      .then(dataUri => {
        setQrDataUrl(dataUri);
      })
      .catch(err => {
        console.error('Error generating QR code:', err);
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        // Fallback for restricted iframe or older browsers
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      console.warn('Copy failed, falling back:', e);
      prompt('Copia este enlace para compartir con tu personal:', shareUrl);
    }
  };

  const handleOpenWhatsApp = () => {
    const text = getWhatsAppShareText(tortilleriaName);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `QR-Acceso-Reparto-${(tortilleriaName || 'Tortilleria').replace(/\s+/g, '_')}.png`;
    link.click();
  };

  const handleOpenNewTab = () => {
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
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-5 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-2xl">
                <Share2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-base font-black tracking-tight leading-tight">
                  Enlace para el Personal y Repartidores
                </h3>
                <p className="text-xs text-emerald-100 font-medium">
                  {tortilleriaName || 'Tortillería La Mexicana'} • Acceso Móvil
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

          <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
            {/* Direct URL Box */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>URL Oficial de Acceso para Celulares</span>
                </label>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full">
                  PWA Activa
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch gap-2">
                <div className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center gap-2 overflow-hidden shadow-inner">
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold select-all break-all leading-tight">
                    {shareUrl}
                  </span>
                </div>

                <button
                  onClick={handleCopyLink}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm shrink-0 active:scale-95 ${
                    copied 
                      ? 'bg-emerald-500 text-white' 
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar Enlace</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* QR Code Section */}
            <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row items-center gap-5">
              <div className="bg-white p-2.5 rounded-2xl shadow-md border border-slate-200 shrink-0">
                {qrDataUrl ? (
                  <img 
                    src={qrDataUrl} 
                    alt="Código QR para personal" 
                    className="w-36 h-36 rounded-lg object-contain"
                  />
                ) : (
                  <div className="w-36 h-36 flex items-center justify-center text-slate-400">
                    <QrCode className="w-10 h-10 animate-pulse" />
                  </div>
                )}
              </div>

              <div className="space-y-2 text-center sm:text-left flex-1">
                <div className="inline-flex items-center gap-1.5 bg-teal-500/10 text-teal-700 dark:text-teal-400 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Escaneo Rápido con Cámara</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                  Los repartidores solo apuntan su cámara aquí
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Cualquier teléfono Android o iPhone abrirá la aplicación al instante sin tener que escribir la dirección.
                </p>

                <div className="pt-1 flex flex-wrap gap-2 justify-center sm:justify-start">
                  <button
                    onClick={handleDownloadQr}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Guardar Imagen QR</span>
                  </button>
                  
                  <button
                    onClick={handleOpenNewTab}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Probar en Pestaña Nueva</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Share via WhatsApp */}
            <div className="space-y-2">
              <button
                onClick={handleOpenWhatsApp}
                className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white py-3 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-98"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Enviar Enlace e Instrucciones por WhatsApp a los Repartidores</span>
              </button>
            </div>

            {/* Personnel Guide Cards */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-500" />
                <span>Cómo Inicia el Personal en sus Teléfonos</span>
              </h5>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                  <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>Repartidores en Ruta</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                    Pueden ingresar con su <strong>PIN de 4 dígitos</strong> o su <strong>cuenta de Google</strong> y activar la pestaña <strong>⚡ Modo Express</strong> con botones táctiles gigantes.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                  <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    <span>Sin Consumo de Datos</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                    La aplicación funciona 100% <strong>Offline</strong>. Si no hay señal en la colonia, guarda los cobros y sincroniza al volver.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-slate-100 dark:bg-slate-950 p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {inIframe ? '💡 Visor AI Studio activo: Abre en pestaña nueva para instalar' : '✅ Enlace listo para compartir'}
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 dark:bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
            >
              Cerrar
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
