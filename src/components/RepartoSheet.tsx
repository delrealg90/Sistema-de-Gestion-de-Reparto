/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { RepartoDia, FilaReparto, ConfigGeneral, Tienda } from '../types';
import { calcularTotalesFila, calcularTotalesDia } from '../utils/storage';
import { 
  Play, 
  Check, 
  Plus, 
  Minus, 
  User, 
  TrendingUp, 
  AlertCircle, 
  DollarSign, 
  ChevronRight, 
  FileText, 
  Lock,
  Save,
  RotateCcw,
  Sparkles,
  Store,
  Scale,
  Cloud,
  CloudOff,
  Eye,
  Glasses,
  Sun
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ConfettiParticle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  shape: 'circle' | 'square' | 'triangle';
  angle: number;
  delay: number;
}

function CelebrationOverlay({ onClose }: { onClose: () => void }) {
  const particles = useMemo(() => {
    const colors = [
      '#10b981', // emerald
      '#f59e0b', // amber
      '#3b82f6', // blue
      '#ef4444', // red
      '#8b5cf6', // violet
      '#ec4899', // pink
      '#06b6d4', // cyan
    ];
    const list: ConfettiParticle[] = [];
    for (let i = 0; i < 60; i++) {
      list.push({
        id: i,
        x: Math.random() * 100 - 50,
        y: Math.random() * 100 - 50,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 8 + 6,
        shape: ['circle', 'square', 'triangle'][Math.floor(Math.random() * 3)] as any,
        angle: Math.random() * 360,
        delay: Math.random() * 0.2,
      });
    }
    return list;
  }, []);

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[100] flex items-center justify-center pointer-events-none">
      {/* Central Card with checkmark and message */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.5, opacity: 0 }}
        transition={{ type: 'spring', damping: 15, stiffness: 200 }}
        className="bg-white rounded-3xl p-8 border border-gray-100 shadow-2xl flex flex-col items-center text-center max-w-sm mx-4 pointer-events-auto"
      >
        <div className="relative mb-5 flex items-center justify-center">
          {/* Animated rings */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: [1, 1.4, 1.6], opacity: [0.6, 0.2, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
            className="absolute w-20 h-20 rounded-full bg-emerald-100 border border-emerald-200"
          />
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: [1, 1.3, 1.5], opacity: [0.5, 0.1, 0] }}
            transition={{ duration: 1.5, delay: 0.5, repeat: Infinity, ease: 'easeOut' }}
            className="absolute w-20 h-20 rounded-full bg-emerald-100 border border-emerald-200"
          />
          
          {/* Green check container */}
          <motion.div
            initial={{ rotate: -15, scale: 0.8 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: 'spring', damping: 12, stiffness: 200, delay: 0.1 }}
            className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg relative z-10"
          >
            <motion.svg
              className="w-8 h-8 stroke-current"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <motion.path
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut', delay: 0.3 }}
                d="M20 6L9 17l-5-5"
              />
            </motion.svg>
          </motion.div>
        </div>

        <motion.h3
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-lg font-black text-slate-900 tracking-tight"
        >
          ¡Todas las entregas completadas!
        </motion.h3>
        
        <motion.p
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-xs text-gray-500 mt-1.5 font-medium leading-relaxed"
        >
          Excelente trabajo. Todas las tiendas de la ruta han sido visitadas y registradas para el día de hoy.
        </motion.p>

        <motion.button
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7 }}
          onClick={onClose}
          className="mt-6 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer shadow-sm transition-all active:scale-95"
        >
          Entendido
        </motion.button>
      </motion.div>

      {/* Confetti Particles Container */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {particles.map((p) => {
          const radian = (p.angle * Math.PI) / 180;
          const distance = Math.random() * 160 + 120;
          const destX = Math.cos(radian) * distance;
          const destY = Math.sin(radian) * distance - 80;

          return (
            <motion.div
              key={p.id}
              initial={{ 
                x: '50vw', 
                y: '50vh',
                scale: 0,
                rotate: 0,
                opacity: 1
              }}
              animate={{ 
                x: `calc(50vw + ${destX}px)`,
                y: [
                  `calc(50vh + ${destY}px)`,
                  `calc(50vh + ${destY + 300}px)`
                ],
                scale: [0, 1.2, 1, 0.8, 0],
                rotate: [0, p.angle, p.angle * 2, p.angle * 3],
                opacity: [1, 1, 1, 0.8, 0]
              }}
              transition={{ 
                duration: Math.random() * 1.5 + 2, 
                ease: 'easeOut',
                delay: p.delay 
              }}
              style={{
                position: 'absolute',
                width: p.size,
                height: p.shape === 'circle' ? p.size : p.shape === 'square' ? p.size : p.size * 1.5,
                backgroundColor: p.color,
                borderRadius: p.shape === 'circle' ? '50%' : p.shape === 'triangle' ? '0% 100% 50% 50%' : '2px',
                zIndex: 90
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

interface RepartoSheetProps {
  repartoActual: RepartoDia | null;
  config: ConfigGeneral;
  tiendas: Tienda[];
  onIniciarReparto: (fecha: string, repartidor: string, ruta: string) => void;
  onActualizarReparto: (reparto: RepartoDia) => void;
  onCerrarReparto: () => void;
  isOnline?: boolean;
  user?: { email: string; nombre: string; tortilleria: string; isGuest?: boolean } | null;
}

export default function RepartoSheet({
  repartoActual,
  config,
  tiendas,
  onIniciarReparto,
  onActualizarReparto,
  onCerrarReparto,
  isOnline = true,
  user
}: RepartoSheetProps) {
  // Setup forms for starting a new reparto
  const [nuevaFecha, setNuevaFecha] = useState(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [nuevoRepartidor, setNuevoRepartidor] = useState(config.repartidores[0] || '');
  const [nuevaRuta, setNuevaRuta] = useState(config.rutas[0] || '');

  // State for store detailed touch modal
  const [tiendaSeleccionada, setTiendaSeleccionada] = useState<FilaReparto | null>(null);

  // Reading Mode State for the client card details modal
  const [modoLectura, setModoLectura] = useState<boolean>(() => {
    return localStorage.getItem('reparto_modo_lectura') === 'true';
  });

  const toggleModoLectura = () => {
    setModoLectura(prev => {
      const newVal = !prev;
      localStorage.setItem('reparto_modo_lectura', String(newVal));
      return newVal;
    });
  };

  // Helper for mild tactile haptic feedback (vibration) on mobile devices
  const triggerHaptic = (ms: number = 15) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignored if device doesn't support or user hasn't interacted
      }
    }
  };

  // State to control daily close confirmation modal
  const [showConfirmClose, setShowConfirmClose] = useState(false);

  // State for completion celebration (confetti)
  const [mostrarCelebracion, setMostrarCelebracion] = useState(false);
  const [yaCelebrado, setYaCelebrado] = useState(true);

  // Quick state for inline filters
  const [filtroNombre, setFiltroNombre] = useState('');

  // Real-time aggregate quantities of ALL products sold
  const sumTotalesProductos = useMemo(() => {
    let totalKgTortillaNormal = 0;
    let totalMediosKilosPq = 0;
    let totalFrijolBolsas = 0;
    let totalTotoposBolsas = 0;
    let totalSalsasPzs = 0;
    let totalOtrosPesos = 0;

    if (repartoActual) {
      repartoActual.filas.forEach(f => {
        totalKgTortillaNormal += (f.kgManana + f.kgTarde);
        totalMediosKilosPq += (f.mediosKilos || 0);
        totalFrijolBolsas += f.frijol;
        totalTotoposBolsas += (f.totopos || 0);
        totalSalsasPzs += (f.salsas || 0);
        totalOtrosPesos += f.otros;
      });
    }

    return {
      totalKgTortillaNormal,
      totalMediosKilosPq,
      totalFrijolBolsas,
      totalTotoposBolsas,
      totalSalsasPzs,
      totalOtrosPesos
    };
  }, [repartoActual]);

  // Setup validation state for the modal/drawer
  const totalesFilaModal = tiendaSeleccionada 
    ? calcularTotalesFila(tiendaSeleccionada, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault) 
    : null;
  const ventaTotalModal = totalesFilaModal ? totalesFilaModal.totalVenta : 0;
  const esPagoExcesivo = tiendaSeleccionada ? (tiendaSeleccionada.pago > ventaTotalModal) : false;

  // Reading mode helper styles
  const textLabelClass = modoLectura
    ? "text-sm sm:text-base font-black text-slate-500 uppercase tracking-wide transition-all"
    : "text-xs font-bold text-gray-400 uppercase tracking-wider transition-all";

  const textLabelRoseClass = modoLectura
    ? "text-sm sm:text-base font-black text-rose-500 uppercase tracking-wide transition-all"
    : "text-xs font-bold text-rose-400 uppercase tracking-wider transition-all";

  const textValueClass = modoLectura
    ? "text-xl sm:text-2xl font-mono font-black text-gray-900 transition-all"
    : "text-sm font-mono font-bold text-gray-900 transition-all";

  const textValueRoseClass = modoLectura
    ? "text-xl sm:text-2xl font-mono font-black text-rose-600 transition-all"
    : "text-sm font-mono font-bold text-rose-600 transition-all";

  const btnGridClass = modoLectura
    ? "py-5 sm:py-6 rounded-2xl text-xl sm:text-2xl font-extrabold flex items-center justify-center gap-1 min-h-[56px] transition-all cursor-pointer"
    : "py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-0.5 transition-all cursor-pointer";

  const inputClass = modoLectura
    ? "flex-1 min-w-0 bg-gray-50/50 border-2 border-gray-300 dark:border-slate-700 rounded-2xl px-5 py-4 text-center font-mono text-xl font-bold focus:ring-2 focus:ring-emerald-500 text-gray-900 dark:text-white transition-all"
    : "flex-1 min-w-0 bg-gray-50/50 border border-gray-200/80 rounded-xl px-4 py-2.5 text-center font-mono text-sm transition-all";

  const btnHelperClass = modoLectura
    ? "bg-emerald-600 hover:bg-emerald-700 text-white font-black px-5 py-4 rounded-2xl text-lg flex items-center justify-center min-w-[56px] min-h-[56px] transition-all cursor-pointer"
    : "bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2.5 rounded-xl text-xs flex items-center justify-center min-w-[42px] transition-all cursor-pointer";

  const btnMedioKiloClass = modoLectura
    ? "bg-teal-600 hover:bg-teal-700 text-white font-black px-4 py-4 rounded-2xl text-sm sm:text-base flex items-center justify-center gap-1.5 min-w-[120px] min-h-[56px] transition-all cursor-pointer"
    : "bg-teal-600 hover:bg-teal-700 text-white font-bold px-2.5 py-2.5 rounded-xl text-[10px] flex items-center justify-center gap-1 min-w-[80px] transition-all cursor-pointer";

  const btnMedioKiloMinusClass = modoLectura
    ? "bg-rose-100 hover:bg-rose-200 text-rose-700 font-black px-4 py-4 rounded-2xl text-lg flex items-center justify-center min-w-[56px] min-h-[56px] transition-all cursor-pointer"
    : "bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold px-2 py-2.5 rounded-xl text-xs flex items-center justify-center transition-all cursor-pointer";

  const iconSizeClass = modoLectura ? "w-5 h-5" : "w-3.5 h-3.5";
  const iconSizeSmallClass = modoLectura ? "w-4 h-4" : "w-3 h-3";

  const frijolContainerClass = modoLectura
    ? "space-y-4 p-6 bg-amber-500/10 dark:bg-amber-950/20 border-2 border-amber-300 dark:border-amber-800 rounded-3xl col-span-2 transition-all"
    : "space-y-3 p-4 bg-amber-500/10 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/30 rounded-2xl col-span-2 transition-all";

  const frijolLabelClass = modoLectura
    ? "text-base sm:text-lg font-black text-amber-905 dark:text-amber-400 uppercase tracking-wider block transition-all"
    : "text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider block transition-all";

  const frijolSubLabelClass = modoLectura
    ? "text-xs sm:text-sm font-extrabold text-gray-600 dark:text-slate-300 uppercase transition-all"
    : "text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase transition-all";

  const frijolSubLabelRoseClass = modoLectura
    ? "text-xs sm:text-sm font-extrabold text-rose-600 dark:text-rose-400 uppercase transition-all"
    : "text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase text-rose-500 transition-all";

  const frijolValueClass = modoLectura
    ? "text-lg sm:text-xl font-mono font-black text-amber-800 dark:text-amber-300 transition-all"
    : "text-xs font-mono font-bold text-amber-700 dark:text-amber-400 transition-all";

  const frijolValueRoseClass = modoLectura
    ? "text-lg sm:text-xl font-mono font-black text-rose-700 dark:text-rose-400 transition-all"
    : "text-xs font-mono font-bold text-rose-600 dark:text-rose-400 transition-all";

  const frijolBtnClass = modoLectura
    ? "bg-white dark:bg-slate-900 border-2 border-gray-300 dark:border-slate-700 w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl text-gray-800 dark:text-slate-200 cursor-pointer transition-all"
    : "bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 w-9 h-9 rounded-lg flex items-center justify-center font-bold text-gray-700 dark:text-slate-300 animate-none cursor-pointer transition-all";

  const frijolBtnPlusClass = modoLectura
    ? "bg-amber-500 text-white w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl cursor-pointer transition-all"
    : "bg-amber-500 text-white w-9 h-9 rounded-lg flex items-center justify-center font-bold cursor-pointer transition-all";

  const frijolInputClass = modoLectura
    ? "flex-1 text-center bg-white dark:bg-slate-950 font-mono text-lg sm:text-xl font-black rounded-2xl h-14 border-2 border-gray-300 dark:border-slate-700 dark:text-slate-100 focus:outline-none transition-all"
    : "flex-1 text-center bg-white dark:bg-slate-950 font-mono text-xs font-semibold rounded-lg h-9 border border-gray-200/80 dark:border-slate-800 dark:text-slate-100 focus:outline-none transition-all";

  const mermaBtnPlusClass = modoLectura
    ? "bg-rose-500 text-white w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl cursor-pointer transition-all"
    : "bg-rose-500 text-white w-9 h-9 rounded-lg flex items-center justify-center font-bold cursor-pointer transition-all";

  const itemLabelClass = modoLectura
    ? "text-xs sm:text-sm font-extrabold text-gray-600 dark:text-slate-300 uppercase transition-all"
    : "text-[11px] font-bold text-gray-400 dark:text-slate-500 uppercase transition-all";

  const itemValueClass = (color: string) => modoLectura
    ? `text-sm sm:text-base font-mono font-black ${color} transition-all`
    : `text-xs font-mono font-bold ${color} transition-all`;

  const itemBtnMinusClass = modoLectura
    ? "bg-gray-50 dark:bg-slate-900 border-2 border-gray-300 dark:border-slate-700 w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl text-gray-800 dark:text-slate-300 cursor-pointer transition-all"
    : "bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 w-10 h-10 rounded-lg flex items-center justify-center font-bold text-gray-700 dark:text-slate-300 cursor-pointer transition-all";

  const itemInputClass = modoLectura
    ? "flex-1 text-center bg-gray-50 dark:bg-slate-950 font-mono text-lg sm:text-xl font-black rounded-2xl h-14 border-2 border-gray-300 dark:border-slate-100 focus:outline-none transition-all"
    : "flex-1 text-center bg-gray-50 dark:bg-slate-950 font-mono text-sm font-semibold rounded-lg h-10 border border-gray-200 dark:border-slate-800 dark:text-slate-100 focus:outline-none transition-all";

  const itemBtnPlusClass = (bg: string, text: string, border: string) => modoLectura
    ? `${bg} ${text} ${border} border-2 w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl cursor-pointer transition-all`
    : `${bg} ${text} ${border} w-10 h-10 rounded-lg flex items-center justify-center font-bold cursor-pointer transition-all`;

  const otrosInputClass = modoLectura
    ? "w-full bg-gray-50 dark:bg-slate-950 border-2 border-gray-300 dark:border-slate-700 rounded-2xl pl-10 pr-4 py-4 font-mono text-lg font-black dark:text-slate-200 h-14 focus:outline-none transition-all"
    : "w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg pl-7 pr-3 py-2 font-mono text-xs dark:text-slate-200 h-10 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all";

  const otrosSignClass = modoLectura
    ? "absolute left-4 top-3.5 text-gray-500 dark:text-slate-400 text-lg font-black transition-all"
    : "absolute left-3 top-2 text-gray-400 dark:text-slate-500 text-sm font-semibold transition-all";

  const notasContainerClass = modoLectura
    ? "space-y-3 bg-slate-50/50 dark:bg-slate-900/40 p-6 rounded-3xl border-2 border-slate-200 dark:border-slate-800 transition-all"
    : "space-y-2 bg-slate-50/50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 transition-all";

  const notasLabelClass = modoLectura
    ? "text-sm sm:text-base font-black text-slate-500 uppercase tracking-wide block transition-all"
    : "text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider block transition-all";

  const notasTextareaClass = modoLectura
    ? "w-full bg-white dark:bg-slate-950 border-2 border-gray-300 dark:border-slate-700 rounded-2xl px-5 py-4 text-base sm:text-lg text-gray-800 dark:text-slate-100 focus:outline-none transition-all"
    : "w-full bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-gray-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all";

  const notasSurgClass = modoLectura
    ? "text-xs sm:text-sm bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 font-bold transition-colors cursor-pointer select-none transition-all"
    : "text-[10px] bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-1 rounded-md border border-slate-200/60 dark:border-slate-700 transition-colors cursor-pointer select-none transition-all";

  const paymentContainerClass = modoLectura
    ? "bg-slate-50 rounded-3xl p-6 space-y-5 border-2 border-slate-200 transition-all"
    : "bg-slate-50 rounded-2xl p-4 space-y-4 border border-slate-100 transition-all";

  const paymentTitleClass = modoLectura
    ? "flex justify-between items-center text-base sm:text-lg font-black text-slate-700 transition-all"
    : "flex justify-between items-center text-sm font-bold text-slate-700 transition-all";

  const paymentTitleValueClass = modoLectura
    ? "font-mono text-2xl sm:text-3xl font-black text-slate-950 transition-all"
    : "font-mono text-lg text-slate-900 transition-all";

  const paymentBtnCobradoClass = modoLectura
    ? "bg-emerald-600 text-white font-black py-4 sm:py-5 rounded-2xl flex items-center justify-center gap-2 shadow-md text-base active:scale-95 cursor-pointer transition-all"
    : "bg-emerald-600 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-xs text-xs active:scale-95 cursor-pointer transition-all";

  const paymentBtnDebeClass = modoLectura
    ? "bg-rose-100 text-rose-800 font-black py-4 sm:py-5 rounded-2xl flex items-center justify-center gap-2 text-base active:scale-95 cursor-pointer transition-all"
    : "bg-rose-100 text-rose-800 font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs active:scale-95 cursor-pointer transition-all";

  const paymentInputSignClass = modoLectura
    ? "absolute left-5 top-4 text-xl font-black transition-colors transition-all"
    : "absolute left-3.5 top-3 font-bold transition-colors transition-all";

  const paymentInputClass = modoLectura
    ? `w-full bg-white border-2 transition-all focus:outline-none rounded-2xl pl-10 pr-5 py-4 font-mono text-lg sm:text-xl font-black ${
        esPagoExcesivo 
          ? 'border-rose-500 focus:border-rose-600 text-rose-800 bg-rose-50/50' 
          : 'border-gray-300 focus:border-emerald-500 text-emerald-800'
      }`
    : `w-full bg-white border transition-all focus:outline-none rounded-xl pl-8 pr-4 py-3 font-mono text-sm font-semibold ${
        esPagoExcesivo 
          ? 'border-rose-500 focus:border-rose-600 text-rose-800 bg-rose-50/50' 
          : 'border-gray-200 focus:border-emerald-500 text-emerald-800'
      }`;

  const footerBtnCancelClass = modoLectura
    ? "bg-white border-2 border-gray-300 text-gray-700 font-extrabold py-4 sm:py-5 px-6 rounded-2xl text-base hover:bg-gray-100 transition-all"
    : "bg-white border border-gray-200 text-gray-700 font-semibold py-3 px-4 rounded-xl text-sm hover:bg-gray-100 transition-colors";

  const footerBtnSaveClass = modoLectura
    ? "bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 sm:py-5 px-6 rounded-2xl text-base sm:text-lg flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer"
    : "bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer";

  // Handle store field changes
  const updateFila = (tiendaId: string, updates: Partial<FilaReparto>) => {
    if (!repartoActual) return;
    
    const nuevasFilas = repartoActual.filas.map(fila => {
      if (fila.tiendaId === tiendaId) {
        const filaActualizada = { 
          ...fila, 
          ...updates, 
          lastSyncedAt: new Date().toISOString() 
        };
        
        // Auto-pago calculate if not manual
        if (!filaActualizada.pagoManual && (
          updates.kgManana !== undefined || 
          updates.kgTarde !== undefined || 
          updates.cambios !== undefined || 
          updates.frijol !== undefined || 
          updates.totopos !== undefined || 
          updates.salsas !== undefined || 
          updates.otros !== undefined
        )) {
          const { totalVenta } = calcularTotalesFila(filaActualizada, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault);
          filaActualizada.pago = totalVenta;
        }
        
        return filaActualizada;
      }
      return fila;
    });

    const repartoActualizado = {
      ...repartoActual,
      filas: nuevasFilas
    };

    onActualizarReparto(calcularTotalesDia(repartoActualizado, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault));
  };

  // Open high-touch screen for a specific store row
  const handleFilaClick = (fila: FilaReparto) => {
    if (repartoActual?.completado) return; // Locked when closed
    setTiendaSeleccionada({ ...fila });
  };

  // Save the custom drawer adjustments
  const guardarAjustesTienda = () => {
    if (!tiendaSeleccionada) return;
    updateFila(tiendaSeleccionada.tiendaId, {
      kgManana: tiendaSeleccionada.kgManana,
      kgTarde: tiendaSeleccionada.kgTarde,
      cambios: tiendaSeleccionada.cambios,
      frijol: tiendaSeleccionada.frijol,
      totopos: tiendaSeleccionada.totopos ?? 0,
      salsas: tiendaSeleccionada.salsas ?? 0,
      otros: tiendaSeleccionada.otros,
      pago: tiendaSeleccionada.pago,
      pagoManual: tiendaSeleccionada.pagoManual,
      notas: tiendaSeleccionada.notas
    });
    setTiendaSeleccionada(null);
  };

  // Quick shortcuts for drawer
  const setPagoCompleto = () => {
    if (!tiendaSeleccionada) return;
    triggerHaptic(20);
    const { totalVenta } = calcularTotalesFila(tiendaSeleccionada, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault);
    setTiendaSeleccionada({
      ...tiendaSeleccionada,
      pago: totalVenta,
      pagoManual: true
    });
  };

  const setPagoCero = () => {
    if (!tiendaSeleccionada) return;
    triggerHaptic(20);
    setTiendaSeleccionada({
      ...tiendaSeleccionada,
      pago: 0,
      pagoManual: true
    });
  };

  // Safe checks for configuration fields
  const activeRepartidores = config.repartidores.length > 0 ? config.repartidores : ['Juan Carlos'];
  const activeRutas = config.rutas.length > 0 ? config.rutas : ['Ruta General'];

  const filteredFilas = repartoActual 
    ? repartoActual.filas.filter(f => f.tiendaNombre.toLowerCase().includes(filtroNombre.toLowerCase()))
    : [];

  const tiendasVisitadas = repartoActual 
    ? repartoActual.filas.filter(f => f.kgManana > 0 || f.kgTarde > 0 || f.frijol > 0 || f.otros > 0).length 
    : 0;
  const totalTiendas = repartoActual ? repartoActual.filas.length : 0;

  // Celebrate only when they actively complete the last tienda
  useEffect(() => {
    if (!repartoActual || totalTiendas === 0) {
      setYaCelebrado(false);
      return;
    }

    if (tiendasVisitadas === totalTiendas) {
      if (!yaCelebrado) {
        setMostrarCelebracion(true);
        setYaCelebrado(true);
      }
    } else {
      // If they unvisit or add more stores, allow celebrating again when completed
      setYaCelebrado(false);
    }
  }, [tiendasVisitadas, totalTiendas, yaCelebrado, repartoActual]);

  return (
    <div className="space-y-6 pb-20">
      
      {/* 1. START DAY REPARTO CONTAINER IF NONE ACTIVE */}
      {!repartoActual ? (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-xl mx-auto"
          id="reparto-nuevo-form"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
              <Play className="w-6 h-6 fill-emerald-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Iniciar Nuevo Reparto Diario</h2>
              <p className="text-xs text-gray-500">Crea una hoja de trabajo digital para la ruta de hoy</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Fecha del Reparto</label>
              <input 
                type="date"
                value={nuevaFecha}
                onChange={(e) => setNuevaFecha(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Repartidor en Turno</label>
                <select 
                  value={nuevoRepartidor}
                  onChange={(e) => setNuevoRepartidor(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="" disabled>Seleccione...</option>
                  {activeRepartidores.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Unidad / Ruta asignada</label>
                <select 
                  value={nuevaRuta}
                  onChange={(e) => setNuevaRuta(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="" disabled>Seleccione...</option>
                  {activeRutas.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-100 flex gap-3 mt-4">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <p className="text-xs text-amber-800 leading-relaxed">
                Al iniciar, se cargará la lista de tiendas activas configuradas con sus precios de venta base. Podrás capturar entregas de mañana, tarde, cambios y extras rápidamente.
              </p>
            </div>

            <button
              onClick={() => onIniciarReparto(nuevaFecha, nuevoRepartidor, nuevaRuta)}
              disabled={tiendas.length === 0}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all duration-200 active:scale-[0.98] disabled:opacity-50 mt-2 cursor-pointer text-sm"
              id="btn-iniciar-reparto"
            >
              <Play className="w-4 h-4 fill-white" />
              Comenzar Reparto de Hoy
            </button>
            {tiendas.length === 0 && (
              <p className="text-center text-xs text-rose-500 mt-1">⚠️ Debes registrar al menos una tienda primero en la pestaña "Tiendas"</p>
            )}
          </div>
        </motion.div>
      ) : (
        /* 2. ACTIVE REPARTO DIGITAL SHEET (HOJA DE TRABAJO INTELIGENTE) */
        <div className="space-y-4">
          
          {/* HEADER DEL REPARTO */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5" id="encabezado-reparto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${repartoActual.completado ? 'bg-gray-400 animate-pulse' : 'bg-emerald-500 animate-pulse'}`}></span>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">REPARTO EN CURSO</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
                    {repartoActual.ruta}
                  </h2>
                  <span className="text-sm font-medium text-gray-400">|</span>
                  <span className="text-sm text-gray-600 font-medium">{repartoActual.fecha}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <User className="w-3.5 h-3.5 text-gray-400" />
                  <span>Repartidor: <strong className="text-gray-700 font-semibold">{repartoActual.repartidor}</strong></span>
                </div>
              </div>

              {/* DÍA TOTALS QUICK BADGE */}
              <div className="flex gap-4">
                <div className="bg-emerald-50 text-emerald-800 border border-emerald-100/50 rounded-xl px-4 py-2 text-right">
                  <div className="text-2xl font-black">${repartoActual.totalVentaPesos.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Total Venta Día</div>
                </div>
                <div className="bg-blue-50 text-blue-800 border border-blue-100/50 rounded-xl px-4 py-2 text-right">
                  <div className="text-2xl font-black">{repartoActual.totalGeneralKg} <span className="text-xs font-medium">kg</span></div>
                  <div className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Total Kg Entregados</div>
                </div>
              </div>
            </div>
          </div>

          {/* TARJETA DE RESUMEN EN TIEMPO REAL */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-5 transition-colors space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-slate-800">
              <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg">
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-pulse" />
              </div>
              <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest">Resumen del Día (Tiempo Real)</h3>
            </div>
            
            {/* Primary KPI Indicators */}
            <div className="grid grid-cols-2 gap-4 divide-x divide-gray-100 dark:divide-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-xl shrink-0">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider block">Kilos Totales</span>
                  <div className="text-base sm:text-lg font-black text-gray-900 dark:text-slate-100 font-mono mt-0.5">
                    {repartoActual.totalGeneralKg.toFixed(1)} <span className="text-xs font-semibold text-gray-500">kg</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 pl-4">
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider block">Tiendas Visitadas</span>
                  <div className="text-base sm:text-lg font-black text-gray-900 dark:text-slate-100 font-mono mt-0.5">
                    {tiendasVisitadas} <span className="text-xs font-semibold text-gray-500">/ {totalTiendas}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Product categories grid */}
            <div className="pt-2">
              <span className="text-[9px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider block mb-2">Desglose de Productos Vendidos:</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                
                {/* Tortilla Normal */}
                <div className="bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800/80 rounded-xl p-2.5 text-center">
                  <div className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-tight">Tortilla Normal</div>
                  <div className="text-sm font-black text-slate-800 dark:text-slate-200 mt-1 font-mono">
                    {sumTotalesProductos.totalKgTortillaNormal.toFixed(1)} <span className="text-[10px] font-medium text-gray-500">kg</span>
                  </div>
                </div>

                {/* Medio Kilo (0.5 kg) */}
                <div className="bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800/80 rounded-xl p-2.5 text-center">
                  <div className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-tight">½ Kg (Pqts)</div>
                  <div className="text-sm font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
                    {sumTotalesProductos.totalMediosKilosPq} <span className="text-[10px] font-medium text-gray-500">pq</span>
                  </div>
                </div>

                {/* Frijol */}
                <div className="bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800/80 rounded-xl p-2.5 text-center">
                  <div className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-tight">Frijol Bolsa</div>
                  <div className="text-sm font-black text-amber-600 dark:text-amber-400 mt-1 font-mono">
                    {sumTotalesProductos.totalFrijolBolsas} <span className="text-[10px] font-medium text-gray-500">pz</span>
                  </div>
                </div>

                {/* Totopos */}
                <div className="bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800/80 rounded-xl p-2.5 text-center">
                  <div className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-tight">Totopos</div>
                  <div className="text-sm font-black text-orange-600 dark:text-orange-400 mt-1 font-mono">
                    {sumTotalesProductos.totalTotoposBolsas} <span className="text-[10px] font-medium text-gray-500">pz</span>
                  </div>
                </div>

                {/* Salsas */}
                <div className="bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800/80 rounded-xl p-2.5 text-center">
                  <div className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-tight">Salsas</div>
                  <div className="text-sm font-black text-red-600 dark:text-red-400 mt-1 font-mono">
                    {sumTotalesProductos.totalSalsasPzs} <span className="text-[10px] font-medium text-gray-500">pz</span>
                  </div>
                </div>

                {/* Otros */}
                <div className="bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800/80 rounded-xl p-2.5 text-center">
                  <div className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-tight">Otros (Efe.)</div>
                  <div className="text-sm font-black text-blue-600 dark:text-blue-400 mt-1 font-mono">
                    ${sumTotalesProductos.totalOtrosPesos.toFixed(1)}
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* TABLE CONTROLS & FILTER */}
          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 p-2 shadow-sm">
            <input 
              type="text"
              placeholder="Buscar tienda en reparto..."
              value={filtroNombre}
              onChange={(e) => setFiltroNombre(e.target.value)}
              className="flex-1 bg-gray-50/50 dark:bg-slate-950 text-sm border-0 focus:outline-none focus:ring-0 rounded-lg px-3 py-2 text-gray-700 dark:text-slate-200"
            />
            {filtroNombre && (
              <button 
                onClick={() => setFiltroNombre('')}
                className="text-xs text-gray-400 hover:text-gray-600 px-2"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* TABLA PRINCIPAL - ESTILO BITÁCORA MANUAL */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse" id="tabla-reparto">
                <thead>
                  <tr className="bg-gray-50/70 dark:bg-slate-950/70 border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider select-none">
                    <th className="py-3 px-4 min-w-[150px]">Tienda / Cliente</th>
                    <th className="py-3 px-3 text-center min-w-[70px]">Kg Mañ.</th>
                    <th className="py-3 px-3 text-center min-w-[70px]">Kg Tar.</th>
                    <th className="py-3 px-3 text-center min-w-[70px]">½ Kg (Pq)</th>
                    <th className="py-3 px-3 text-center min-w-[70px]">Camb.</th>
                    <th className="py-3 px-3 text-center min-w-[65px]">Frij.</th>
                    <th className="py-3 px-3 text-center min-w-[65px]">Totop.</th>
                    <th className="py-3 px-3 text-center min-w-[65px]">Salsa</th>
                    <th className="py-3 px-3 text-center min-w-[70px]">Otros</th>
                    <th className="py-3 px-3 text-center min-w-[85px]">Total Kg</th>
                    <th className="py-3 px-3 text-right min-w-[95px]">Venta</th>
                    <th className="py-3 px-3 text-right min-w-[95px]">Pago</th>
                    <th className="py-3 px-4 text-center min-w-[95px]">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-sm">
                  {filteredFilas.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="py-8 text-center text-gray-400 dark:text-slate-500 text-xs font-medium dark:bg-slate-900">
                        No hay tiendas registradas que coincidan con el filtro
                      </td>
                    </tr>
                  ) : (
                    filteredFilas.map((fila) => {
                      const { kgNetos, totalVenta, deudor, estado } = calcularTotalesFila(
                        fila, 
                        config.precioFrijolDefault, 
                        config.precioTotoposDefault, 
                        config.precioSalsasDefault
                      );
                      
                      return (
                        <tr 
                          key={fila.tiendaId} 
                          onClick={() => handleFilaClick(fila)}
                          className="hover:bg-gray-50/50 dark:hover:bg-slate-850/40 cursor-pointer transition-all duration-150 group dark:bg-slate-900 border-b border-gray-100/50 dark:border-slate-800"
                        >
                          {/* TIENDA NOMBRE */}
                          <td className="py-4 px-4 font-semibold text-gray-900 dark:text-slate-100 leading-tight">
                            <div className="flex items-center gap-1.5">
                              <span className="group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{fila.tiendaNombre}</span>
                              <ChevronRight className="w-3.5 h-3.5 text-gray-300 dark:text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <div className="flex flex-col gap-1 mt-0.5">
                              <span className="text-[10px] text-gray-400 dark:text-slate-500 font-normal">${fila.precioBaseHistorico}/kg base</span>
                              
                              {/* INDICADOR DE SINCRONIZACIÓN */}
                              <div className="flex items-center">
                                {!(fila.kgManana > 0 || fila.kgTarde > 0 || (fila.mediosKilos || 0) > 0 || fila.cambios > 0 || fila.frijol > 0 || fila.otros > 0) ? (
                                  <span className="inline-flex items-center gap-1.5 text-[9px] font-medium text-gray-400 dark:text-slate-500 bg-gray-50 dark:bg-slate-950 px-1.5 py-0.5 rounded-md border border-gray-100 dark:border-slate-800">
                                    <span className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-slate-700"></span>
                                    <span>Pendiente de visita</span>
                                  </span>
                                ) : user?.isGuest ? (
                                  <span className="inline-flex items-center gap-1.5 text-[9px] font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20 px-1.5 py-0.5 rounded-md border border-blue-100/40 dark:border-blue-900/20">
                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                                    <span>Guardado Local (Invitado)</span>
                                  </span>
                                ) : isOnline ? (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-1.5 py-0.5 rounded-md border border-emerald-100/40 dark:border-emerald-900/20">
                                    <Cloud className="w-3 h-3 text-emerald-500 shrink-0" />
                                    <span>Respaldado {fila.lastSyncedAt ? `(${new Date(fila.lastSyncedAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })})` : '(Cargado)'}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-1.5 py-0.5 rounded-md border border-amber-100/40 dark:border-amber-900/20">
                                    <CloudOff className="w-3 h-3 text-amber-500 shrink-0" />
                                    <span>Memoria Local (Sin Señal)</span>
                                  </span>
                                )}
                              </div>

                              {/* NOTAS / INCIDENCIAS DE LA TIENDA */}
                              {fila.notas && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 px-1.5 py-0.5 rounded-md border border-amber-100/50 dark:border-amber-900/30 w-fit max-w-[220px] truncate" title={fila.notas}>
                                  <strong>Nota:</strong> {fila.notas}
                                </span>
                              )}
                            </div>
                          </td>
                          
                          {/* KG MAÑANA */}
                          <td className="py-4 px-3 text-center font-mono font-medium text-gray-800 dark:text-slate-200">
                            {fila.kgManana > 0 ? `${fila.kgManana} kg` : <span className="text-gray-300 dark:text-slate-700">—</span>}
                          </td>

                          {/* KG TARDE */}
                          <td className="py-4 px-3 text-center font-mono font-medium text-gray-800 dark:text-slate-200">
                            {fila.kgTarde > 0 ? `${fila.kgTarde} kg` : <span className="text-gray-300 dark:text-slate-700">—</span>}
                          </td>

                          {/* PAQUETES MEDIO KILO */}
                          <td className="py-4 px-3 text-center font-mono font-medium text-emerald-600 dark:text-emerald-400">
                            {fila.mediosKilos && fila.mediosKilos > 0 ? `${fila.mediosKilos} pq` : <span className="text-gray-300 dark:text-slate-700">—</span>}
                          </td>

                          {/* CAMBIOS */}
                          <td className="py-4 px-3 text-center font-mono text-rose-600 dark:text-rose-400 font-medium">
                            {fila.cambios > 0 ? `${fila.cambios} kg` : <span className="text-gray-300 dark:text-slate-700">—</span>}
                          </td>

                          {/* FRIJOL */}
                          <td className="py-4 px-3 text-center font-mono text-amber-700 dark:text-amber-400 font-medium">
                            {fila.frijol > 0 ? `${fila.frijol} pz` : <span className="text-gray-300 dark:text-slate-700">—</span>}
                          </td>

                          {/* TOTOPOS */}
                          <td className="py-4 px-3 text-center font-mono text-orange-600 dark:text-orange-400 font-medium">
                            {fila.totopos && fila.totopos > 0 ? `${fila.totopos} pz` : <span className="text-gray-300 dark:text-slate-700">—</span>}
                          </td>

                          {/* SALSAS */}
                          <td className="py-4 px-3 text-center font-mono text-red-600 dark:text-red-400 font-medium">
                            {fila.salsas && fila.salsas > 0 ? `${fila.salsas} pz` : <span className="text-gray-300 dark:text-slate-700">—</span>}
                          </td>

                          {/* OTROS */}
                          <td className="py-4 px-3 text-center font-mono text-blue-600 dark:text-blue-400 font-medium">
                            {fila.otros > 0 ? `$${fila.otros}` : <span className="text-gray-300 dark:text-slate-700">—</span>}
                          </td>

                          {/* TOTAL NETO KG */}
                          <td className="py-4 px-3 text-center font-mono font-bold text-gray-900 dark:text-slate-100 bg-gray-50/30 dark:bg-slate-900/40">
                            {kgNetos > 0 ? `${kgNetos} kg` : <span className="text-gray-300 dark:text-slate-700">0 kg</span>}
                           {/* TOTAL VENTA MONETARIA */}
                          </td>

                          {/* TOTAL VENTA MONETARIA */}
                          <td className="py-4 px-3 text-right font-mono font-bold text-gray-900 dark:text-slate-100 bg-gray-50/50 dark:bg-slate-900/60">
                            ${totalVenta.toFixed(2)}
                          </td>

                          {/* PAGO CAPTURADO */}
                          <td className={`py-4 px-3 text-right font-mono font-bold ${
                            fila.pago > totalVenta ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                          }`}>
                            ${fila.pago.toFixed(2)}
                            {fila.pago > totalVenta && (
                              <span className="text-[9px] text-rose-500 block font-semibold tracking-tight">Excede saldo</span>
                            )}
                          </td>

                          {/* ESTADO BADGE */}
                          <td className="py-4 px-4 text-center">
                            <span className={`inline-flex items-center justify-center px-2.5 py-1 text-[10px] font-bold rounded-full border ${
                              estado === 'PAGADO' 
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/30' 
                                : estado === 'PARCIAL'
                                ? 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/30'
                                : 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/30'
                            }`}>
                              {estado}
                            </span>
                          </td>

                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* OBSERVACIONES GENERALES */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-2">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              Observaciones del Día
            </h3>
            <textarea 
              placeholder="Anota incidencias aquí (Ej. Juan abonó $50 pesos adicionales, o taquería canceló pedido de la tarde...)"
              value={repartoActual.observaciones}
              onChange={(e) => onActualizarReparto({ ...repartoActual, observaciones: e.target.value })}
              className="w-full bg-gray-50 text-sm border border-gray-200 focus:border-gray-300 focus:outline-none rounded-xl p-3 min-h-[80px]"
            />
          </div>

          {/* RESUMEN INFERIOR FIJO Y BOTÓN DE CIERRE */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row gap-6 md:items-center justify-between">
            <div className="grid grid-cols-3 gap-6 divide-x divide-slate-800 text-center md:text-left flex-1">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Monto de Venta</span>
                <span className="text-xl md:text-2xl font-black text-slate-100">
                  ${repartoActual.totalVentaPesos.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="pl-6">
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block mb-1">Total Cobrado</span>
                <span className="text-xl md:text-2xl font-black text-emerald-400">
                  ${repartoActual.totalCobradoPesos.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="pl-6">
                <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider block mb-1">En Deuda (Crédito)</span>
                <span className="text-xl md:text-2xl font-black text-rose-400">
                  ${repartoActual.totalDeudaPesos.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setShowConfirmClose(true);
              }}
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-6 py-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <Check className="w-5 h-5" />
              Cerrar Reparto del Día
            </button>
          </div>

        </div>
      )}

      {/* 3. HIGH-TOUCH DRAWER/MODAL FOR SINGLE ROW EDITING */}
      <AnimatePresence>
        {tiendaSeleccionada && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            {/* Backdrop click */}
            <div className="absolute inset-0" onClick={() => setTiendaSeleccionada(null)}></div>
            
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className={`bg-white rounded-t-3xl sm:rounded-2xl w-full max-h-[92vh] sm:max-h-auto overflow-y-auto shadow-xl z-10 relative flex flex-col transition-all duration-300 ${modoLectura ? 'sm:max-w-lg md:max-w-xl' : 'sm:max-w-md'}`}
              id="modal-ajuste-tienda"
            >
              {/* Drawer Top Handle (Mobile) */}
              <div className="w-12 h-1 bg-gray-200 rounded-full mx-auto my-3 sm:hidden shrink-0"></div>

              {/* Title & Store Info */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-start justify-between shrink-0">
                <div>
                  <h3 className={`font-bold text-gray-900 transition-all ${modoLectura ? 'text-2xl sm:text-3xl font-black' : 'text-lg'}`}>{tiendaSeleccionada.tiendaNombre}</h3>
                  <div className="flex flex-col gap-1 mt-1">
                    <p className={`text-gray-500 transition-all ${modoLectura ? 'text-sm sm:text-base font-semibold' : 'text-xs'}`}>Ajuste de entrega y cobro</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isOnline ? (
                        <span className={`inline-flex items-center gap-1 font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-100/50 transition-all ${modoLectura ? 'text-[11px] px-2 py-1' : 'text-[9px]'}`}>
                          <Cloud className={iconSizeSmallClass} />
                          <span>CONEXIÓN ACTIVA (NUBE)</span>
                        </span>
                      ) : (
                        <span className={`inline-flex items-center gap-1 font-extrabold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-100/50 transition-all ${modoLectura ? 'text-[11px] px-2 py-1' : 'text-[9px]'}`}>
                          <CloudOff className={iconSizeSmallClass} />
                          <span>SIN CONEXIÓN (LOCAL)</span>
                        </span>
                      )}
                      {tiendaSeleccionada.lastSyncedAt && (
                        <span className={`text-gray-400 font-mono font-bold transition-all ${modoLectura ? 'text-[11px]' : 'text-[9px]'}`}>
                          Sinc: {new Date(tiendaSeleccionada.lastSyncedAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className={`bg-gray-50 text-gray-500 rounded-md font-semibold self-end transition-all ${modoLectura ? 'text-base px-3 py-1.5' : 'text-xs px-2.5 py-1'}`}>
                    ${tiendaSeleccionada.precioBaseHistorico}/kg
                  </div>
                  {/* MODULO TOGGLE MODO LECTURA */}
                  <button
                    type="button"
                    onClick={toggleModoLectura}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold transition-all border shrink-0 cursor-pointer ${
                      modoLectura
                        ? 'bg-amber-500 border-amber-500 text-white shadow-md animate-pulse'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 shadow-xs'
                    }`}
                  >
                    {modoLectura ? <Sun className="w-3.5 h-3.5" /> : <Glasses className="w-3.5 h-3.5" />}
                    <span>Modo Lectura: {modoLectura ? 'SÍ' : 'NO'}</span>
                  </button>
                </div>
              </div>

              {/* Touch Body */}
              <div className={`p-6 overflow-y-auto flex-1 ${modoLectura ? 'space-y-8' : 'space-y-6'}`}>
                
                {/* A. KG MAÑANA */}
                <div className={modoLectura ? "space-y-3" : "space-y-2"}>
                  <div className="flex justify-between items-center">
                    <span className={textLabelClass}>Kg Mañana (Tortilla)</span>
                    <span className={textValueClass}>{tiendaSeleccionada.kgManana} kg</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgManana: Math.max(0, prev.kgManana - 5) } : null); }}
                      className={`bg-gray-50 hover:bg-gray-100 text-gray-700 font-bold border border-gray-100 flex items-center justify-center gap-0.5 ${btnGridClass}`}
                    >
                      <Minus className={iconSizeSmallClass} />5
                    </button>
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgManana: Math.max(0, prev.kgManana - 1) } : null); }}
                      className={`bg-gray-50 hover:bg-gray-100 text-gray-700 font-bold border border-gray-100 flex items-center justify-center ${btnGridClass}`}
                    >
                      <Minus className={iconSizeClass} />
                    </button>
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgManana: prev.kgManana + 1 } : null); }}
                      className={`bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-100/50 flex items-center justify-center ${btnGridClass}`}
                    >
                      <Plus className={iconSizeClass} />
                    </button>
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgManana: prev.kgManana + 5 } : null); }}
                      className={`bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-100/50 flex items-center justify-center gap-0.5 ${btnGridClass}`}
                    >
                      <Plus className={iconSizeSmallClass} />5
                    </button>
                  </div>
                  {/* Manual input override */}
                  <div className="flex gap-2">
                    <input 
                      type="number"
                      step="any"
                      value={tiendaSeleccionada.kgManana || ''}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setTiendaSeleccionada(prev => prev ? { ...prev, kgManana: isNaN(v) ? 0 : v } : null);
                      }}
                      placeholder="Otro pesaje manual..."
                      className={inputClass}
                    />
                    <div className="flex gap-1 shrink-0 items-center">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgManana: (prev.kgManana || 0) + 1 } : null); }}
                        className={btnHelperClass}
                      >
                        +1
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgManana: (prev.kgManana || 0) + 5 } : null); }}
                        className={btnHelperClass}
                      >
                        +5
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgManana: (prev.kgManana || 0) + 10 } : null); }}
                        className={btnHelperClass}
                      >
                        +10
                      </button>

                      {/* Paquete Medio Kilo */}
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, mediosKilos: (prev.mediosKilos || 0) + 1 } : null); }}
                        className={btnMedioKiloClass}
                        title="Añadir paquete de medio kilo"
                      >
                        +1 Paq ½ kg ({tiendaSeleccionada.mediosKilos || 0})
                      </button>
                      {(tiendaSeleccionada.mediosKilos || 0) > 0 && (
                        <button 
                          type="button"
                          onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, mediosKilos: Math.max(0, (prev.mediosKilos || 0) - 1) } : null); }}
                          className={btnMedioKiloMinusClass}
                          title="Restar paquete de medio kilo"
                        >
                          -1
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* B. KG TARDE */}
                <div className={modoLectura ? "space-y-3" : "space-y-2"}>
                  <div className="flex justify-between items-center">
                    <span className={textLabelClass}>Kg Tarde (Tortilla)</span>
                    <span className={textValueClass}>{tiendaSeleccionada.kgTarde} kg</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgTarde: Math.max(0, prev.kgTarde - 5) } : null); }}
                      className={`bg-gray-50 hover:bg-gray-100 text-gray-700 font-bold border border-gray-100 flex items-center justify-center gap-0.5 ${btnGridClass}`}
                    >
                      <Minus className={iconSizeSmallClass} />5
                    </button>
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgTarde: Math.max(0, prev.kgTarde - 1) } : null); }}
                      className={`bg-gray-50 hover:bg-gray-100 text-gray-700 font-bold border border-gray-100 flex items-center justify-center ${btnGridClass}`}
                    >
                      <Minus className={iconSizeClass} />
                    </button>
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgTarde: prev.kgTarde + 1 } : null); }}
                      className={`bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-100/50 flex items-center justify-center ${btnGridClass}`}
                    >
                      <Plus className={iconSizeClass} />
                    </button>
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgTarde: prev.kgTarde + 5 } : null); }}
                      className={`bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-100/50 flex items-center justify-center gap-0.5 ${btnGridClass}`}
                    >
                      <Plus className={iconSizeSmallClass} />5
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input 
                      type="number"
                      step="any"
                      value={tiendaSeleccionada.kgTarde || ''}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setTiendaSeleccionada(prev => prev ? { ...prev, kgTarde: isNaN(v) ? 0 : v } : null);
                      }}
                      placeholder="Otro pesaje manual..."
                      className={inputClass}
                    />
                    <div className="flex gap-1 shrink-0 items-center">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgTarde: (prev.kgTarde || 0) + 1 } : null); }}
                        className={btnHelperClass}
                      >
                        +1
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgTarde: (prev.kgTarde || 0) + 5 } : null); }}
                        className={btnHelperClass}
                      >
                        +5
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, kgTarde: (prev.kgTarde || 0) + 10 } : null); }}
                        className={btnHelperClass}
                      >
                        +10
                      </button>

                      {/* Paquete Medio Kilo */}
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, mediosKilos: (prev.mediosKilos || 0) + 1 } : null); }}
                        className={btnMedioKiloClass}
                        title="Añadir paquete de medio kilo"
                      >
                        +1 Paq ½ kg ({tiendaSeleccionada.mediosKilos || 0})
                      </button>
                      {(tiendaSeleccionada.mediosKilos || 0) > 0 && (
                        <button 
                          type="button"
                          onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, mediosKilos: Math.max(0, (prev.mediosKilos || 0) - 1) } : null); }}
                          className={btnMedioKiloMinusClass}
                          title="Restar paquete de medio kilo"
                        >
                          -1
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* C. CAMBIOS / MERMA */}
                <div className={modoLectura ? "space-y-3" : "space-y-2"}>
                  <div className="flex justify-between items-center">
                    <span className={textLabelRoseClass}>Cambios / Merma (Kg)</span>
                    <span className={textValueRoseClass}>{tiendaSeleccionada.cambios} kg</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, cambios: Math.max(0, prev.cambios - 5) } : null); }}
                      className={`bg-gray-50 hover:bg-gray-100 text-gray-700 font-bold border border-gray-100 flex items-center justify-center ${btnGridClass}`}
                    >
                      -5
                    </button>
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, cambios: Math.max(0, prev.cambios - 1) } : null); }}
                      className={`bg-gray-50 hover:bg-gray-100 text-gray-700 font-bold border border-gray-100 flex items-center justify-center ${btnGridClass}`}
                    >
                      -1
                    </button>
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, cambios: prev.cambios + 1 } : null); }}
                      className={`bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold border border-rose-100 flex items-center justify-center ${btnGridClass}`}
                    >
                      +1
                    </button>
                    <button 
                      onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, cambios: prev.cambios + 5 } : null); }}
                      className={`bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold border border-rose-100 flex items-center justify-center ${btnGridClass}`}
                    >
                      +5
                    </button>
                  </div>
                </div>

                <div className={modoLectura ? "grid grid-cols-2 gap-6" : "grid grid-cols-2 gap-4"}>
                  {/* D. SECCION FRIJOL (ENTREGA + MERMA UNIFICADA) */}
                  <div className={frijolContainerClass}>
                    <span className={frijolLabelClass}>
                      Registro de Frijol
                    </span>
                    <div className={modoLectura ? "grid grid-cols-2 gap-6" : "grid grid-cols-2 gap-4"}>
                      {/* Entregado */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className={frijolSubLabelClass}>Entregado</span>
                          <span className={frijolValueClass}>{tiendaSeleccionada.frijol} pz</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button 
                            type="button"
                            onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, frijol: Math.max(0, prev.frijol - 1) } : null); }}
                            className={frijolBtnClass}
                          >
                            -
                          </button>
                          <input 
                            type="number"
                            value={tiendaSeleccionada.frijol || 0}
                            onChange={(e) => {
                              const v = parseInt(e.target.value);
                              setTiendaSeleccionada(prev => prev ? { ...prev, frijol: isNaN(v) ? 0 : v } : null);
                            }}
                            className={frijolInputClass}
                          />
                          <button 
                            type="button"
                            onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, frijol: prev.frijol + 1 } : null); }}
                            className={frijolBtnPlusClass}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Merma Frijol */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className={frijolSubLabelRoseClass}>Merma / Devuelto</span>
                          <span className={frijolValueRoseClass}>{tiendaSeleccionada.mermaFrijol || 0} pz</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button 
                            type="button"
                            onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, mermaFrijol: Math.max(0, (prev.mermaFrijol || 0) - 1) } : null); }}
                            className={frijolBtnClass}
                          >
                            -
                          </button>
                          <input 
                            type="number"
                            value={tiendaSeleccionada.mermaFrijol || 0}
                            onChange={(e) => {
                              const v = parseInt(e.target.value);
                              setTiendaSeleccionada(prev => prev ? { ...prev, mermaFrijol: isNaN(v) ? 0 : v } : null);
                            }}
                            className={frijolInputClass}
                          />
                          <button 
                            type="button"
                            onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, mermaFrijol: (prev.mermaFrijol || 0) + 1 } : null); }}
                            className={mermaBtnPlusClass}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* TOTOPOS QUANTITY */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className={itemLabelClass}>Totopos (Bolsas)</span>
                      <span className={itemValueClass('text-orange-600 dark:text-orange-400')}>{tiendaSeleccionada.totopos || 0} pz</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, totopos: Math.max(0, (prev.totopos || 0) - 1) } : null); }}
                        className={itemBtnMinusClass}
                      >
                        -
                      </button>
                      <input 
                        type="number"
                        value={tiendaSeleccionada.totopos || 0}
                        onChange={(e) => {
                          const v = parseInt(e.target.value);
                          setTiendaSeleccionada(prev => prev ? { ...prev, totopos: isNaN(v) ? 0 : v } : null);
                        }}
                        className={itemInputClass}
                      />
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, totopos: (prev.totopos || 0) + 1 } : null); }}
                        className={itemBtnPlusClass('bg-orange-50 dark:bg-orange-950/40', 'text-orange-800 dark:text-orange-400', 'border-orange-200 dark:border-orange-900/40')}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* SALSAS QUANTITY */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className={itemLabelClass}>Salsas (Pzs)</span>
                      <span className={itemValueClass('text-red-600 dark:text-red-400')}>{tiendaSeleccionada.salsas || 0} pz</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, salsas: Math.max(0, (prev.salsas || 0) - 1) } : null); }}
                        className={itemBtnMinusClass}
                      >
                        -
                      </button>
                      <input 
                        type="number"
                        value={tiendaSeleccionada.salsas || 0}
                        onChange={(e) => {
                          const v = parseInt(e.target.value);
                          setTiendaSeleccionada(prev => prev ? { ...prev, salsas: isNaN(v) ? 0 : v } : null);
                        }}
                        className={itemInputClass}
                      />
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); setTiendaSeleccionada(prev => prev ? { ...prev, salsas: (prev.salsas || 0) + 1 } : null); }}
                        className={itemBtnPlusClass('bg-red-50 dark:bg-red-950/40', 'text-red-800 dark:text-red-400', 'border-red-200 dark:border-red-900/40')}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* E. OTROS (PESOS) */}
                  <div className="space-y-2 col-span-2">
                    <span className={itemLabelClass}>Otros (Pesos $)</span>
                    <div className="relative">
                      <span className={otrosSignClass}>$</span>
                      <input 
                        type="number"
                        value={tiendaSeleccionada.otros || ''}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          setTiendaSeleccionada(prev => prev ? { ...prev, otros: isNaN(v) ? 0 : v } : null);
                        }}
                        placeholder="Monto"
                        className={otrosInputClass}
                      />
                    </div>
                  </div>
                </div>

                {/* NOTAS / INCIDENCIAS DE LA TIENDA */}
                <div className={notasContainerClass}>
                  <label className={notasLabelClass}>Notas / Incidencias de Entrega</label>
                  <textarea
                    rows={modoLectura ? 3 : 2}
                    value={tiendaSeleccionada.notas || ''}
                    onChange={(e) => {
                      const v = e.target.value;
                      setTiendaSeleccionada(prev => prev ? { ...prev, notas: v } : null);
                    }}
                    placeholder="Ej. 'Tienda cerrada', 'Pedir cambio', 'Entregado en puerta trasera'..."
                    className={notasTextareaClass}
                  />
                  {/* Sugerencias rápidas */}
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {['Tienda cerrada', 'Pedir cambio', 'Dejó pendiente', 'Entregado tarde'].map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => {
                          setTiendaSeleccionada(prev => {
                            if (!prev) return null;
                            const notaActual = prev.notas ? prev.notas.trim() : '';
                            const nuevaNota = notaActual ? `${notaActual}, ${sug}` : sug;
                            return { ...prev, notas: nuevaNota };
                          });
                        }}
                        className={notasSurgClass}
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>

                {/* F. DINERO Y COBRO (AUTO VS MANUAL) */}
                <div className={paymentContainerClass}>
                  <div className={paymentTitleClass}>
                    <span>Monto Venta de Hoy:</span>
                    <span className={paymentTitleValueClass}>
                      ${calcularTotalesFila(tiendaSeleccionada, config.precioFrijolDefault).totalVenta.toFixed(2)}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center">
                      <label className={textLabelClass}>Pago Recibido</label>
                      <span className={`font-mono font-black transition-all ${modoLectura ? 'text-2xl text-emerald-600' : 'text-xs font-semibold text-emerald-600'}`}>${tiendaSeleccionada.pago.toFixed(2)}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button 
                        onClick={setPagoCompleto}
                        className={paymentBtnCobradoClass}
                      >
                        <Check className={iconSizeClass} /> Cobrado Completo
                      </button>
                      <button 
                        onClick={setPagoCero}
                        className={paymentBtnDebeClass}
                      >
                        <AlertCircle className={iconSizeClass} /> Pendiente (Debe)
                      </button>
                    </div>

                    <div className="relative mt-2">
                      <span className={`${paymentInputSignClass} ${esPagoExcesivo ? 'text-rose-500' : 'text-emerald-600'}`}>$</span>
                      <input 
                        type="number"
                        step="any"
                        value={tiendaSeleccionada.pago === 0 ? '' : tiendaSeleccionada.pago}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          setTiendaSeleccionada(prev => prev ? { 
                            ...prev, 
                            pago: isNaN(v) ? 0 : v,
                            pagoManual: true 
                          } : null);
                        }}
                        placeholder="Monto pago parcial o manual..."
                        className={paymentInputClass}
                      />
                      {esPagoExcesivo && (
                        <p className={`font-semibold text-rose-600 mt-2 flex items-center gap-1.5 ${modoLectura ? 'text-sm' : 'text-xs'}`}>
                          <AlertCircle className={iconSizeClass} />
                          El pago no puede ser mayor al saldo pendiente de la venta (${ventaTotalModal.toFixed(2)})
                        </p>
                      )}
                    </div>
                  </div>
                </div>

              </div>

              {/* Drawer Footer Actions */}
              <div className={`bg-gray-50 border-t border-gray-100 grid grid-cols-2 gap-4 shrink-0 ${modoLectura ? 'p-6' : 'p-4'}`}>
                <button
                  onClick={() => setTiendaSeleccionada(null)}
                  className={footerBtnCancelClass}
                >
                  Cancelar
                </button>
                <button
                  onClick={guardarAjustesTienda}
                  className={footerBtnSaveClass}
                >
                  <Save className={iconSizeClass} /> Guardar Fila
                </button>
              </div>

            </motion.div>
          </div>
        )}

        {showConfirmClose && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            {/* Backdrop click */}
            <div className="absolute inset-0" onClick={() => setShowConfirmClose(false)}></div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-white rounded-t-3xl sm:rounded-2xl w-full sm:max-w-md max-h-[92vh] overflow-y-auto shadow-xl z-10 relative flex flex-col p-6 text-slate-900"
            >
              <div className="flex items-start gap-3 border-b border-gray-100 pb-4 mb-4">
                <AlertCircle className="w-8 h-8 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-lg font-extrabold tracking-tight text-slate-900">¿Cerrar reparto de hoy?</h3>
                  <p className="text-xs text-gray-500 font-medium">Esta acción archivará el día en el historial y ya no podrá ser editado.</p>
                </div>
              </div>

              <div className="space-y-3.5 bg-slate-50/75 rounded-2xl p-4 border border-slate-100 mb-6 text-sm">
                <div className="flex justify-between items-center pb-2 border-b border-gray-200/50">
                  <span className="text-gray-500 font-medium">Repartidor</span>
                  <span className="font-bold text-slate-800">{repartoActual?.repartidor}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200/50">
                  <span className="text-gray-500 font-medium">Ruta</span>
                  <span className="font-bold text-slate-800">{repartoActual?.ruta}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200/50">
                  <span className="text-gray-500 font-medium">Monto Venta</span>
                  <span className="font-bold text-slate-800">${repartoActual?.totalVentaPesos.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200/50">
                  <span className="text-emerald-600 font-medium">Total Cobrado</span>
                  <span className="font-bold text-emerald-700">${repartoActual?.totalCobradoPesos.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-rose-500 font-medium">En Deuda (Crédito)</span>
                  <span className="font-bold text-rose-600">${repartoActual?.totalDeudaPesos.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setShowConfirmClose(false)}
                  className="bg-white border border-gray-200 text-gray-700 font-semibold py-3 px-4 rounded-xl text-sm hover:bg-gray-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    setShowConfirmClose(false);
                    onCerrarReparto();
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Sí, Cerrar Reparto
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {mostrarCelebracion && (
          <CelebrationOverlay onClose={() => setMostrarCelebracion(false)} />
        )}
      </AnimatePresence>

    </div>
  );
}
