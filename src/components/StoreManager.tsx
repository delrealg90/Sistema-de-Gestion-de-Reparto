/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Tienda, ConfigGeneral } from '../types';
import { 
  Plus, 
  MapPin, 
  DollarSign, 
  FileText, 
  Edit2, 
  Trash2, 
  Check, 
  X, 
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  Search,
  CheckCircle2,
  Users,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface StoreManagerProps {
  tiendas: Tienda[];
  config: ConfigGeneral;
  onAgregarTienda: (tienda: Omit<Tienda, 'id' | 'activo'>) => void;
  onActualizarTienda: (tienda: Tienda) => void;
  onEliminarTienda: (id: string) => void;
}

export default function StoreManager({
  tiendas,
  config,
  onAgregarTienda,
  onActualizarTienda,
  onEliminarTienda
}: StoreManagerProps) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [tiendaEditando, setTiendaEditando] = useState<Tienda | null>(null);
  const [confirmandoEliminar, setConfirmandoEliminar] = useState(false);
  const [tiendaAEliminar, setTiendaAEliminar] = useState<Tienda | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');

  // Form states
  const [nombre, setNombre] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [precioBase, setPrecioBase] = useState(config.precioKgDefault);
  const [precioMasa, setPrecioMasa] = useState(config.precioMasaDefault || 18.00);
  const [precioFrijol, setPrecioFrijol] = useState(config.precioFrijolDefault || 18.00);
  const [notas, setNotas] = useState('');
  const [productosHabituales, setProductosHabituales] = useState<string[]>(['tortilla', 'frijol']);

  const showFeedback = (msg: string) => {
    setMensajeExito(msg);
    setTimeout(() => setMensajeExito(null), 3500);
  };

  const submitAgregar = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNombre = nombre.trim();
    if (!cleanNombre) return;
    
    onAgregarTienda({
      nombre: cleanNombre,
      ubicacion: ubicacion.trim(),
      precioBase: Number(precioBase) || config.precioKgDefault,
      precioMasa: Number(precioMasa) || config.precioMasaDefault || 18.00,
      precioFrijol: Number(precioFrijol) || config.precioFrijolDefault || 18.00,
      notas: notas.trim(),
      productosHabituales: productosHabituales.length > 0 ? productosHabituales : ['tortilla', 'frijol']
    });

    showFeedback(`Cliente "${cleanNombre}" registrado correctamente.`);

    // Reset
    setNombre('');
    setUbicacion('');
    setPrecioBase(config.precioKgDefault);
    setPrecioMasa(config.precioMasaDefault || 18.00);
    setPrecioFrijol(config.precioFrijolDefault || 18.00);
    setNotas('');
    setProductosHabituales(['tortilla', 'frijol']);
    setMostrarFormulario(false);
  };

  const iniciarEdicion = (tienda: Tienda) => {
    setConfirmandoEliminar(false);
    setTiendaEditando({
      ...tienda,
      precioMasa: tienda.precioMasa !== undefined ? tienda.precioMasa : (config.precioMasaDefault || 18.00),
      precioFrijol: tienda.precioFrijol !== undefined ? tienda.precioFrijol : (config.precioFrijolDefault || 18.00),
      productosHabituales: tienda.productosHabituales && tienda.productosHabituales.length > 0 
        ? tienda.productosHabituales 
        : ['tortilla', 'frijol']
    });
  };

  const guardarEdicion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tiendaEditando || !tiendaEditando.nombre.trim()) return;
    
    onActualizarTienda(tiendaEditando);
    showFeedback(`Cliente "${tiendaEditando.nombre}" actualizado.`);
    setTiendaEditando(null);
  };

  const toggleActivo = (tienda: Tienda) => {
    const nuevoEstado = !tienda.activo;
    onActualizarTienda({
      ...tienda,
      activo: nuevoEstado
    });
    showFeedback(`Cliente "${tienda.nombre}" ${nuevoEstado ? 'activado' : 'desactivado'}.`);
  };

  // Filtered stores
  const tiendasFiltradas = useMemo(() => {
    if (!busqueda.trim()) return tiendas;
    const q = busqueda.toLowerCase().trim();
    return tiendas.filter(t => 
      t.nombre.toLowerCase().includes(q) || 
      (t.ubicacion && t.ubicacion.toLowerCase().includes(q)) ||
      (t.notas && t.notas.toLowerCase().includes(q))
    );
  }, [tiendas, busqueda]);

  const totalActivas = useMemo(() => tiendas.filter(t => t.activo).length, [tiendas]);

  return (
    <div className="space-y-6 pb-24 max-w-5xl mx-auto">
      
      {/* Toast/Notification for actions */}
      <AnimatePresence>
        {mensajeExito && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/50 rounded-xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300 font-bold shadow-xs select-none"
          >
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{mensajeExito}</span>
            </div>
            <button
              onClick={() => setMensajeExito(null)}
              className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-200 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 shadow-xs transition-colors">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  Directorio de Clientes
                </h2>
                <span className="text-[11px] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-0.5 rounded-full border border-emerald-200/50 dark:border-emerald-900/40">
                  {totalActivas} Activas / {tiendas.length} Total
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Administra tiendas de reparto, precios preferenciales y notas de entrega
              </p>
            </div>
          </div>
        </div>
        
        <button
          onClick={() => {
            setPrecioBase(config.precioKgDefault);
            setPrecioMasa(config.precioMasaDefault || 18.00);
            setPrecioFrijol(config.precioFrijolDefault || 18.00);
            setMostrarFormulario(true);
          }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl flex items-center gap-2 shadow-xs transition-all text-xs active:scale-95 cursor-pointer w-full sm:w-auto justify-center min-h-[44px]"
        >
          <Plus className="w-4 h-4" /> 
          <span>Registrar Nuevo Cliente</span>
        </button>
      </div>

      {/* QUICK SEARCH BAR */}
      <div className="relative">
        <span className="absolute left-3.5 top-3.5 text-slate-400 dark:text-slate-500">
          <Search className="w-4 h-4" />
        </span>
        <input 
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar cliente por nombre, ubicación o notas..."
          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-10 pr-16 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs min-h-[44px]"
        />
        {busqueda && (
          <button 
            type="button" 
            onClick={() => setBusqueda('')} 
            className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer"
          >
            Limpiar
          </button>
        )}
      </div>

      {/* FORM TO ADD STORE */}
      <AnimatePresence>
        {mostrarFormulario && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={submitAgregar} className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">Nuevo Cliente / Tienda</h3>
                <button 
                  type="button" 
                  onClick={() => setMostrarFormulario(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                    Nombre de la Tienda / Cliente *
                  </label>
                  <input 
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Abarrotes La Lupita"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-semibold min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                    Precio Tortilla / Kg ($) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-semibold text-sm">$</span>
                    <input 
                      type="number"
                      step="any"
                      inputMode="decimal"
                      required
                      value={precioBase}
                      onChange={(e) => setPrecioBase(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono min-h-[44px]"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block">
                    Precio por kilo de tortilla
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                    Precio Masa / Kg ($) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-semibold text-sm">$</span>
                    <input 
                      type="number"
                      step="any"
                      inputMode="decimal"
                      required
                      value={precioMasa}
                      onChange={(e) => setPrecioMasa(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono min-h-[44px]"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block">
                    Precio por kilo de masa
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                    Precio Base Frijol ($) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-semibold text-sm">$</span>
                    <input 
                      type="number"
                      step="any"
                      inputMode="decimal"
                      required
                      value={precioFrijol}
                      onChange={(e) => setPrecioFrijol(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono min-h-[44px]"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block">
                    Precio por paquete para esta tienda
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                  Productos Habituales para esta Tienda
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'tortilla', label: '🌽 Tortilla' },
                    { key: 'frijol', label: '🫘 Frijol' },
                    { key: 'masa', label: '🟡 Masa' },
                    { key: 'totopos', label: '🍟 Totopos' },
                    { key: 'salsas', label: '🌶️ Salsas' },
                    { key: 'otros', label: '➕ Extras' }
                  ].map(p => {
                    const isSel = productosHabituales.includes(p.key);
                    const isTortilla = p.key === 'tortilla';
                    return (
                      <button
                        key={p.key}
                        type="button"
                        disabled={isTortilla}
                        onClick={() => {
                          if (isTortilla) return;
                          if (isSel) {
                            setProductosHabituales(prev => prev.filter(k => k !== p.key));
                          } else {
                            setProductosHabituales(prev => [...prev, p.key]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer select-none ${
                          isSel
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                        }`}
                      >
                        {p.label} {isSel ? '✓' : '+'}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block">
                  Determina qué campos aparecen automáticamente al registrar el reparto
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                  Ubicación / Dirección (Opcional)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-slate-400">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <input 
                    type="text"
                    value={ubicacion}
                    onChange={(e) => setUbicacion(e.target.value)}
                    placeholder="Ej. Calle 5 de Mayo #24, Col. Centro"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                  Notas de Reparto (Opcional)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-slate-400">
                    <FileText className="w-4 h-4" />
                  </span>
                  <textarea 
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    placeholder="Ej. Dejar ticket firmado, o solo entregar los viernes..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 min-h-[70px]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setMostrarFormulario(false)}
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs flex items-center gap-1.5 shadow-xs active:scale-95 cursor-pointer min-h-[44px]"
                >
                  <Check className="w-4 h-4" /> Registrar Cliente
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EDIT STORE DIALOG */}
      <AnimatePresence>
        {tiendaEditando && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setTiendaEditando(null)}></div>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md p-6 shadow-xl z-10 relative space-y-4 border border-gray-100 dark:border-slate-800"
              id="modal-editar-tienda"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Editar Cliente</h3>
                <button 
                  type="button" 
                  onClick={() => setTiendaEditando(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={guardarEdicion} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                    Nombre del Cliente
                  </label>
                  <input 
                    type="text"
                    required
                    value={tiendaEditando.nombre}
                    onChange={(e) => setTiendaEditando({ ...tiendaEditando, nombre: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                      Precio Tortilla / Kg ($)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-semibold">$</span>
                      <input 
                        type="number"
                        step="any"
                        inputMode="decimal"
                        required
                        value={tiendaEditando.precioBase}
                        onChange={(e) => setTiendaEditando({ ...tiendaEditando, precioBase: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-mono min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                      Precio Masa / Kg ($)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-semibold">$</span>
                      <input 
                        type="number"
                        step="any"
                        inputMode="decimal"
                        required
                        value={tiendaEditando.precioMasa !== undefined ? tiendaEditando.precioMasa : (config.precioMasaDefault || 18.00)}
                        onChange={(e) => setTiendaEditando({ ...tiendaEditando, precioMasa: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-mono min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                      Precio Base Frijol ($)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-semibold">$</span>
                      <input 
                        type="number"
                        step="any"
                        inputMode="decimal"
                        required
                        value={tiendaEditando.precioFrijol !== undefined ? tiendaEditando.precioFrijol : (config.precioFrijolDefault || 18.00)}
                        onChange={(e) => setTiendaEditando({ ...tiendaEditando, precioFrijol: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-mono min-h-[44px]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                    Productos Habituales para esta Tienda
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { key: 'tortilla', label: '🌽 Tortilla' },
                      { key: 'frijol', label: '🫘 Frijol' },
                      { key: 'masa', label: '🟡 Masa' },
                      { key: 'totopos', label: '🍟 Totopos' },
                      { key: 'salsas', label: '🌶️ Salsas' },
                      { key: 'otros', label: '➕ Extras' }
                    ].map(p => {
                      const currentHab = tiendaEditando.productosHabituales || ['tortilla', 'frijol'];
                      const isSel = currentHab.includes(p.key);
                      const isTortilla = p.key === 'tortilla';
                      return (
                        <button
                          key={p.key}
                          type="button"
                          disabled={isTortilla}
                          onClick={() => {
                            if (isTortilla) return;
                            let updated: string[];
                            if (isSel) {
                              updated = currentHab.filter(k => k !== p.key);
                            } else {
                              updated = [...currentHab, p.key];
                            }
                            setTiendaEditando({
                              ...tiendaEditando,
                              productosHabituales: updated
                            });
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer select-none ${
                            isSel
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                          }`}
                        >
                          {p.label} {isSel ? '✓' : '+'}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block">
                    Determina qué productos aparecen por defecto al entregar a esta tienda
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                    Ubicación / Dirección
                  </label>
                  <input 
                    type="text"
                    value={tiendaEditando.ubicacion}
                    onChange={(e) => setTiendaEditando({ ...tiendaEditando, ubicacion: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                    Notas
                  </label>
                  <textarea 
                    value={tiendaEditando.notas}
                    onChange={(e) => setTiendaEditando({ ...tiendaEditando, notas: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none min-h-[60px]"
                  />
                </div>

                {confirmandoEliminar ? (
                  <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/50 space-y-2.5">
                    <p className="text-xs font-bold text-rose-800 dark:text-rose-300">
                      ¿Seguro que deseas eliminar a <strong>{tiendaEditando.nombre}</strong>?
                    </p>
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      Se quitará del catálogo de clientes. Los repartos históricos guardados anteriormente no se alterarán.
                    </p>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setConfirmandoEliminar(false)}
                        className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold py-2 px-3.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 cursor-pointer min-h-[44px]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={async () => {
                          const id = tiendaEditando.id;
                          const nom = tiendaEditando.nombre;
                          try {
                            setIsDeleting(true);
                            await onEliminarTienda(id);
                            setTiendaEditando(null);
                            setConfirmandoEliminar(false);
                            showFeedback(`Cliente "${nom}" eliminado correctamente.`);
                          } finally {
                            setIsDeleting(false);
                          }
                        }}
                        className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs min-h-[44px] active:scale-95 disabled:opacity-50"
                      >
                        {isDeleting ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>{isDeleting ? 'Eliminando...' : 'Sí, Eliminar'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setConfirmandoEliminar(true)}
                      className="bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 border border-rose-200/50 dark:border-rose-900/50 cursor-pointer transition-all min-h-[44px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Eliminar
                    </button>
                    
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTiendaEditando(null);
                          setConfirmandoEliminar(false);
                        }}
                        className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-2.5 px-4 rounded-xl text-xs cursor-pointer min-h-[44px]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs flex items-center gap-1.5 shadow-xs cursor-pointer min-h-[44px] active:scale-95"
                      >
                        <Check className="w-4 h-4" /> Guardar
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* STORE LIST */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
        <div className="divide-y divide-gray-100 dark:divide-slate-800">
          {tiendasFiltradas.length === 0 ? (
            <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs font-medium space-y-1">
              <AlertCircle className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p>{busqueda ? 'No se encontraron clientes con esa búsqueda.' : 'No tienes clientes en tu catálogo.'}</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500">
                {busqueda ? 'Prueba con otro término o limpia el buscador.' : 'Registra tu primera tienda para poder armar las hojas de reparto del día.'}
              </p>
            </div>
          ) : (
            tiendasFiltradas.map((tienda) => (
              <div 
                key={tienda.id} 
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-colors ${tienda.activo ? 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40' : 'bg-slate-50/50 dark:bg-slate-950/40 opacity-60'}`}
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${tienda.activo ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}></span>
                    <h4 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">{tienda.nombre}</h4>
                  </div>
                  
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {tienda.ubicacion && (
                      <span className="flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" /> {tienda.ubicacion}
                      </span>
                    )}
                    <span className="flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-lg border border-emerald-200/50 dark:border-emerald-900/40">
                      <DollarSign className="w-3.5 h-3.5 shrink-0" /> ${tienda.precioBase.toFixed(2)}/kg
                    </span>
                    <span className="flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-lg border border-amber-200/50 dark:border-amber-900/40">
                      Masa: ${(tienda.precioMasa !== undefined && tienda.precioMasa > 0 ? tienda.precioMasa : (config.precioMasaDefault || 18.00)).toFixed(2)}/kg
                    </span>
                    <span className="flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-lg border border-amber-200/50 dark:border-amber-900/40">
                      Frijol: ${(tienda.precioFrijol !== undefined && tienda.precioFrijol > 0 ? tienda.precioFrijol : config.precioFrijolDefault).toFixed(2)}/pz
                    </span>
                  </div>

                  {tienda.notas && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/80 rounded-lg p-2 italic border-l-2 border-emerald-500 mt-1.5 max-w-xl">
                      "{tienda.notas}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  {/* ACTIVO TOGGLE BUTTON */}
                  <button
                    type="button"
                    onClick={() => toggleActivo(tienda)}
                    title={tienda.activo ? 'Desactivar tienda para nuevos repartos' : 'Activar tienda'}
                    className={`min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl transition-colors cursor-pointer active:scale-95 ${tienda.activo ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40' : 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                  >
                    {tienda.activo ? (
                      <ToggleRight className="w-7 h-7" />
                    ) : (
                      <ToggleLeft className="w-7 h-7" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => iniciarEdicion(tienda)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl transition-all border border-slate-200/50 dark:border-slate-700/50 cursor-pointer active:scale-95"
                    title="Editar información de cliente"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setTiendaAEliminar(tienda)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 rounded-xl transition-all border border-rose-200/50 dark:border-rose-900/50 cursor-pointer active:scale-95"
                    title="Eliminar cliente del catálogo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* CONFIRMATION MODAL: DELETE STORE */}
      <AnimatePresence>
        {tiendaAEliminar && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setTiendaAEliminar(null)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/50 p-6 max-w-md w-full space-y-4 shadow-xl"
            >
              <div className="flex items-start gap-3">
                <div className="p-3 bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 rounded-2xl shrink-0">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-rose-900 dark:text-rose-300 text-base">
                    ¿Eliminar cliente del catálogo?
                  </h3>
                  <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">
                    Se borrará a <strong>{tiendaAEliminar.nombre}</strong> del catálogo de clientes.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl text-xs space-y-1.5 text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-slate-800">
                <div>Precio Tortilla: <strong className="text-slate-900 dark:text-white font-mono">${tiendaAEliminar.precioBase.toFixed(2)}/kg</strong></div>
                <div>Precio Masa: <strong className="text-slate-900 dark:text-white font-mono">${(tiendaAEliminar.precioMasa !== undefined && tiendaAEliminar.precioMasa > 0 ? tiendaAEliminar.precioMasa : (config.precioMasaDefault || 18.00)).toFixed(2)}/kg</strong></div>
                {tiendaAEliminar.ubicacion && (
                  <div>Ubicación: <strong>{tiendaAEliminar.ubicacion}</strong></div>
                )}
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  Nota: Las notas y hojas de reparto históricas registradas previamente no se verán afectadas.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setTiendaAEliminar(null)}
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer min-h-[44px] disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={async () => {
                    const id = tiendaAEliminar.id;
                    const nombre = tiendaAEliminar.nombre;
                    try {
                      setIsDeleting(true);
                      await onEliminarTienda(id);
                      setTiendaAEliminar(null);
                      showFeedback(`Cliente "${nombre}" eliminado del catálogo.`);
                    } finally {
                      setIsDeleting(false);
                    }
                  }}
                  className="px-5 py-2.5 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer flex items-center gap-1.5 min-h-[44px] active:scale-95 disabled:opacity-50"
                >
                  {isDeleting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isDeleting ? 'Eliminando...' : 'Sí, Eliminar Cliente'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
