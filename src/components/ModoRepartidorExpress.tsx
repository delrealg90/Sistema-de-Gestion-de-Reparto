/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Truck, 
  Store, 
  Check, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft, 
  ArrowRight, 
  ArrowLeft, 
  Plus, 
  Minus, 
  DollarSign, 
  AlertCircle, 
  Sparkles, 
  Cloud, 
  CloudOff, 
  FileText, 
  MapPin, 
  Search, 
  Calendar, 
  User, 
  Save, 
  RotateCcw, 
  ListFilter,
  Play,
  Layers,
  Phone,
  Sun,
  Glasses,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RepartoDia, FilaReparto, ConfigGeneral, Tienda, UserAccount } from '../types';
import { calcularTotalesFila, calcularTotalesDia } from '../utils/storage';

interface ModoRepartidorExpressProps {
  repartoActual: RepartoDia | null;
  config: ConfigGeneral;
  tiendas: Tienda[];
  onIniciarReparto: (fecha: string, repartidor: string, ruta: string) => void;
  onActualizarReparto: (reparto: RepartoDia) => void;
  onCerrarReparto: () => void;
  onCancelarReparto?: () => void;
  onSwitchToSheetView?: () => void;
  isOnline?: boolean;
  user?: UserAccount | null;
}

export default function ModoRepartidorExpress({
  repartoActual,
  config,
  tiendas,
  onIniciarReparto,
  onActualizarReparto,
  onCerrarReparto,
  onCancelarReparto,
  onSwitchToSheetView,
  isOnline = true,
  user
}: ModoRepartidorExpressProps) {
  // Start form states if no active reparto
  const [nuevaFecha, setNuevaFecha] = useState(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [nuevoRepartidor, setNuevoRepartidor] = useState(config.repartidores[0] || '');
  const [nuevaRuta, setNuevaRuta] = useState(config.rutas[0] || '');

  // Active store index in current route
  const [activeStoreIndex, setActiveStoreIndex] = useState<number>(0);
  const [showStoreSelectorModal, setShowStoreSelectorModal] = useState<boolean>(false);
  const [searchStoreQuery, setSearchStoreQuery] = useState<string>('');
  const [showSaveSuccessFlash, setShowSaveSuccessFlash] = useState<boolean>(false);
  const [showConfirmCancel, setShowConfirmCancel] = useState<boolean>(false);

  // Turno selection tab: 'manana' vs 'tarde' vs 'ambos'
  const [activeTurno, setActiveTurno] = useState<'manana' | 'tarde' | 'ambos'>('manana');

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

  // Safe checks for configuration fields
  const activeRepartidores = config.repartidores.length > 0 ? config.repartidores : ['Juan Carlos'];
  const activeRutas = config.rutas.length > 0 ? config.rutas : ['Ruta General'];

  const filas = repartoActual?.filas || [];
  const currentFila = filas[activeStoreIndex] || null;

  // Find store master data if available
  const currentTiendaMaster = useMemo(() => {
    if (!currentFila) return null;
    return tiendas.find(t => t.id === currentFila.tiendaId) || null;
  }, [currentFila, tiendas]);

  // Overall route progress calculations
  const progressMetrics = useMemo(() => {
    if (!filas.length) return { visitadas: 0, total: 0, porcentaje: 0, cobrado: 0, venta: 0 };
    
    let visitadas = 0;
    filas.forEach(f => {
      const hasDelivery = (f.kgManana > 0 || f.kgTarde > 0 || f.frijol > 0 || (f.totopos || 0) > 0 || (f.salsas || 0) > 0 || f.pago > 0 || (f.otros || 0) > 0);
      if (hasDelivery) visitadas++;
    });

    const total = filas.length;
    const porcentaje = total > 0 ? Math.round((visitadas / total) * 100) : 0;

    return {
      visitadas,
      total,
      porcentaje,
      cobrado: repartoActual?.totalCobradoPesos || 0,
      venta: repartoActual?.totalVentaPesos || 0
    };
  }, [filas, repartoActual]);

  // Row financial calculations for the current store
  const currentFilaTotals = useMemo(() => {
    if (!currentFila) return null;
    return calcularTotalesFila(
      currentFila, 
      config.precioFrijolDefault, 
      config.precioTotoposDefault, 
      config.precioSalsasDefault
    );
  }, [currentFila, config]);

  // Update a field in the current row
  const updateCurrentFilaField = (updates: Partial<FilaReparto>) => {
    if (!repartoActual || !currentFila) return;

    const updatedFilas = repartoActual.filas.map((f, idx) => {
      if (idx === activeStoreIndex) {
        const updated = {
          ...f,
          ...updates,
          lastSyncedAt: new Date().toISOString()
        };

        // Recalculate auto-payment if payment not set manually
        if (!updated.pagoManual && (
          updates.kgManana !== undefined ||
          updates.kgTarde !== undefined ||
          updates.mediosKilos !== undefined ||
          updates.cambios !== undefined ||
          updates.frijol !== undefined ||
          updates.mermaFrijol !== undefined ||
          updates.totopos !== undefined ||
          updates.salsas !== undefined ||
          updates.otros !== undefined
        )) {
          const { totalVenta } = calcularTotalesFila(
            updated,
            config.precioFrijolDefault,
            config.precioTotoposDefault,
            config.precioSalsasDefault
          );
          updated.pago = totalVenta;
        }

        return updated;
      }
      return f;
    });

    const updatedReparto = {
      ...repartoActual,
      filas: updatedFilas
    };

    onActualizarReparto(
      calcularTotalesDia(
        updatedReparto,
        config.precioFrijolDefault,
        config.precioTotoposDefault,
        config.precioSalsasDefault
      )
    );
  };

  // 1-Touch Payment Handlers
  const handlePagoCompleto = () => {
    if (!currentFilaTotals) return;
    triggerHaptic(20);
    updateCurrentFilaField({
      pago: currentFilaTotals.totalVenta,
      pagoManual: true
    });
  };

  const handlePagoDebe = () => {
    triggerHaptic(20);
    updateCurrentFilaField({
      pago: 0,
      pagoManual: true
    });
  };

  // Next and previous store navigation
  const handleNextStore = () => {
    triggerHaptic(15);
    setShowSaveSuccessFlash(true);
    setTimeout(() => setShowSaveSuccessFlash(false), 900);

    if (activeStoreIndex < filas.length - 1) {
      setActiveStoreIndex(prev => prev + 1);
    } else {
      // If at end of route, prompt or stay
      triggerHaptic(30);
    }
  };

  const handlePrevStore = () => {
    triggerHaptic(15);
    if (activeStoreIndex > 0) {
      setActiveStoreIndex(prev => prev - 1);
    }
  };

  // Quick incident chip tagger
  const handleAddIncidentTag = (tag: string) => {
    triggerHaptic(12);
    if (!currentFila) return;
    const currentNotes = currentFila.notas ? currentFila.notas.trim() : '';
    const newNotes = currentNotes ? `${currentNotes}, ${tag}` : tag;
    updateCurrentFilaField({ notas: newNotes });
  };

  // Filtered stores for drawer jump
  const filteredStoresForJump = useMemo(() => {
    if (!searchStoreQuery.trim()) return filas;
    const q = searchStoreQuery.toLowerCase();
    return filas.filter(f => f.tiendaNombre.toLowerCase().includes(q));
  }, [filas, searchStoreQuery]);

  // If no active reparto
  if (!repartoActual) {
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xl p-6 sm:p-8"
        >
          <div className="flex items-center gap-3.5 mb-6">
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-2xl text-emerald-600 dark:text-emerald-400">
              <Truck className="w-7 h-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold tracking-wider uppercase mb-1">
                ⚡ Modo Repartidor Express
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Iniciar Reparto del Día
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Interfaz táctil ultra rápida para venta y cobranza en campo
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Fecha del Reparto
              </label>
              <input 
                type="date"
                value={nuevaFecha}
                onChange={(e) => setNuevaFecha(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Repartidor
                </label>
                <select 
                  value={nuevoRepartidor}
                  onChange={(e) => setNuevoRepartidor(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="" disabled>Seleccionar...</option>
                  {activeRepartidores.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Ruta / Unidad
                </label>
                <select 
                  value={nuevaRuta}
                  onChange={(e) => setNuevaRuta(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="" disabled>Seleccionar...</option>
                  {activeRutas.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 flex items-start gap-3 mt-4">
              <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-xs text-emerald-900 dark:text-emerald-300 leading-relaxed font-medium">
                Al comenzar, las tiendas se organizarán en una vista de entrega rápida 1-a-1 con botones gigantes y cobro instantáneo con 1 toque.
              </p>
            </div>

            <button
              onClick={() => onIniciarReparto(nuevaFecha, nuevoRepartidor, nuevaRuta)}
              disabled={tiendas.length === 0}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-4 px-6 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/20 active:scale-[0.98] transition-all disabled:opacity-50 mt-2 cursor-pointer text-base"
              id="btn-iniciar-reparto-express"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>Comenzar Ruta Express</span>
            </button>

            {tiendas.length === 0 && (
              <p className="text-center text-xs text-rose-500 mt-2 font-bold">
                ⚠️ Registra al menos un cliente en "Clientes" para iniciar la ruta.
              </p>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  // If no stores in reparto
  if (!currentFila) {
    return (
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl text-center text-slate-500">
        No hay tiendas asignadas a este reparto.
      </div>
    );
  }

  const esPagoExcesivo = currentFilaTotals ? currentFila.pago > currentFilaTotals.totalVenta : false;
  const isLastStore = activeStoreIndex === filas.length - 1;
  const isFirstStore = activeStoreIndex === 0;

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-28">
      
      {/* 1. TOP ROUTE STATUS & PROGRESS HEADER */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm p-4.5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">
                  {repartoActual.ruta}
                </h2>
                <span className="text-[10px] text-slate-400 font-mono">| {repartoActual.fecha}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Repartidor: <strong className="text-slate-800 dark:text-slate-200">{repartoActual.repartidor}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOnline ? (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800 text-[10px] font-black">
                <Cloud className="w-3 h-3" />
                <span className="hidden sm:inline">ONLINE</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800 text-[10px] font-black">
                <CloudOff className="w-3 h-3" />
                <span>LOCAL</span>
              </span>
            )}

            {onCancelarReparto && (
              <button
                type="button"
                onClick={() => setShowConfirmCancel(true)}
                className="flex items-center gap-1 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-900/50 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                title="Descartar el reparto activo"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Descartar</span>
              </button>
            )}

            {onSwitchToSheetView && (
              <button
                type="button"
                onClick={onSwitchToSheetView}
                className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                title="Ver hoja completa en tabla"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ver Tabla</span>
              </button>
            )}
          </div>
        </div>

        {/* PROGRESS BAR & LIVE ROUTE METRICS */}
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1">
              <span>Progreso de Ruta:</span>
              <strong className="text-emerald-600 dark:text-emerald-400">{progressMetrics.visitadas} de {progressMetrics.total} visitadas</strong>
            </span>
            <span className="font-mono text-emerald-600 dark:text-emerald-400 font-black">{progressMetrics.porcentaje}%</span>
          </div>

          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
            <motion.div 
              className="bg-emerald-500 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressMetrics.porcentaje}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          {/* Quick Route KPI Badges */}
          <div className="grid grid-cols-3 gap-2 pt-1.5">
            <div className="bg-slate-50 dark:bg-slate-950/60 p-2 rounded-xl text-center border border-slate-100 dark:border-slate-800">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Cobrado Hoy</span>
              <span className="text-xs font-black font-mono text-emerald-600 dark:text-emerald-400">
                ${repartoActual.totalCobradoPesos.toFixed(2)}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-2 rounded-xl text-center border border-slate-100 dark:border-slate-800">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Venta Total</span>
              <span className="text-xs font-black font-mono text-slate-900 dark:text-white">
                ${repartoActual.totalVentaPesos.toFixed(2)}
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-2 rounded-xl text-center border border-slate-100 dark:border-slate-800">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Kg Entregados</span>
              <span className="text-xs font-black font-mono text-blue-600 dark:text-blue-400">
                {repartoActual.totalGeneralKg.toFixed(1)} kg
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. STORE STEPPER BAR (PREV / CURRENT / NEXT) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePrevStore}
          disabled={isFirstStore}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 text-slate-700 dark:text-slate-200 font-bold transition-all cursor-pointer active:scale-95 shrink-0"
          title="Tienda anterior"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setShowStoreSelectorModal(true)}
          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-center cursor-pointer"
        >
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Tienda {activeStoreIndex + 1} de {filas.length}
            </span>
            <ListFilter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
            {currentFila.tiendaNombre}
          </h3>
        </button>

        <button
          type="button"
          onClick={handleNextStore}
          disabled={isLastStore}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 text-slate-700 dark:text-slate-200 font-bold transition-all cursor-pointer active:scale-95 shrink-0"
          title="Siguiente tienda"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* 3. MAIN STORE DELIVERY CARD (HIGH TACTILE) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentFila.tiendaId || activeStoreIndex}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.15 }}
          className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-md p-5 sm:p-6 space-y-5 relative overflow-hidden"
        >
          {/* Flash animation on saved */}
          {showSaveSuccessFlash && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0 bg-emerald-500/20 pointer-events-none z-20 flex items-center justify-center"
            >
              <div className="bg-emerald-600 text-white font-black px-4 py-2 rounded-2xl shadow-xl flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 stroke-[3]" /> ¡Guardado!
              </div>
            </motion.div>
          )}

          {/* Store Info Header */}
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg">
                  <Store className="w-4 h-4" />
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white tracking-tight">
                  {currentFila.tiendaNombre}
                </h2>
              </div>
              
              {currentTiendaMaster?.ubicacion && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{currentTiendaMaster.ubicacion}</span>
                </div>
              )}
            </div>

            {/* Price Tags */}
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-black text-xs px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                ${currentFila.precioBaseHistorico.toFixed(2)}/kg
              </span>
              <span className="bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-bold text-[10px] px-2 py-0.5 rounded-lg border border-amber-200/70 dark:border-amber-900/40">
                Frijol: ${(currentFila.precioFrijolHistorico ?? config.precioFrijolDefault).toFixed(2)}/pz
              </span>
            </div>
          </div>

          {/* SECTION A: TORTILLAS (KG MAÑANA / TARDE) */}
          <div className="space-y-3 bg-slate-50 dark:bg-slate-950/60 p-4.5 rounded-2xl border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Tortilla de Maíz
                </span>
                {/* Turno pills */}
                <div className="flex rounded-lg bg-slate-200/80 dark:bg-slate-800 p-0.5 text-[10px] font-extrabold">
                  <button
                    type="button"
                    onClick={() => setActiveTurno('manana')}
                    className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                      activeTurno === 'manana' 
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-2xs font-black' 
                        : 'text-slate-500'
                    }`}
                  >
                    Mañana
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTurno('tarde')}
                    className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                      activeTurno === 'tarde' 
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-2xs font-black' 
                        : 'text-slate-500'
                    }`}
                  >
                    Tarde
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTurno('ambos')}
                    className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                      activeTurno === 'ambos' 
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-2xs font-black' 
                        : 'text-slate-500'
                    }`}
                  >
                    Ambos
                  </button>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Neto: </span>
                <span className="font-mono text-sm font-black text-emerald-700 dark:text-emerald-400">
                  {currentFilaTotals?.kgNetos.toFixed(1)} kg
                </span>
              </div>
            </div>

            {/* Turno: Mañana Input & Tactile Buttons */}
            {(activeTurno === 'manana' || activeTurno === 'ambos') && (
              <div className="space-y-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-extrabold text-slate-600 dark:text-slate-300">Entrega Mañana</span>
                  <span className="font-mono text-lg font-black text-slate-950 dark:text-white">
                    {currentFila.kgManana || 0} kg
                  </span>
                </div>
                {/* Tactile increment row */}
                <div className="grid grid-cols-5 gap-1.5">
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgManana: Math.max(0, (currentFila.kgManana || 0) - 5) }); }}
                    className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-extrabold text-xs active:scale-95 cursor-pointer transition-transform"
                  >
                    -5
                  </button>
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgManana: Math.max(0, (currentFila.kgManana || 0) - 1) }); }}
                    className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-black text-sm active:scale-95 cursor-pointer transition-transform"
                  >
                    -1
                  </button>
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgManana: (currentFila.kgManana || 0) + 1 }); }}
                    className="py-2.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-black text-sm active:scale-95 cursor-pointer transition-transform"
                  >
                    +1
                  </button>
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgManana: (currentFila.kgManana || 0) + 5 }); }}
                    className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs active:scale-95 cursor-pointer transition-transform shadow-xs"
                  >
                    +5
                  </button>
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgManana: (currentFila.kgManana || 0) + 10 }); }}
                    className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs active:scale-95 cursor-pointer transition-transform shadow-xs"
                  >
                    +10
                  </button>
                </div>
              </div>
            )}

            {/* Turno: Tarde Input & Tactile Buttons */}
            {(activeTurno === 'tarde' || activeTurno === 'ambos') && (
              <div className="space-y-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-extrabold text-slate-600 dark:text-slate-300">Entrega Tarde</span>
                  <span className="font-mono text-lg font-black text-slate-950 dark:text-white">
                    {currentFila.kgTarde || 0} kg
                  </span>
                </div>
                {/* Tactile increment row */}
                <div className="grid grid-cols-5 gap-1.5">
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgTarde: Math.max(0, (currentFila.kgTarde || 0) - 5) }); }}
                    className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-extrabold text-xs active:scale-95 cursor-pointer transition-transform"
                  >
                    -5
                  </button>
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgTarde: Math.max(0, (currentFila.kgTarde || 0) - 1) }); }}
                    className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-black text-sm active:scale-95 cursor-pointer transition-transform"
                  >
                    -1
                  </button>
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgTarde: (currentFila.kgTarde || 0) + 1 }); }}
                    className="py-2.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-black text-sm active:scale-95 cursor-pointer transition-transform"
                  >
                    +1
                  </button>
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgTarde: (currentFila.kgTarde || 0) + 5 }); }}
                    className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs active:scale-95 cursor-pointer transition-transform shadow-xs"
                  >
                    +5
                  </button>
                  <button 
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ kgTarde: (currentFila.kgTarde || 0) + 10 }); }}
                    className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs active:scale-95 cursor-pointer transition-transform shadow-xs"
                  >
                    +10
                  </button>
                </div>
              </div>
            )}

            {/* Medios Kilos and Cambios (Devoluciones) Row */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              {/* Paquetes de Medio Kilo */}
              <div className="bg-teal-50/70 dark:bg-teal-950/30 p-2.5 rounded-xl border border-teal-200/70 dark:border-teal-900/40 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-teal-800 dark:text-teal-300 uppercase block">
                    Paq. ½ kg
                  </span>
                  <span className="text-sm font-mono font-black text-teal-900 dark:text-teal-200">
                    {currentFila.mediosKilos || 0} pq
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ mediosKilos: Math.max(0, (currentFila.mediosKilos || 0) - 1) }); }}
                    className="w-7 h-7 bg-white dark:bg-slate-800 rounded-lg text-xs font-black text-slate-700 dark:text-slate-300 flex items-center justify-center border border-teal-200 active:scale-90 cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ mediosKilos: (currentFila.mediosKilos || 0) + 1 }); }}
                    className="w-7 h-7 bg-teal-600 text-white rounded-lg text-xs font-black flex items-center justify-center active:scale-90 cursor-pointer shadow-2xs"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Cambios / Merma Devuelta */}
              <div className="bg-rose-50/70 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-200/70 dark:border-rose-900/40 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-rose-800 dark:text-rose-300 uppercase block">
                    Devuelto/Cambio
                  </span>
                  <span className="text-sm font-mono font-black text-rose-900 dark:text-rose-200">
                    {currentFila.cambios || 0} kg
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ cambios: Math.max(0, (currentFila.cambios || 0) - 1) }); }}
                    className="w-7 h-7 bg-white dark:bg-slate-800 rounded-lg text-xs font-black text-slate-700 dark:text-slate-300 flex items-center justify-center border border-rose-200 active:scale-90 cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ cambios: (currentFila.cambios || 0) + 1 }); }}
                    className="w-7 h-7 bg-rose-600 text-white rounded-lg text-xs font-black flex items-center justify-center active:scale-90 cursor-pointer shadow-2xs"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION B: COMPLEMENTARY PRODUCTS (FRIJOL, TOTOPOS, SALSAS) */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Productos Complementarios
            </h4>

            {/* Frijol Row with Live Return Calculation */}
            {(() => {
              const entregadas = currentFila.frijol || 0;
              const devueltas = currentFila.mermaFrijol || 0;
              const netas = Math.max(0, entregadas - devueltas);
              const pFrijol = currentFila.precioFrijolHistorico ?? config.precioFrijolDefault;
              const subtotal = netas * pFrijol;

              return (
                <div className="bg-amber-50/70 dark:bg-amber-950/20 p-3.5 rounded-2xl border border-amber-200/80 dark:border-amber-900/40 space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-extrabold text-amber-900 dark:text-amber-300 uppercase">
                      Frijol (Bolsas)
                    </span>
                    <span className="font-mono font-black text-amber-900 dark:text-amber-300 text-sm">
                      Neto: {netas} pz (${subtotal.toFixed(2)})
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Entregado */}
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-amber-200/60 dark:border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="text-[9px] font-bold text-amber-800 dark:text-amber-400 uppercase block">Entregado</span>
                        <span className="text-xs font-mono font-black text-slate-900 dark:text-white">{entregadas} pz</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => { triggerHaptic(); updateCurrentFilaField({ frijol: Math.max(0, entregadas - 1) }); }}
                          className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-black text-xs flex items-center justify-center active:scale-95 cursor-pointer"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => { triggerHaptic(); updateCurrentFilaField({ frijol: entregadas + 1 }); }}
                          className="w-7 h-7 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center justify-center active:scale-95 cursor-pointer shadow-2xs"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Devolución / Merma */}
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-amber-200/60 dark:border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="text-[9px] font-bold text-rose-600 dark:text-rose-400 uppercase block">Devolución</span>
                        <span className="text-xs font-mono font-black text-rose-600 dark:text-rose-400">{devueltas} pz</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => { triggerHaptic(); updateCurrentFilaField({ mermaFrijol: Math.max(0, devueltas - 1) }); }}
                          className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-black text-xs flex items-center justify-center active:scale-95 cursor-pointer"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => { triggerHaptic(); updateCurrentFilaField({ mermaFrijol: devueltas + 1 }); }}
                          className="w-7 h-7 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-black text-xs flex items-center justify-center active:scale-95 cursor-pointer shadow-2xs"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Totopos & Salsas Row */}
            <div className="grid grid-cols-2 gap-2">
              {/* Totopos */}
              <div className="bg-orange-50/60 dark:bg-orange-950/20 p-2.5 rounded-xl border border-orange-200/70 dark:border-orange-900/40 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-orange-800 dark:text-orange-300 uppercase block">Totopos</span>
                  <span className="text-xs font-mono font-black text-orange-900 dark:text-orange-200">
                    {currentFila.totopos || 0} pz
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ totopos: Math.max(0, (currentFila.totopos || 0) - 1) }); }}
                    className="w-7 h-7 bg-white dark:bg-slate-800 rounded-lg text-xs font-black text-slate-700 dark:text-slate-300 flex items-center justify-center border border-orange-200 active:scale-90 cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ totopos: (currentFila.totopos || 0) + 1 }); }}
                    className="w-7 h-7 bg-orange-500 text-white rounded-lg text-xs font-black flex items-center justify-center active:scale-90 cursor-pointer shadow-2xs"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Salsas */}
              <div className="bg-red-50/60 dark:bg-red-950/20 p-2.5 rounded-xl border border-red-200/70 dark:border-red-900/40 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-red-800 dark:text-red-300 uppercase block">Salsas</span>
                  <span className="text-xs font-mono font-black text-red-900 dark:text-red-200">
                    {currentFila.salsas || 0} pz
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ salsas: Math.max(0, (currentFila.salsas || 0) - 1) }); }}
                    className="w-7 h-7 bg-white dark:bg-slate-800 rounded-lg text-xs font-black text-slate-700 dark:text-slate-300 flex items-center justify-center border border-red-200 active:scale-90 cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => { triggerHaptic(); updateCurrentFilaField({ salsas: (currentFila.salsas || 0) + 1 }); }}
                    className="w-7 h-7 bg-red-500 text-white rounded-lg text-xs font-black flex items-center justify-center active:scale-90 cursor-pointer shadow-2xs"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION C: 1-TOUCH COBRANZA (GIANT BUTTONS) */}
          <div className="bg-slate-900 text-white p-4.5 rounded-2xl space-y-3.5 shadow-lg">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                Total Venta de Hoy:
              </span>
              <span className="font-mono text-2xl sm:text-3xl font-black text-emerald-400">
                ${currentFilaTotals?.totalVenta.toFixed(2)}
              </span>
            </div>

            {/* Status of this store */}
            <div className="flex justify-between items-center text-xs pb-1 border-b border-slate-800">
              <span className="text-slate-400 font-medium">Pago registrado:</span>
              <div className="flex items-center gap-2">
                <span className={`font-mono font-black text-base ${
                  currentFila.pago >= (currentFilaTotals?.totalVenta || 0)
                    ? 'text-emerald-400'
                    : currentFila.pago > 0
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}>
                  ${currentFila.pago.toFixed(2)}
                </span>
                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  currentFilaTotals?.estado === 'PAGADO'
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : currentFilaTotals?.estado === 'PARCIAL'
                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                    : 'bg-rose-950 text-rose-300 border border-rose-800'
                }`}>
                  {currentFilaTotals?.estado}
                </span>
              </div>
            </div>

            {/* Giant 1-Touch Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handlePagoCompleto}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer text-xs transition-transform select-none"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Cobrado Completo</span>
              </button>

              <button
                type="button"
                onClick={handlePagoDebe}
                className="bg-rose-950/80 hover:bg-rose-900/90 text-rose-300 border border-rose-800/80 font-black py-3.5 px-3 rounded-xl flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer text-xs transition-transform select-none"
              >
                <AlertCircle className="w-4 h-4" />
                <span>A Crédito (Debe)</span>
              </button>
            </div>

            {/* Quick Partial Payment Input */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-slate-400 font-bold shrink-0">Otro monto:</span>
              <div className="relative flex-1">
                <span className="absolute left-3 top-2 text-slate-400 font-bold text-xs">$</span>
                <input 
                  type="number"
                  step="any"
                  value={currentFila.pago === 0 ? '' : currentFila.pago}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateCurrentFilaField({
                      pago: isNaN(v) ? 0 : v,
                      pagoManual: true
                    });
                  }}
                  placeholder="Monto parcial..."
                  className="w-full bg-slate-800 border border-slate-700 focus:border-emerald-500 focus:outline-none rounded-xl pl-6 pr-3 py-1.5 font-mono text-xs font-bold text-white text-right"
                />
              </div>
            </div>

            {esPagoExcesivo && (
              <p className="text-[11px] font-bold text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                El pago excede el total de venta (${currentFilaTotals?.totalVenta.toFixed(2)})
              </p>
            )}
          </div>

          {/* SECTION D: INCIDENTS / QUICK NOTES */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">
              Incidencia / Nota Rápida
            </span>
            <div className="flex flex-wrap gap-1.5">
              {['Tienda cerrada', 'Pedir cambio', 'Dejó pendiente', 'Devolución frijol', 'Entregado tarde'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleAddIncidentTag(tag)}
                  className="text-[10px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-slate-700 active:scale-95 cursor-pointer select-none transition-transform"
                >
                  +{tag}
                </button>
              ))}
            </div>

            {currentFila.notas && (
              <p className="text-xs bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                <strong>Nota:</strong> {currentFila.notas}
              </p>
            )}
          </div>

        </motion.div>
      </AnimatePresence>

      {/* 4. GIANT STICKY BOTTOM ACTION BAR (OPTIMIZED FOR FIELD DELIVERY) */}
      <div className="fixed bottom-16 inset-x-0 z-20 px-4 py-2 bg-gradient-to-t from-white via-white/95 to-transparent dark:from-slate-950 dark:via-slate-950/95 dark:to-transparent pointer-events-none">
        <div className="max-w-xl mx-auto flex items-center gap-3 pointer-events-auto">
          
          {/* Previous Button */}
          <button
            type="button"
            onClick={handlePrevStore}
            disabled={isFirstStore}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold p-4 rounded-2xl disabled:opacity-30 shadow-md active:scale-95 cursor-pointer shrink-0"
            title="Tienda anterior"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {/* Giant Next Store Button */}
          <button
            type="button"
            onClick={handleNextStore}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-black py-4 px-5 rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-emerald-950/30 active:scale-[0.98] transition-transform cursor-pointer text-sm sm:text-base select-none"
          >
            <span>{isLastStore ? 'Guardar Última Tienda' : 'Guardar y Siguiente Tienda'}</span>
            <ArrowRight className="w-5 h-5 stroke-[2.5]" />
          </button>

        </div>
      </div>

      {/* 5. STORE SELECTOR MODAL / JUMP DRAWER */}
      <AnimatePresence>
        {showStoreSelectorModal && (
          <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="absolute inset-0" onClick={() => setShowStoreSelectorModal(false)}></div>
            
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-md max-h-[85vh] overflow-hidden shadow-2xl z-10 relative flex flex-col"
            >
              {/* Drawer header */}
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base">
                    Lista de Tiendas de la Ruta
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Toca cualquier tienda para ir directamente
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStoreSelectorModal(false)}
                  className="text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-xl cursor-pointer"
                >
                  Cerrar
                </button>
              </div>

              {/* Search bar inside drawer */}
              <div className="p-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input 
                    type="text"
                    placeholder="Buscar tienda..."
                    value={searchStoreQuery}
                    onChange={(e) => setSearchStoreQuery(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* List */}
              <div className="overflow-y-auto p-3 space-y-1.5 flex-1">
                {filteredStoresForJump.map((f, idx) => {
                  const originalIndex = filas.findIndex(item => item.tiendaId === f.tiendaId);
                  const isCurrent = originalIndex === activeStoreIndex;
                  const rowTotals = calcularTotalesFila(f, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault);
                  const isDelivered = (f.kgManana + f.kgTarde + f.frijol + (f.totopos || 0) + (f.salsas || 0)) > 0;

                  return (
                    <button
                      key={f.tiendaId || idx}
                      type="button"
                      onClick={() => {
                        setActiveStoreIndex(originalIndex >= 0 ? originalIndex : 0);
                        setShowStoreSelectorModal(false);
                      }}
                      className={`w-full text-left p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black text-slate-400 font-mono">
                            #{originalIndex + 1}
                          </span>
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {f.tiendaNombre}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 mt-0.5">
                          <span>Venta: ${rowTotals.totalVenta.toFixed(2)}</span>
                          <span>•</span>
                          <span className={f.pago >= rowTotals.totalVenta ? 'text-emerald-600 font-bold' : 'text-rose-500 font-bold'}>
                            Cobro: ${f.pago.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isDelivered ? (
                          <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 inline-block">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                            Pendiente
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

            </motion.div>
          </div>
        )}

        {showConfirmCancel && (
          <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="absolute inset-0" onClick={() => setShowConfirmCancel(false)}></div>
            
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-md p-6 overflow-hidden shadow-2xl z-10 relative flex flex-col space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-3 bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 rounded-2xl shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-rose-900 dark:text-rose-300 text-base">
                    ¿Descartar este reparto activo?
                  </h3>
                  <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">
                    Se cancelará la captura del reparto actual ({repartoActual?.ruta} - {repartoActual?.fecha}) y volverá a la pantalla inicial.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmCancel(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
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
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Sí, Descartar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
