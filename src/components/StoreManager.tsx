/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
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
  ToggleRight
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

  return (
    <div className="space-y-6 pb-20">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Catálogo de Tiendas</h2>
          <p className="text-xs text-gray-500 mt-0.5">Administra los clientes de reparto, precios preferenciales y rutas</p>
        </div>
        
        <button
          onClick={() => {
            setPrecioBase(config.precioKgDefault);
            setMostrarFormulario(true);
          }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-sm transition-all text-sm active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Registrar Nueva Tienda
        </button>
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
            <form onSubmit={submitAgregar} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm">Nueva Tienda</h3>
                <button 
                  type="button" 
                  onClick={() => setMostrarFormulario(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Nombre de la Tienda / Cliente *</label>
                  <input 
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Abarrotes La Lupita"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Precio Base por Kg ($) *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-semibold text-sm">$</span>
                    <input 
                      type="number"
                      step="any"
                      required
                      value={precioBase}
                      onChange={(e) => setPrecioBase(parseFloat(e.target.value) || 0)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Ubicación / Dirección (Opcional)</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-gray-400">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <input 
                    type="text"
                    value={ubicacion}
                    onChange={(e) => setUbicacion(e.target.value)}
                    placeholder="Ej. Calle 5 de Mayo #24, Col. Centro"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Notas de Reparto (Opcional)</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-gray-400">
                    <FileText className="w-4 h-4" />
                  </span>
                  <textarea 
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    placeholder="Ej. Dejar ticket firmado, o solo entregar los viernes..."
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 min-h-[70px]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-50 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setMostrarFormulario(false)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm active:scale-[0.98] cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Registrar Tienda
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EDIT STORE DIALOG */}
      <AnimatePresence>
        {tiendaEditando && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setTiendaEditando(null)}></div>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl z-10 relative space-y-4"
              id="modal-editar-tienda"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="font-bold text-gray-900 text-base">Editar Tienda</h3>
                <button 
                  type="button" 
                  onClick={() => setTiendaEditando(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={guardarEdicion} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Nombre de la Tienda</label>
                  <input 
                    type="text"
                    required
                    value={tiendaEditando.nombre}
                    onChange={(e) => setTiendaEditando({ ...tiendaEditando, nombre: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Precio Base por Kg ($)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-semibold">$</span>
                    <input 
                      type="number"
                      step="any"
                      required
                      value={tiendaEditando.precioBase}
                      onChange={(e) => setTiendaEditando({ ...tiendaEditando, precioBase: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-7 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Ubicación / Dirección</label>
                  <input 
                    type="text"
                    value={tiendaEditando.ubicacion}
                    onChange={(e) => setTiendaEditando({ ...tiendaEditando, ubicacion: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Notas</label>
                  <textarea 
                    value={tiendaEditando.notas}
                    onChange={(e) => setTiendaEditando({ ...tiendaEditando, notas: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                  />
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('¿Eliminar definitivamente esta tienda? No afectará los registros ya guardados en el historial.')) {
                        onEliminarTienda(tiendaEditando.id);
                        setTiendaEditando(null);
                      }
                    }}
                    className="bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Eliminar
                  </button>
                  
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTiendaEditando(null)}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 px-4 rounded-xl text-xs"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Guardar Cambios
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* STORE LIST */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="divide-y divide-gray-100">
          {tiendas.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-xs font-medium space-y-1">
              <AlertCircle className="w-8 h-8 text-gray-300 mx-auto" />
              <p>No tienes tiendas en tu catálogo.</p>
              <p className="text-[10px] text-gray-400">Registra tu primera tienda para poder armar los repartos del día.</p>
            </div>
          ) : (
            tiendas.map((tienda) => (
              <div 
                key={tienda.id} 
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${tienda.activo ? 'hover:bg-gray-50/40' : 'bg-gray-50/50 opacity-60'}`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${tienda.activo ? 'bg-emerald-500' : 'bg-gray-300'}`}></span>
                    <h4 className="font-bold text-gray-900 text-base">{tienda.nombre}</h4>
                  </div>
                  
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    {tienda.ubicacion && (
                      <span className="flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" /> {tienda.ubicacion}
                      </span>
                    )}
                    <span className="flex items-center gap-1 font-semibold text-emerald-700">
                      <DollarSign className="w-3.5 h-3.5 shrink-0" /> ${tienda.precioBase.toFixed(2)} por Kg base
                    </span>
                  </div>

                  {tienda.notas && (
                    <p className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2.5 italic border-l-2 border-gray-300 mt-2 max-w-xl">
                      "{tienda.notas}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2.5 self-end sm:self-auto shrink-0">
                  {/* ACTIVO TOGGLE BUTTON */}
                  <button
                    onClick={() => toggleActivo(tienda)}
                    title={tienda.activo ? 'Desactivar tienda para nuevos repartos' : 'Activar tienda'}
                    className={`p-2 rounded-xl transition-colors ${tienda.activo ? 'text-emerald-600 hover:bg-emerald-50' : 'text-gray-400 hover:bg-gray-100'}`}
                  >
                    {tienda.activo ? (
                      <ToggleRight className="w-8 h-8" />
                    ) : (
                      <ToggleLeft className="w-8 h-8" />
                    )}
                  </button>

                  <button
                    onClick={() => iniciarEdicion(tienda)}
                    className="p-2.5 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl transition-all border border-gray-200/50"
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
