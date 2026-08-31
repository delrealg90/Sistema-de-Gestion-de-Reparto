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
  Sun,
  Trash2,
  AlertTriangle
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
  onCancelarReparto?: () => void;
  onSwitchToExpress?: () => void;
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
  onCancelarReparto,
  onSwitchToExpress,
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
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);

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
    let totalFrijolDevuelto = 0;
    let totalTotoposBolsas = 0;
    let totalSalsasPzs = 0;
    let totalOtrosPesos = 0;

    if (repartoActual) {
      repartoActual.filas.forEach(f => {
        totalKgTortillaNormal += (f.kgManana + f.kgTarde);
        totalMediosKilosPq += (f.mediosKilos || 0);
        totalFrijolBolsas += (f.frijol || 0);
        totalFrijolDevuelto += (f.mermaFrijol || 0);
        totalTotoposBolsas += (f.totopos || 0);
        totalSalsasPzs += (f.salsas || 0);
        totalOtrosPesos += (f.otros || 0);
      });
    }

    return {
      totalKgTortillaNormal,
      totalMediosKilosPq,
      totalFrijolBolsas,
      totalFrijolDevuelto,
      totalFrijolNeto: Math.max(0, totalFrijolBolsas - totalFrijolDevuelto),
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

  // Reading mode & tactile helper styles (optimized for zero latency)
  const textLabelClass = modoLectura
    ? "text-sm sm:text-base font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide"
    : "text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider";

  const textLabelRoseClass = modoLectura
    ? "text-sm sm:text-base font-black text-rose-600 dark:text-rose-400 uppercase tracking-wide"
    : "text-xs font-bold text-rose-500 dark:text-rose-400 uppercase tracking-wider";

  const textValueClass = modoLectura
    ? "text-xl sm:text-2xl font-mono font-black text-slate-900 dark:text-slate-100"
    : "text-sm font-mono font-bold text-slate-900 dark:text-slate-100";

  const textValueRoseClass = modoLectura
    ? "text-xl sm:text-2xl font-mono font-black text-rose-600 dark:text-rose-400"
    : "text-sm font-mono font-bold text-rose-600 dark:text-rose-400";

  const btnGridClass = modoLectura
    ? "py-4 sm:py-5 rounded-2xl text-xl sm:text-2xl font-extrabold flex items-center justify-center gap-1 min-h-[56px] cursor-pointer active:scale-95 transition-transform duration-75 select-none"
    : "py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform duration-75 select-none";

  const inputClass = modoLectura
    ? "flex-1 min-w-0 bg-slate-50 dark:bg-slate-950 border-2 border-slate-300 dark:border-slate-700 rounded-2xl px-5 py-4 text-center font-mono text-xl font-black focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-white"
    : "flex-1 min-w-0 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-center font-mono text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500";

  const btnHelperClass = modoLectura
    ? "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-black px-4 py-3 rounded-2xl text-base flex items-center justify-center min-w-[50px] min-h-[50px] cursor-pointer active:scale-95 transition-transform duration-75 border border-slate-200/80 dark:border-slate-700"
    : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold px-3 py-2 rounded-xl text-xs flex items-center justify-center min-w-[38px] cursor-pointer active:scale-95 transition-transform duration-75 border border-slate-200/80 dark:border-slate-700";

  const btnMedioKiloClass = modoLectura
    ? "bg-teal-600 hover:bg-teal-700 text-white font-black px-4 py-3 rounded-2xl text-sm sm:text-base flex items-center justify-center gap-1.5 min-w-[120px] min-h-[50px] cursor-pointer active:scale-95 transition-transform duration-75 shadow-xs"
    : "bg-teal-600 hover:bg-teal-700 text-white font-bold px-2.5 py-2 rounded-xl text-[11px] flex items-center justify-center gap-1 min-w-[84px] cursor-pointer active:scale-95 transition-transform duration-75 shadow-xs";

  const btnMedioKiloMinusClass = modoLectura
    ? "bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 font-black px-3.5 py-3 rounded-2xl text-base flex items-center justify-center min-w-[50px] min-h-[50px] cursor-pointer active:scale-95 transition-transform duration-75 border border-rose-200/60"
    : "bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 font-bold px-2.5 py-2 rounded-xl text-xs flex items-center justify-center cursor-pointer active:scale-95 transition-transform duration-75 border border-rose-200/60";

  const iconSizeClass = modoLectura ? "w-5 h-5" : "w-3.5 h-3.5";
  const iconSizeSmallClass = modoLectura ? "w-4 h-4" : "w-3 h-3";

  const frijolContainerClass = modoLectura
    ? "space-y-4 p-6 bg-gradient-to-b from-amber-50/90 to-amber-50/40 dark:from-amber-950/30 dark:to-amber-950/10 border-2 border-amber-300 dark:border-amber-800 rounded-3xl col-span-2 shadow-xs"
    : "space-y-3.5 p-4 bg-gradient-to-b from-amber-50/80 to-amber-50/30 dark:from-amber-950/30 dark:to-amber-950/10 border border-amber-200/80 dark:border-amber-900/50 rounded-2xl col-span-2 shadow-xs";

  const frijolLabelClass = modoLectura
    ? "text-base sm:text-lg font-black text-amber-900 dark:text-amber-300 uppercase tracking-wider block"
    : "text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider block";

  const frijolSubLabelClass = modoLectura
    ? "text-xs sm:text-sm font-extrabold text-amber-900 dark:text-amber-300 uppercase"
    : "text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase";

  const frijolSubLabelRoseClass = modoLectura
    ? "text-xs sm:text-sm font-extrabold text-rose-600 dark:text-rose-400 uppercase"
    : "text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase";

  const frijolValueClass = modoLectura
    ? "text-lg sm:text-xl font-mono font-black text-amber-900 dark:text-amber-300"
    : "text-xs font-mono font-bold text-amber-800 dark:text-amber-300";

  const frijolValueRoseClass = modoLectura
    ? "text-lg sm:text-xl font-mono font-black text-rose-600 dark:text-rose-400"
    : "text-xs font-mono font-bold text-rose-600 dark:text-rose-400";

  const frijolBtnClass = modoLectura
    ? "bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center font-black text-2xl text-slate-800 dark:text-slate-200 cursor-pointer active:scale-95 transition-transform"
    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-9 h-9 rounded-lg flex items-center justify-center font-bold text-slate-700 dark:text-slate-300 cursor-pointer active:scale-95 transition-transform";

  const frijolBtnPlusClass = modoLectura
    ? "bg-amber-500 hover:bg-amber-600 text-white w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center font-black text-2xl cursor-pointer active:scale-95 transition-transform shadow-xs"
    : "bg-amber-500 hover:bg-amber-600 text-white w-9 h-9 rounded-lg flex items-center justify-center font-bold cursor-pointer active:scale-95 transition-transform shadow-xs";

  const frijolInputClass = modoLectura
    ? "flex-1 text-center bg-white dark:bg-slate-950 font-mono text-lg sm:text-xl font-black rounded-2xl h-12 sm:h-14 border-2 border-amber-200 dark:border-amber-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
    : "flex-1 text-center bg-white dark:bg-slate-950 font-mono text-sm font-bold rounded-lg h-9 border border-amber-200/80 dark:border-amber-800/60 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-amber-500";

  const mermaBtnPlusClass = modoLectura
    ? "bg-rose-500 hover:bg-rose-600 text-white w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center font-black text-2xl cursor-pointer active:scale-95 transition-transform shadow-xs"
    : "bg-rose-500 hover:bg-rose-600 text-white w-9 h-9 rounded-lg flex items-center justify-center font-bold cursor-pointer active:scale-95 transition-transform shadow-xs";

  const itemLabelClass = modoLectura
    ? "text-xs sm:text-sm font-extrabold text-slate-600 dark:text-slate-300 uppercase"
    : "text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase";

  const itemValueClass = (color: string) => modoLectura
    ? `text-sm sm:text-base font-mono font-black ${color}`
    : `text-xs font-mono font-bold ${color}`;

  const itemBtnMinusClass = modoLectura
    ? "bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center font-black text-2xl text-slate-800 dark:text-slate-300 cursor-pointer active:scale-95 transition-transform"
    : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-9 h-9 rounded-lg flex items-center justify-center font-bold text-slate-700 dark:text-slate-300 cursor-pointer active:scale-95 transition-transform";

  const itemInputClass = modoLectura
    ? "flex-1 text-center bg-slate-50 dark:bg-slate-950 font-mono text-lg sm:text-xl font-black rounded-2xl h-12 sm:h-14 border-2 border-slate-300 dark:border-slate-700 focus:outline-none"
    : "flex-1 text-center bg-slate-50 dark:bg-slate-950 font-mono text-sm font-bold rounded-lg h-9 border border-slate-200 dark:border-slate-800 dark:text-slate-100 focus:outline-none";

  const itemBtnPlusClass = (bg: string, text: string, border: string) => modoLectura
    ? `${bg} ${text} ${border} border-2 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center font-black text-2xl cursor-pointer active:scale-95 transition-transform shadow-xs`
    : `${bg} ${text} ${border} w-9 h-9 rounded-lg flex items-center justify-center font-bold cursor-pointer active:scale-95 transition-transform shadow-xs`;

  const otrosInputClass = modoLectura
    ? "w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-300 dark:border-slate-700 rounded-2xl pl-10 pr-4 py-3.5 font-mono text-lg font-black dark:text-slate-200 focus:outline-none"
    : "w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-7 pr-3 py-2 font-mono text-xs dark:text-slate-200 h-9 focus:outline-none focus:ring-1 focus:ring-emerald-500";

  const otrosSignClass = modoLectura
    ? "absolute left-4 top-3 text-slate-500 dark:text-slate-400 text-lg font-black"
    : "absolute left-3 top-2 text-slate-400 dark:text-slate-500 text-xs font-bold";

  const notasContainerClass = modoLectura
    ? "space-y-3 bg-slate-50 dark:bg-slate-900/40 p-5 rounded-3xl border-2 border-slate-200 dark:border-slate-800"
    : "space-y-2 bg-slate-50 dark:bg-slate-900/40 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800";

  const notasLabelClass = modoLectura
    ? "text-sm sm:text-base font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide block"
    : "text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block";

  const notasTextareaClass = modoLectura
    ? "w-full bg-white dark:bg-slate-950 border-2 border-slate-300 dark:border-slate-700 rounded-2xl px-5 py-3 text-base sm:text-lg text-slate-800 dark:text-slate-100 focus:outline-none"
    : "w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500";

  const notasSurgClass = modoLectura
    ? "text-xs sm:text-sm bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 font-bold cursor-pointer select-none active:scale-95 transition-transform"
    : "text-[10px] bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-1 rounded-md border border-slate-200/60 dark:border-slate-700 cursor-pointer select-none active:scale-95 transition-transform";

  const paymentContainerClass = modoLectura
    ? "bg-slate-50 dark:bg-slate-950/60 rounded-3xl p-6 space-y-5 border-2 border-slate-200 dark:border-slate-800 shadow-xs"
    : "bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-4 space-y-4 border border-slate-200/80 dark:border-slate-800 shadow-xs";

  const paymentTitleClass = modoLectura
    ? "flex justify-between items-center text-base sm:text-lg font-black text-slate-700 dark:text-slate-300"
    : "flex justify-between items-center text-sm font-bold text-slate-700 dark:text-slate-300";

  const paymentTitleValueClass = modoLectura
    ? "font-mono text-2xl sm:text-3xl font-black text-slate-950 dark:text-white"
    : "font-mono text-lg font-black text-slate-900 dark:text-white";

  const paymentBtnCobradoClass = modoLectura
    ? "bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 sm:py-5 rounded-2xl flex items-center justify-center gap-2 shadow-md text-base active:scale-95 cursor-pointer transition-colors select-none"
    : "bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-xs text-xs active:scale-95 cursor-pointer transition-colors select-none";

  const paymentBtnDebeClass = modoLectura
    ? "bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/80 font-black py-4 sm:py-5 rounded-2xl flex items-center justify-center gap-2 text-base active:scale-95 cursor-pointer transition-colors select-none"
    : "bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/80 font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs active:scale-95 cursor-pointer transition-colors select-none";

  const paymentInputSignClass = modoLectura
    ? "absolute left-5 top-4 text-xl font-black"
    : "absolute left-3.5 top-3 text-sm font-bold";

  const paymentInputClass = modoLectura
    ? `w-full bg-white dark:bg-slate-900 border-2 focus:outline-none rounded-2xl pl-10 pr-5 py-3.5 font-mono text-lg sm:text-xl font-black ${
        esPagoExcesivo 
          ? 'border-rose-500 focus:border-rose-600 text-rose-700 bg-rose-50/50' 
          : 'border-slate-300 dark:border-slate-700 focus:border-emerald-500 text-emerald-700 dark:text-emerald-400'
      }`
    : `w-full bg-white dark:bg-slate-900 border focus:outline-none rounded-xl pl-8 pr-4 py-2.5 font-mono text-sm font-bold ${
        esPagoExcesivo 
          ? 'border-rose-500 focus:border-rose-600 text-rose-700 bg-rose-50/50' 
          : 'border-slate-200 dark:border-slate-700 focus:border-emerald-500 text-emerald-700 dark:text-emerald-400'
      }`;

  const footerBtnCancelClass = modoLectura
    ? "bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-extrabold py-3.5 sm:py-4 px-6 rounded-2xl text-base hover:bg-slate-100 cursor-pointer active:scale-[0.98] transition-transform"
    : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-2.5 px-4 rounded-xl text-sm hover:bg-slate-100 cursor-pointer active:scale-[0.98] transition-transform";

  const footerBtnSaveClass = modoLectura
    ? "bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 sm:py-4 px-6 rounded-2xl text-base sm:text-lg flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-transform cursor-pointer"
    : "bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform cursor-pointer";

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
          updates.mediosKilos !== undefined ||
          updates.cambios !== undefined || 
          updates.kgMasa !== undefined ||
          updates.frijol !== undefined || 
          updates.mermaFrijol !== undefined ||
          updates.totopos !== undefined || 
          updates.salsas !== undefined || 
          updates.otros !== undefined
        )) {
          const { totalVenta } = calcularTotalesFila(filaActualizada, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault, config.precioMasaDefault);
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

    onActualizarReparto(calcularTotalesDia(repartoActualizado, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault, config.precioMasaDefault));
  };

  // Immediate state update helper for the modal with real-time auto-pago recalculation
  const updateTiendaField = (updates: Partial<FilaReparto>) => {
    setTiendaSeleccionada(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      if (!updated.pagoManual) {
        const { totalVenta } = calcularTotalesFila(
          updated,
          config.precioFrijolDefault,
          config.precioTotoposDefault,
          config.precioSalsasDefault,
          config.precioMasaDefault
        );
        updated.pago = totalVenta;
      }
      return updated;
    });
  };

  // Open high-touch screen for a specific store row
  const handleFilaClick = (fila: FilaReparto) => {
    if (repartoActual?.completado) return; // Locked when closed
    triggerHaptic(12);
    setTiendaSeleccionada({ ...fila });
  };

  // Safe checks for configuration fields
  const activeRepartidores = config.repartidores.length > 0 ? config.repartidores : ['Juan Carlos'];
  const activeRutas = config.rutas.length > 0 ? config.rutas : ['Ruta General'];

  const filteredFilas = repartoActual 
    ? repartoActual.filas.filter(f => f.tiendaNombre.toLowerCase().includes(filtroNombre.toLowerCase()))
    : [];

  const currentModalIndex = tiendaSeleccionada 
    ? filteredFilas.findIndex(f => f.tiendaId === tiendaSeleccionada.tiendaId) 
    : -1;
  const hasNextModalTienda = currentModalIndex >= 0 && currentModalIndex < filteredFilas.length - 1;
  const hasPrevModalTienda = currentModalIndex > 0;

  // Save the custom drawer adjustments (with option to advance to next store)
  const guardarAjustesTienda = (avanzarSiguiente: boolean = false) => {
    if (!tiendaSeleccionada || !repartoActual) return;
    updateFila(tiendaSeleccionada.tiendaId, {
      kgManana: tiendaSeleccionada.kgManana,
      kgTarde: tiendaSeleccionada.kgTarde,
      mediosKilos: tiendaSeleccionada.mediosKilos ?? 0,
      cambios: tiendaSeleccionada.cambios,
      kgMasa: tiendaSeleccionada.kgMasa ?? 0,
      frijol: tiendaSeleccionada.frijol,
      mermaFrijol: tiendaSeleccionada.mermaFrijol ?? 0,
      totopos: tiendaSeleccionada.totopos ?? 0,
      salsas: tiendaSeleccionada.salsas ?? 0,
      otros: tiendaSeleccionada.otros,
      pago: tiendaSeleccionada.pago,
      pagoManual: tiendaSeleccionada.pagoManual,
      notas: tiendaSeleccionada.notas,
      precioMasaHistorico: tiendaSeleccionada.precioMasaHistorico,
      precioFrijolHistorico: tiendaSeleccionada.precioFrijolHistorico
    });

    if (avanzarSiguiente && hasNextModalTienda) {
      triggerHaptic(20);
      setTiendaSeleccionada({ ...filteredFilas[currentModalIndex + 1] });
      return;
    }

    setTiendaSeleccionada(null);
  };

  // Quick shortcuts for drawer
  const setPagoCompleto = () => {
    if (!tiendaSeleccionada) return;
    triggerHaptic(20);
    const { totalVenta } = calcularTotalesFila(tiendaSeleccionada, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault, config.precioMasaDefault);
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

              {/* DÍA TOTALS QUICK BADGE & SWITCH TO EXPRESS */}
              <div className="flex flex-wrap items-center gap-3">
                {onCancelarReparto && (
                  <button
                    type="button"
                    onClick={() => setShowConfirmCancel(true)}
                    className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-900/50 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    title="Cancelar o descartar el reparto actual en curso"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Descartar Reparto</span>
                  </button>
                )}
                {onSwitchToExpress && (
                  <button
                    type="button"
                    onClick={onSwitchToExpress}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2.5 rounded-xl text-xs font-black shadow-md shadow-emerald-950/20 active:scale-95 transition-transform cursor-pointer"
                    title="Cambiar al Modo Repartidor Express con botones gigantes"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>⚡ Modo Express</span>
                  </button>
                )}
                <div className="flex gap-3">
                  <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-100/50 dark:border-emerald-900/30 rounded-xl px-3.5 py-2 text-right">
                    <div className="text-xl sm:text-2xl font-black">${repartoActual.totalVentaPesos.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Total Venta Día</div>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 border border-blue-100/50 dark:border-blue-900/30 rounded-xl px-3.5 py-2 text-right">
                    <div className="text-xl sm:text-2xl font-black">{repartoActual.totalGeneralKg} <span className="text-xs font-medium">kg</span></div>
                    <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Total Kg Entregados</div>
                  </div>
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
                    {sumTotalesProductos.totalFrijolNeto} <span className="text-[10px] font-medium text-gray-500">pz</span>
                  </div>
                  {sumTotalesProductos.totalFrijolDevuelto > 0 ? (
                    <div className="text-[10px] font-semibold text-rose-500 dark:text-rose-400 mt-0.5">
                      {sumTotalesProductos.totalFrijolBolsas} ent / -{sumTotalesProductos.totalFrijolDevuelto} dev
                    </div>
                  ) : null}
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
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer transition-colors duration-75 select-none group dark:bg-slate-900 border-b border-slate-100/80 dark:border-slate-800"
                        >
                          {/* TIENDA NOMBRE */}
                          <td className="py-4 px-4 font-semibold text-gray-900 dark:text-slate-100 leading-tight">
                            <div className="flex items-center gap-1.5">
                              <span className="group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{fila.tiendaNombre}</span>
                              <ChevronRight className="w-3.5 h-3.5 text-gray-300 dark:text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <div className="flex flex-col gap-1 mt-0.5">
                              <div className="flex items-center gap-1.5 text-[10px] text-gray-400 dark:text-slate-500 font-normal">
                                <span>${fila.precioBaseHistorico}/kg</span>
                                <span>•</span>
                                <span>Frijol: ${(fila.precioFrijolHistorico !== undefined && fila.precioFrijolHistorico > 0 ? fila.precioFrijolHistorico : config.precioFrijolDefault).toFixed(2)}</span>
                              </div>
                              
                              {/* INDICADOR DE SINCRONIZACIÓN */}
                              <div className="flex items-center">
                                {!(fila.kgManana > 0 || fila.kgTarde > 0 || (fila.mediosKilos || 0) > 0 || fila.cambios > 0 || fila.frijol > 0 || fila.otros > 0) ? (
                                  <span className="inline-flex items-center gap-1.5 text-[9px] font-medium text-gray-400 dark:text-slate-500 bg-gray-50 dark:bg-slate-950 px-1.5 py-0.5 rounded-md border border-gray-100 dark:border-slate-800">
                                    <span className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-slate-700"></span>
                                    <span>Pendiente de visita</span>
                                  </span>
                                ) : !isOnline ? (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-1.5 py-0.5 rounded-md border border-amber-100/40 dark:border-amber-900/20">
                                    <CloudOff className="w-3 h-3 text-amber-500 shrink-0" />
                                    <span>Guardado Local (Sin Conexión)</span>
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
                          <td className="py-4 px-3 text-center font-mono font-medium">
                            {fila.frijol > 0 || (fila.mermaFrijol && fila.mermaFrijol > 0) ? (
                              <div className="flex flex-col items-center justify-center">
                                {fila.frijol > 0 && (
                                  <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                                    {fila.frijol} pz
                                  </span>
                                )}
                                {fila.mermaFrijol && fila.mermaFrijol > 0 ? (
                                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-1 py-0.5 rounded border border-rose-200/50 mt-0.5">
                                    -{fila.mermaFrijol} dev
                                  </span>
                                ) : null}
                                {fila.frijol > 0 && fila.mermaFrijol && fila.mermaFrijol > 0 ? (
                                  <span className="text-[9px] text-gray-400 dark:text-slate-500 font-mono mt-0.5">
                                    Net: {Math.max(0, fila.frijol - fila.mermaFrijol)}
                                  </span>
                                ) : null}
                              </div>
                            ) : (
                              <span className="text-gray-300 dark:text-slate-700">—</span>
                            )}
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

            <div className="flex gap-2">
              {onCancelarReparto && (
                <button
                  type="button"
                  onClick={() => setShowConfirmCancel(true)}
                  className="bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-900 font-bold px-4 py-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer text-xs"
                >
                  <Trash2 className="w-4 h-4" />
                  Descartar
                </button>
              )}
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

        </div>
      )}

      {/* 3. HIGH-TOUCH DRAWER/MODAL FOR SINGLE ROW EDITING */}
      <AnimatePresence>
        {tiendaSeleccionada && (
          <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-100">
            {/* Backdrop click */}
            <div className="absolute inset-0" onClick={() => setTiendaSeleccionada(null)}></div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.97, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.12, ease: "easeOut" }}
              className={`bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl w-full max-h-[92vh] sm:max-h-auto overflow-y-auto shadow-2xl z-10 relative flex flex-col will-change-transform ${modoLectura ? 'sm:max-w-xl md:max-w-2xl' : 'sm:max-w-lg'}`}
              id="modal-ajuste-tienda"
            >
              {/* Drawer Top Handle (Mobile) */}
              <div className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto my-2.5 sm:hidden shrink-0"></div>

              {/* Title & Store Info */}
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
                <div>
                  <h3 className={`font-black text-slate-900 dark:text-slate-100 tracking-tight ${modoLectura ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'}`}>
                    {tiendaSeleccionada.tiendaNombre}
                  </h3>
                  <div className="flex flex-col gap-1 mt-1">
                    <p className={`text-slate-500 dark:text-slate-400 font-medium ${modoLectura ? 'text-sm sm:text-base font-semibold' : 'text-xs'}`}>
                      Ajuste de entrega y cobranza
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                      {isOnline ? (
                        <span className={`inline-flex items-center gap-1 font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded-md border border-emerald-200/60 dark:border-emerald-800/40 ${modoLectura ? 'text-[11px] px-2 py-1' : 'text-[9px]'}`}>
                          <Cloud className={iconSizeSmallClass} />
                          <span>EN LÍNEA</span>
                        </span>
                      ) : (
                        <span className={`inline-flex items-center gap-1 font-extrabold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded-md border border-amber-200/60 dark:border-amber-800/40 ${modoLectura ? 'text-[11px] px-2 py-1' : 'text-[9px]'}`}>
                          <CloudOff className={iconSizeSmallClass} />
                          <span>MODO LOCAL</span>
                        </span>
                      )}
                      {tiendaSeleccionada.lastSyncedAt && (
                        <span className={`text-slate-400 dark:text-slate-500 font-mono font-semibold ${modoLectura ? 'text-[11px]' : 'text-[9px]'}`}>
                          Sinc: {new Date(tiendaSeleccionada.lastSyncedAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <div className={`bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg font-bold border border-slate-200 dark:border-slate-700 shadow-2xs ${modoLectura ? 'text-sm px-3 py-1.5' : 'text-xs px-2.5 py-1'}`}>
                      ${tiendaSeleccionada.precioBaseHistorico}/kg
                    </div>
                    <div className={`bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 rounded-lg font-bold border border-amber-200 dark:border-amber-800/60 shadow-2xs ${modoLectura ? 'text-sm px-3 py-1.5' : 'text-xs px-2.5 py-1'}`}>
                      Frijol: ${(tiendaSeleccionada.precioFrijolHistorico !== undefined && tiendaSeleccionada.precioFrijolHistorico > 0 ? tiendaSeleccionada.precioFrijolHistorico : config.precioFrijolDefault).toFixed(2)}/pz
                    </div>
                  </div>

                  {/* MODULO TOGGLE MODO LECTURA */}
                  <button
                    type="button"
                    onClick={toggleModoLectura}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-transform active:scale-95 border shrink-0 cursor-pointer ${
                      modoLectura
                        ? 'bg-amber-500 border-amber-500 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {modoLectura ? <Sun className="w-3.5 h-3.5" /> : <Glasses className="w-3.5 h-3.5" />}
                    <span>Lectura: {modoLectura ? 'SÍ' : 'NO'}</span>
                  </button>
                </div>
              </div>

              {/* Touch Body */}
              <div className={`p-6 overflow-y-auto flex-1 ${modoLectura ? 'space-y-7' : 'space-y-5'}`}>
                
                {/* A. KG MAÑANA */}
                <div className={modoLectura ? "space-y-3" : "space-y-2"}>
                  <div className="flex justify-between items-center">
                    <span className={textLabelClass}>Kg Mañana (Tortilla)</span>
                    <span className={textValueClass}>{tiendaSeleccionada.kgManana} kg</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ kgManana: Math.max(0, (tiendaSeleccionada.kgManana || 0) - 5) }); }}
                      className={`bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold border border-slate-200/80 dark:border-slate-700 ${btnGridClass}`}
                    >
                      <Minus className={iconSizeSmallClass} />5
                    </button>
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ kgManana: Math.max(0, (tiendaSeleccionada.kgManana || 0) - 1) }); }}
                      className={`bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold border border-slate-200/80 dark:border-slate-700 ${btnGridClass}`}
                    >
                      <Minus className={iconSizeClass} />
                    </button>
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ kgManana: (tiendaSeleccionada.kgManana || 0) + 1 }); }}
                      className={`bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-200/60 dark:border-emerald-800/40 ${btnGridClass}`}
                    >
                      <Plus className={iconSizeClass} />
                    </button>
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ kgManana: (tiendaSeleccionada.kgManana || 0) + 5 }); }}
                      className={`bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-200/60 dark:border-emerald-800/40 ${btnGridClass}`}
                    >
                      <Plus className={iconSizeSmallClass} />5
                    </button>
                  </div>
                  {/* Manual input & Quick pills */}
                  <div className="flex gap-2">
                    <input 
                      type="number"
                      step="any"
                      value={tiendaSeleccionada.kgManana || ''}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        updateTiendaField({ kgManana: isNaN(v) ? 0 : Math.max(0, v) });
                      }}
                      placeholder="Otro pesaje manual..."
                      className={inputClass}
                    />
                    <div className="flex gap-1 shrink-0 items-center">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ kgManana: (tiendaSeleccionada.kgManana || 0) + 1 }); }}
                        className={btnHelperClass}
                      >
                        +1
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ kgManana: (tiendaSeleccionada.kgManana || 0) + 5 }); }}
                        className={btnHelperClass}
                      >
                        +5
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ kgManana: (tiendaSeleccionada.kgManana || 0) + 10 }); }}
                        className={btnHelperClass}
                      >
                        +10
                      </button>

                      {/* Paquete Medio Kilo */}
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ mediosKilos: (tiendaSeleccionada.mediosKilos || 0) + 1 }); }}
                        className={btnMedioKiloClass}
                        title="Añadir paquete de medio kilo"
                      >
                        +1 Paq ½ kg ({tiendaSeleccionada.mediosKilos || 0})
                      </button>
                      {(tiendaSeleccionada.mediosKilos || 0) > 0 && (
                        <button 
                          type="button"
                          onClick={() => { triggerHaptic(); updateTiendaField({ mediosKilos: Math.max(0, (tiendaSeleccionada.mediosKilos || 0) - 1) }); }}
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
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ kgTarde: Math.max(0, (tiendaSeleccionada.kgTarde || 0) - 5) }); }}
                      className={`bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold border border-slate-200/80 dark:border-slate-700 ${btnGridClass}`}
                    >
                      <Minus className={iconSizeSmallClass} />5
                    </button>
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ kgTarde: Math.max(0, (tiendaSeleccionada.kgTarde || 0) - 1) }); }}
                      className={`bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold border border-slate-200/80 dark:border-slate-700 ${btnGridClass}`}
                    >
                      <Minus className={iconSizeClass} />
                    </button>
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ kgTarde: (tiendaSeleccionada.kgTarde || 0) + 1 }); }}
                      className={`bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-200/60 dark:border-emerald-800/40 ${btnGridClass}`}
                    >
                      <Plus className={iconSizeClass} />
                    </button>
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ kgTarde: (tiendaSeleccionada.kgTarde || 0) + 5 }); }}
                      className={`bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-200/60 dark:border-emerald-800/40 ${btnGridClass}`}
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
                        updateTiendaField({ kgTarde: isNaN(v) ? 0 : Math.max(0, v) });
                      }}
                      placeholder="Otro pesaje manual..."
                      className={inputClass}
                    />
                    <div className="flex gap-1 shrink-0 items-center">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ kgTarde: (tiendaSeleccionada.kgTarde || 0) + 1 }); }}
                        className={btnHelperClass}
                      >
                        +1
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ kgTarde: (tiendaSeleccionada.kgTarde || 0) + 5 }); }}
                        className={btnHelperClass}
                      >
                        +5
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ kgTarde: (tiendaSeleccionada.kgTarde || 0) + 10 }); }}
                        className={btnHelperClass}
                      >
                        +10
                      </button>

                      {/* Paquete Medio Kilo */}
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ mediosKilos: (tiendaSeleccionada.mediosKilos || 0) + 1 }); }}
                        className={btnMedioKiloClass}
                        title="Añadir paquete de medio kilo"
                      >
                        +1 Paq ½ kg ({tiendaSeleccionada.mediosKilos || 0})
                      </button>
                      {(tiendaSeleccionada.mediosKilos || 0) > 0 && (
                        <button 
                          type="button"
                          onClick={() => { triggerHaptic(); updateTiendaField({ mediosKilos: Math.max(0, (tiendaSeleccionada.mediosKilos || 0) - 1) }); }}
                          className={btnMedioKiloMinusClass}
                          title="Restar paquete de medio kilo"
                        >
                          -1
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* C. CAMBIOS / MERMA DE TORTILLA */}
                <div className={modoLectura ? "space-y-3" : "space-y-2"}>
                  <div className="flex justify-between items-center">
                    <span className={textLabelRoseClass}>Cambios / Merma Tortilla (Kg)</span>
                    <span className={textValueRoseClass}>{tiendaSeleccionada.cambios} kg</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ cambios: Math.max(0, (tiendaSeleccionada.cambios || 0) - 5) }); }}
                      className={`bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold border border-slate-200/80 dark:border-slate-700 ${btnGridClass}`}
                    >
                      -5
                    </button>
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ cambios: Math.max(0, (tiendaSeleccionada.cambios || 0) - 1) }); }}
                      className={`bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold border border-slate-200/80 dark:border-slate-700 ${btnGridClass}`}
                    >
                      -1
                    </button>
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ cambios: (tiendaSeleccionada.cambios || 0) + 1 }); }}
                      className={`bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold border border-rose-200/60 dark:border-rose-800/40 ${btnGridClass}`}
                    >
                      +1
                    </button>
                    <button 
                      type="button"
                      onClick={() => { triggerHaptic(); updateTiendaField({ cambios: (tiendaSeleccionada.cambios || 0) + 5 }); }}
                      className={`bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold border border-rose-200/60 dark:border-rose-800/40 ${btnGridClass}`}
                    >
                      +5
                    </button>
                  </div>
                </div>

                <div className={modoLectura ? "grid grid-cols-1 sm:grid-cols-2 gap-6" : "grid grid-cols-1 sm:grid-cols-2 gap-4"}>
                  {/* SECCION MASA (KG) */}
                  {(() => {
                    const precioMasa = (tiendaSeleccionada.precioMasaHistorico !== undefined && tiendaSeleccionada.precioMasaHistorico > 0
                      ? tiendaSeleccionada.precioMasaHistorico
                      : (config.precioMasaDefault || 18.00));
                    const kgMasa = tiendaSeleccionada.kgMasa || 0;
                    const subtotalMasa = kgMasa * precioMasa;

                    return (
                      <div className="space-y-2 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 rounded-2xl border border-amber-200/60 dark:border-amber-900/40">
                        <div className="flex justify-between items-center">
                          <span className={itemLabelClass}>Masa (Kg)</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded-md font-mono">
                              ${precioMasa.toFixed(2)}/kg
                            </span>
                            <span className={itemValueClass('text-amber-700 dark:text-amber-300')}>{kgMasa} kg</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button 
                            type="button"
                            onClick={() => { triggerHaptic(); updateTiendaField({ kgMasa: Math.max(0, (tiendaSeleccionada.kgMasa || 0) - 1) }); }}
                            className={itemBtnMinusClass}
                          >
                            -1
                          </button>
                          <input 
                            type="number"
                            step="any"
                            value={tiendaSeleccionada.kgMasa || ''}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              updateTiendaField({ kgMasa: isNaN(v) ? 0 : Math.max(0, v) });
                            }}
                            placeholder="0"
                            className={itemInputClass}
                          />
                          <button 
                            type="button"
                            onClick={() => { triggerHaptic(); updateTiendaField({ kgMasa: (tiendaSeleccionada.kgMasa || 0) + 1 }); }}
                            className={itemBtnPlusClass('bg-amber-600 hover:bg-amber-700', 'text-white', 'border-amber-600')}
                          >
                            +1
                          </button>
                          <button 
                            type="button"
                            onClick={() => { triggerHaptic(); updateTiendaField({ kgMasa: (tiendaSeleccionada.kgMasa || 0) + 5 }); }}
                            className="bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 text-xs font-bold px-2.5 py-2 rounded-lg border border-amber-200 cursor-pointer active:scale-95 transition-transform"
                          >
                            +5
                          </button>
                        </div>
                        {kgMasa > 0 && (
                          <div className="flex justify-between items-center text-[11px] font-bold text-amber-800 dark:text-amber-300 pt-1 border-t border-amber-200/50 dark:border-amber-900/30">
                            <span>Subtotal Masa:</span>
                            <span className="font-mono">${subtotalMasa.toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* D. SECCION FRIJOL (ENTREGA + DEVOLUCION UNIFICADA Y PREMIUM) */}
                  {(() => {
                    const precioFrijol = (tiendaSeleccionada.precioFrijolHistorico !== undefined && tiendaSeleccionada.precioFrijolHistorico > 0 
                      ? tiendaSeleccionada.precioFrijolHistorico 
                      : config.precioFrijolDefault);
                    const entregadas = tiendaSeleccionada.frijol || 0;
                    const devueltas = tiendaSeleccionada.mermaFrijol || 0;
                    const netas = Math.max(0, entregadas - devueltas);
                    const subtotalFrijol = netas * precioFrijol;

                    return (
                      <div className={frijolContainerClass}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className={frijolLabelClass}>
                              Registro de Frijol
                            </span>
                          </div>
                          <span className="text-xs font-black text-amber-900 dark:text-amber-200 bg-amber-200/60 dark:bg-amber-900/60 px-2.5 py-0.5 rounded-full font-mono">
                            ${precioFrijol.toFixed(2)}/pz
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                          {/* Entregado */}
                          <div className="bg-white/80 dark:bg-slate-900/70 p-3 rounded-xl border border-amber-200/60 dark:border-amber-900/40 space-y-2">
                            <div className="flex justify-between items-center">
                              <span className={frijolSubLabelClass}>Entregadas</span>
                              <span className={frijolValueClass}>{entregadas} pz</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button 
                                type="button"
                                onClick={() => { triggerHaptic(); updateTiendaField({ frijol: Math.max(0, entregadas - 1) }); }}
                                className={frijolBtnClass}
                              >
                                -
                              </button>
                              <input 
                                type="number"
                                value={entregadas === 0 ? '' : entregadas}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value);
                                  updateTiendaField({ frijol: isNaN(v) ? 0 : Math.max(0, v) });
                                }}
                                placeholder="0"
                                className={frijolInputClass}
                              />
                              <button 
                                type="button"
                                onClick={() => { triggerHaptic(); updateTiendaField({ frijol: entregadas + 1 }); }}
                                className={frijolBtnPlusClass}
                              >
                                +
                              </button>
                              <button 
                                type="button"
                                onClick={() => { triggerHaptic(); updateTiendaField({ frijol: entregadas + 5 }); }}
                                className="bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 text-xs font-black px-2 py-2 rounded-lg border border-amber-300/60 cursor-pointer active:scale-95 transition-transform"
                                title="Sumar 5 bolsas"
                              >
                                +5
                              </button>
                            </div>
                          </div>

                          {/* Merma / Devolución */}
                          <div className="bg-white/80 dark:bg-slate-900/70 p-3 rounded-xl border border-rose-200/60 dark:border-rose-900/40 space-y-2">
                            <div className="flex justify-between items-center">
                              <span className={frijolSubLabelRoseClass}>Devueltas (Merma)</span>
                              <span className={frijolValueRoseClass}>{devueltas} pz</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button 
                                type="button"
                                onClick={() => { triggerHaptic(); updateTiendaField({ mermaFrijol: Math.max(0, devueltas - 1) }); }}
                                className={frijolBtnClass}
                              >
                                -
                              </button>
                              <input 
                                type="number"
                                value={devueltas === 0 ? '' : devueltas}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value);
                                  updateTiendaField({ mermaFrijol: isNaN(v) ? 0 : Math.max(0, v) });
                                }}
                                placeholder="0"
                                className={frijolInputClass}
                              />
                              <button 
                                type="button"
                                onClick={() => { triggerHaptic(); updateTiendaField({ mermaFrijol: devueltas + 1 }); }}
                                className={mermaBtnPlusClass}
                              >
                                +
                              </button>
                              <button 
                                type="button"
                                onClick={() => { triggerHaptic(); updateTiendaField({ mermaFrijol: devueltas + 5 }); }}
                                className="bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 text-xs font-black px-2 py-2 rounded-lg border border-rose-300/60 cursor-pointer active:scale-95 transition-transform"
                                title="Sumar 5 bolsas de merma"
                              >
                                +5
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Frijol Neto Live Feedback */}
                        <div className="pt-2 border-t border-amber-200/60 dark:border-amber-900/40 flex flex-col gap-1.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-amber-950 dark:text-amber-300">
                              Total Neto a Cobrar: <span className="font-mono text-sm font-black">{netas} pz</span>
                            </span>
                            <span className="font-mono font-black text-amber-900 dark:text-amber-200 text-sm">
                              ${subtotalFrijol.toFixed(2)}
                            </span>
                          </div>

                          {devueltas > 0 && (
                            <div className="flex items-center justify-between text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-100/70 dark:bg-rose-950/50 px-2.5 py-1 rounded-lg border border-rose-200/80 dark:border-rose-900/60">
                              <span>✓ Devolución descontada de la venta:</span>
                              <span className="font-mono font-bold">-${(devueltas * precioFrijol).toFixed(2)} ({devueltas} pz)</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* TOTOPOS QUANTITY */}
                  <div className="space-y-2 bg-slate-50/60 dark:bg-slate-950/40 p-3.5 rounded-2xl border border-slate-200/60 dark:border-slate-800">
                    <div className="flex justify-between items-center">
                      <span className={itemLabelClass}>Totopos (Bolsas)</span>
                      <span className={itemValueClass('text-orange-600 dark:text-orange-400')}>{tiendaSeleccionada.totopos || 0} pz</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ totopos: Math.max(0, (tiendaSeleccionada.totopos || 0) - 1) }); }}
                        className={itemBtnMinusClass}
                      >
                        -
                      </button>
                      <input 
                        type="number"
                        value={tiendaSeleccionada.totopos || 0}
                        onChange={(e) => {
                          const v = parseInt(e.target.value);
                          updateTiendaField({ totopos: isNaN(v) ? 0 : Math.max(0, v) });
                        }}
                        className={itemInputClass}
                      />
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ totopos: (tiendaSeleccionada.totopos || 0) + 1 }); }}
                        className={itemBtnPlusClass('bg-orange-500 hover:bg-orange-600', 'text-white', 'border-orange-500')}
                      >
                        +
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ totopos: (tiendaSeleccionada.totopos || 0) + 5 }); }}
                        className="bg-orange-100 hover:bg-orange-200 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 text-xs font-bold px-2.5 py-2 rounded-lg border border-orange-200 cursor-pointer active:scale-95 transition-transform"
                      >
                        +5
                      </button>
                    </div>
                  </div>

                  {/* SALSAS QUANTITY */}
                  <div className="space-y-2 bg-slate-50/60 dark:bg-slate-950/40 p-3.5 rounded-2xl border border-slate-200/60 dark:border-slate-800">
                    <div className="flex justify-between items-center">
                      <span className={itemLabelClass}>Salsas (Pzs)</span>
                      <span className={itemValueClass('text-red-600 dark:text-red-400')}>{tiendaSeleccionada.salsas || 0} pz</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ salsas: Math.max(0, (tiendaSeleccionada.salsas || 0) - 1) }); }}
                        className={itemBtnMinusClass}
                      >
                        -
                      </button>
                      <input 
                        type="number"
                        value={tiendaSeleccionada.salsas || 0}
                        onChange={(e) => {
                          const v = parseInt(e.target.value);
                          updateTiendaField({ salsas: isNaN(v) ? 0 : Math.max(0, v) });
                        }}
                        className={itemInputClass}
                      />
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ salsas: (tiendaSeleccionada.salsas || 0) + 1 }); }}
                        className={itemBtnPlusClass('bg-red-500 hover:bg-red-600', 'text-white', 'border-red-500')}
                      >
                        +
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic(); updateTiendaField({ salsas: (tiendaSeleccionada.salsas || 0) + 5 }); }}
                        className="bg-red-100 hover:bg-red-200 dark:bg-red-950/40 text-red-800 dark:text-red-300 text-xs font-bold px-2.5 py-2 rounded-lg border border-red-200 cursor-pointer active:scale-95 transition-transform"
                      >
                        +5
                      </button>
                    </div>
                  </div>

                  {/* E. OTROS (PESOS) */}
                  <div className="space-y-2 col-span-1 sm:col-span-2">
                    <span className={itemLabelClass}>Otros Conceptos ($ Pesos)</span>
                    <div className="relative">
                      <span className={otrosSignClass}>$</span>
                      <input 
                        type="number"
                        value={tiendaSeleccionada.otros || ''}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          updateTiendaField({ otros: isNaN(v) ? 0 : v });
                        }}
                        placeholder="Monto adicional..."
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
                    placeholder="Ej. 'Tienda cerrada', 'Pedir cambio', 'Frijol devuelto por fecha'..."
                    className={notasTextareaClass}
                  />
                  {/* Sugerencias rápidas */}
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {['Tienda cerrada', 'Pedir cambio', 'Dejó pendiente', 'Devolución de frijol', 'Entregado tarde'].map((sug) => (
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
                      ${ventaTotalModal.toFixed(2)}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className={textLabelClass}>Pago Recibido</label>
                      <span className={`font-mono font-black ${modoLectura ? 'text-2xl text-emerald-600 dark:text-emerald-400' : 'text-sm font-bold text-emerald-600 dark:text-emerald-400'}`}>
                        ${tiendaSeleccionada.pago.toFixed(2)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button 
                        type="button"
                        onClick={setPagoCompleto}
                        className={paymentBtnCobradoClass}
                      >
                        <Check className={iconSizeClass} /> Cobrado Completo (${ventaTotalModal.toFixed(2)})
                      </button>
                      <button 
                        type="button"
                        onClick={setPagoCero}
                        className={paymentBtnDebeClass}
                      >
                        <AlertCircle className={iconSizeClass} /> Pendiente / Debe ($0.00)
                      </button>
                    </div>

                    <div className="relative mt-2">
                      <span className={`${paymentInputSignClass} ${esPagoExcesivo ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>$</span>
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
                        <p className={`font-semibold text-rose-600 dark:text-rose-400 mt-2 flex items-center gap-1.5 ${modoLectura ? 'text-sm' : 'text-xs'}`}>
                          <AlertCircle className={iconSizeClass} />
                          El pago no puede ser mayor al saldo de la venta (${ventaTotalModal.toFixed(2)})
                        </p>
                      )}
                    </div>
                  </div>
                </div>

              </div>

              {/* Drawer Footer Actions */}
              <div className={`bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap sm:flex-nowrap gap-3 shrink-0 ${modoLectura ? 'p-6' : 'p-4'}`}>
                <button
                  type="button"
                  onClick={() => setTiendaSeleccionada(null)}
                  className={`flex-1 ${footerBtnCancelClass}`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => guardarAjustesTienda(false)}
                  className={`flex-1 ${footerBtnSaveClass}`}
                >
                  <Save className={iconSizeClass} /> Guardar Fila
                </button>
                {hasNextModalTienda && (
                  <button
                    type="button"
                    onClick={() => guardarAjustesTienda(true)}
                    className={modoLectura 
                      ? "flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-black py-3.5 sm:py-4 px-6 rounded-2xl text-base sm:text-lg flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-transform cursor-pointer"
                      : "flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 px-4 rounded-xl text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform cursor-pointer"
                    }
                  >
                    <span>Guardar y Siguiente</span>
                    <ChevronRight className={iconSizeClass} />
                  </button>
                )}
              </div>

            </motion.div>
          </div>
        )}

        {showConfirmClose && (
          <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-100">
            {/* Backdrop click */}
            <div className="absolute inset-0" onClick={() => setShowConfirmClose(false)}></div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.97, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.12, ease: "easeOut" }}
              className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-md max-h-[92vh] overflow-y-auto shadow-2xl z-10 relative flex flex-col p-6 text-slate-900 dark:text-slate-100 will-change-transform"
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

        {showConfirmCancel && (
          <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-100">
            <div className="absolute inset-0" onClick={() => setShowConfirmCancel(false)}></div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.97, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.12, ease: "easeOut" }}
              className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-md max-h-[92vh] overflow-y-auto shadow-2xl z-10 relative flex flex-col p-6 text-slate-900 dark:text-slate-100 will-change-transform"
            >
              <div className="flex items-start gap-3 border-b border-rose-100 dark:border-rose-900/40 pb-4 mb-4">
                <AlertTriangle className="w-8 h-8 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">¿Descartar este reparto?</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Esta acción cancelará la captura en curso y limpiará la hoja de trabajo activa.</p>
                </div>
              </div>

              <div className="space-y-2 bg-rose-50/50 dark:bg-rose-950/20 rounded-2xl p-4 border border-rose-100 dark:border-rose-900/30 mb-6 text-xs text-rose-900 dark:text-rose-300">
                <p>Fecha: <strong>{repartoActual?.fecha}</strong></p>
                <p>Ruta: <strong>{repartoActual?.ruta}</strong> | Repartidor: <strong>{repartoActual?.repartidor}</strong></p>
                <p className="font-semibold text-rose-600 dark:text-rose-400 pt-1">
                  Los datos no guardados en el historial de esta jornada se descartarán.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowConfirmCancel(false)}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-3 px-4 rounded-xl text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Continuar Reparto
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowConfirmCancel(false);
                    if (onCancelarReparto) {
                      onCancelarReparto();
                    }
                  }}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Sí, Descartar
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
