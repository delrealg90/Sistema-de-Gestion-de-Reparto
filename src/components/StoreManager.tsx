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
  Store,
  CheckCircle2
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
  const [busqueda, setBusqueda] = useState('');

  // Form states
  const [nombre, setNombre] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [precioBase, setPrecioBase] = useState(config.precioKgDefault);
  const [notas, setNotas] = useState('');

  const submitAgregar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    
    onAgregarTienda({
      nombre: nombre.trim(),
      ubicacion: ubicacion.trim(),
      precioBase: Number(precioBase) || config.precioKgDefault,
      notas: notas.trim()
    });

    // Reset
    setNombre('');
    setUbicacion('');
    setPrecioBase(config.precioKgDefault);
    setNotas('');
    setMostrarFormulario(false);
  };

  const iniciarEdicion = (tienda: Tienda) => {
    setTiendaEditando(tienda);
  };

  const guardarEdicion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tiendaEditando || !tiendaEditando.nombre.trim()) return;
    
    onActualizarTienda(tiendaEditando);
    setTiendaEditando(null);
  };

  const toggleActivo = (tienda: Tienda) => {
    onActualizarTienda({
      ...tienda,
      activo: !tienda.activo
    });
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
    <div className="space-y-6 pb-24">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 shadow-xs transition-colors">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Directorio de Clientes</h2>
            <span className="text-[11px] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-100/60 dark:border-emerald-900/40">
              {totalActivas} Activas / {tiendas.length} Total
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">Administra los clientes de reparto, precios preferenciales y rutas</p>
        </div>
        
        <button
          onClick={() => {
            setPrecioBase(config.precioKgDefault);
            setMostrarFormulario(true);
          }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-xs transition-all text-xs active:scale-95 cursor-pointer w-full sm:w-auto justify-center"
        >
          <Plus className="w-4 h-4" /> Registrar Nuevo Cliente
        </button>
      </div>

      {/* QUICK SEARCH BAR */}
      <div className="relative">
        <span className="absolute left-3.5 top-3 text-gray-400 dark:text-slate-500">
          <Search className="w-4 h-4" />
        </span>
        <input 
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar cliente por nombre o dirección..."
          className="w-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
        />
        {busqueda && (
          <button 
            onClick={() => setBusqueda('')} 
            className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 text-xs font-bold"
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
                <h3 className="font-bold text-gray-900 dark:text-white text-sm">Nuevo Cliente / Tienda</h3>
                <button 
                  type="button" 
                  onClick={() => setMostrarFormulario(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Nombre de la Tienda / Cliente *</label>
                  <input 
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Abarrotes La Lupita"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Precio Base por Kg ($) *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-semibold text-sm">$</span>
                    <input 
                      type="number"
                      step="any"
                      inputMode="decimal"
                      required
                      value={precioBase}
                      onChange={(e) => setPrecioBase(parseFloat(e.target.value) || 0)}
                      className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Ubicación / Dirección (Opcional)</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-gray-400">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <input 
                    type="text"
                    value={ubicacion}
                    onChange={(e) => setUbicacion(e.target.value)}
                    placeholder="Ej. Calle 5 de Mayo #24, Col. Centro"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Notas de Reparto (Opcional)</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-gray-400">
                    <FileText className="w-4 h-4" />
                  </span>
                  <textarea 
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    placeholder="Ej. Dejar ticket firmado, o solo entregar los viernes..."
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 min-h-[70px]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setMostrarFormulario(false)}
                  className="bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs flex items-center gap-1.5 shadow-xs active:scale-[0.98] cursor-pointer"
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
                <h3 className="font-bold text-gray-900 dark:text-white text-base">Editar Cliente</h3>
                <button 
                  type="button" 
                  onClick={() => setTiendaEditando(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={guardarEdicion} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Nombre del Cliente</label>
                  <input 
                    type="text"
                    required
                    value={tiendaEditando.nombre}
                    onChange={(e) => setTiendaEditando({ ...tiendaEditando, nombre: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Precio Base por Kg ($)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-semibold">$</span>
                    <input 
                      type="number"
                      step="any"
                      inputMode="decimal"
                      required
                      value={tiendaEditando.precioBase}
                      onChange={(e) => setTiendaEditando({ ...tiendaEditando, precioBase: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Ubicación / Dirección</label>
                  <input 
                    type="text"
                    value={tiendaEditando.ubicacion}
                    onChange={(e) => setTiendaEditando({ ...tiendaEditando, ubicacion: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Notas</label>
                  <textarea 
                    value={tiendaEditando.notas}
                    onChange={(e) => setTiendaEditando({ ...tiendaEditando, notas: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                  />
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('¿Eliminar definitivamente esta tienda? No afectará los registros ya guardados en el historial.')) {
                        onEliminarTienda(tiendaEditando.id);
                        setTiendaEditando(null);
                      }
                    }}
                    className="bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 border border-rose-200/50 dark:border-rose-900/50"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Eliminar
                  </button>
                  
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTiendaEditando(null)}
                      className="bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-semibold py-2.5 px-4 rounded-xl text-xs"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Guardar
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* STORE LIST */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
        <div className="divide-y divide-gray-100 dark:divide-slate-800">
          {tiendasFiltradas.length === 0 ? (
            <div className="p-8 text-center text-gray-400 dark:text-slate-500 text-xs font-medium space-y-1">
              <AlertCircle className="w-8 h-8 text-gray-300 dark:text-slate-600 mx-auto" />
              <p>{busqueda ? 'No se encontraron clientes con esa búsqueda.' : 'No tienes clientes en tu catálogo.'}</p>
              <p className="text-[10px] text-gray-400 dark:text-slate-500">
                {busqueda ? 'Prueba con otro término o limpia el buscador.' : 'Registra tu primera tienda para poder armar las hojas de reparto del día.'}
              </p>
            </div>
          ) : (
            tiendasFiltradas.map((tienda) => (
              <div 
                key={tienda.id} 
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-colors ${tienda.activo ? 'hover:bg-gray-50/60 dark:hover:bg-slate-800/40' : 'bg-gray-50/50 dark:bg-slate-950/40 opacity-60'}`}
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${tienda.activo ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-slate-600'}`}></span>
                    <h4 className="font-extrabold text-gray-900 dark:text-white text-sm sm:text-base">{tienda.nombre}</h4>
                  </div>
                  
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-slate-400">
                    {tienda.ubicacion && (
                      <span className="flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 shrink-0" /> {tienda.ubicacion}
                      </span>
                    )}
                    <span className="flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                      <DollarSign className="w-3.5 h-3.5 shrink-0" /> ${tienda.precioBase.toFixed(2)} por Kg
                    </span>
                  </div>

                  {tienda.notas && (
                    <p className="text-[11px] text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-800/80 rounded-lg p-2 italic border-l-2 border-emerald-500 mt-1.5 max-w-xl">
                      "{tienda.notas}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  {/* ACTIVO TOGGLE BUTTON */}
                  <button
                    onClick={() => toggleActivo(tienda)}
                    title={tienda.activo ? 'Desactivar tienda para nuevos repartos' : 'Activar tienda'}
                    className={`p-1.5 rounded-xl transition-colors cursor-pointer ${tienda.activo ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40' : 'text-gray-400 dark:text-slate-500 hover:bg-gray-100 dark:hover:bg-slate-800'}`}
                  >
                    {tienda.activo ? (
                      <ToggleRight className="w-8 h-8" />
                    ) : (
                      <ToggleLeft className="w-8 h-8" />
                    )}
                  </button>

                  <button
                    onClick={() => iniciarEdicion(tienda)}
                    className="p-2.5 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-slate-300 rounded-xl transition-all border border-gray-200/50 dark:border-slate-700/50 cursor-pointer"
                    title="Editar información de cliente"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
