/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  User, 
  ShoppingBag, 
  DollarSign, 
  Layers, 
  CheckCircle2, 
  Plus, 
  Clock, 
  AlertCircle,
  TrendingDown,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ConfigGeneral, UserAccount } from '../types';

interface CompraRecord {
  id: string;
  fechaHora: string;
  proveedor: string;
  producto: string;
  cantidad: number;
  costoUnitario: number;
  total: number;
  tipo: 'EFECTIVO' | 'CREDITO';
  comprador: string;
}

interface ComprasViewProps {
  config: ConfigGeneral;
  user: UserAccount | null;
  isOnline: boolean;
}

export default function ComprasView({ config, user, isOnline }: ComprasViewProps) {
  // Input states
  const [proveedor, setProveedor] = useState('');
  const [producto, setProducto] = useState('');
  const [cantidad, setCantidad] = useState<string>('');
  const [costo, setCosto] = useState<string>('');
  const [successNotif, setSuccessNotif] = useState<string | null>(null);

  // Purchases list
  const [compras, setCompras] = useState<CompraRecord[]>([]);

  // Pre-defined suggestions for raw materials / suppliers to speed up entry (minimum taps)
  const proveedoresSugeridos = [
    'Minsa / Gruma',
    'Gas Metropolitano',
    'Distribuidora del Centro',
    'Cajas y Empaques S.A.',
    'Papelera del Norte',
    'Comisión Federal de Electricidad'
  ];

  const productosSugeridos = [
    'Harina de Maíz (Saco)',
    'Maíz Blanco (Tto)',
    'Gas Licuado L.P. (L)',
    'Papel Grado Alimenticio (Kg)',
    'Cal Hidratada (Saco)',
    'Bolsas para Tortilla (Millar)',
    'Antiadherente Térmico (Pza)',
    'Servicio de Agua potable'
  ];

  // Load existing purchases
  useEffect(() => {
    const saved = localStorage.getItem('t_control_compras');
    if (saved) {
      setCompras(JSON.parse(saved));
    } else {
      // Seed initial high-quality purchase records for demo consistency
      const seed: CompraRecord[] = [
        {
          id: 'compra_1',
          fechaHora: new Date(Date.now() - 3600000 * 4).toLocaleString('es-MX', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }),
          proveedor: 'Minsa / Gruma',
          producto: 'Harina de Maíz (Saco)',
          cantidad: 20,
          costoUnitario: 310.00,
          total: 6200.00,
          tipo: 'EFECTIVO',
          comprador: user?.nombre || 'Administrador'
        },
        {
          id: 'compra_2',
          fechaHora: new Date(Date.now() - 3600000 * 24).toLocaleString('es-MX', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }),
          proveedor: 'Gas Metropolitano',
          producto: 'Gas Licuado L.P. (L)',
          cantidad: 450,
          costoUnitario: 11.20,
          total: 5040.00,
          tipo: 'CREDITO',
          comprador: user?.nombre || 'Administrador'
        }
      ];
      localStorage.setItem('t_control_compras', JSON.stringify(seed));
      setCompras(seed);
    }
  }, [user]);

  // Compute total automatically
  const totalCalculado = parseFloat((Number(cantidad || 0) * Number(costo || 0)).toFixed(2));

  // Handler for adding a purchase
  const registrarCompra = (tipo: 'EFECTIVO' | 'CREDITO') => {
    if (!proveedor.trim()) {
      alert('Por favor introduce o selecciona un Proveedor.');
      return;
    }
    if (!producto.trim()) {
      alert('Por favor introduce o selecciona un Producto.');
      return;
    }
    if (!cantidad || Number(cantidad) <= 0) {
      alert('La cantidad debe ser mayor a cero.');
      return;
    }
    if (!costo || Number(costo) <= 0) {
      alert('El costo unitario debe ser mayor a cero.');
      return;
    }

    const nuevaCompra: CompraRecord = {
      id: 'compra_' + Date.now(),
      fechaHora: new Date().toLocaleString('es-MX', { 
        hour: '2-digit', 
        minute: '2-digit', 
        day: '2-digit', 
        month: 'short' 
      }),
      proveedor: proveedor.trim(),
      producto: producto.trim(),
      cantidad: Number(cantidad),
      costoUnitario: Number(costo),
      total: totalCalculado,
      tipo,
      comprador: user?.nombre || 'Administrador'
    };

    // Update local list
    const updatedCompras = [nuevaCompra, ...compras];
    setCompras(updatedCompras);
    localStorage.setItem('t_control_compras', JSON.stringify(updatedCompras));

    // Register into Audit logs and Timeline events so it updates the whole dashboard flow
    const auditLogs = JSON.parse(localStorage.getItem('t_control_audit_logs') || '[]');
    const timeline = JSON.parse(localStorage.getItem('t_control_timeline_events') || '[]');

    const newAuditLog = {
      id: 'audit-' + Date.now(),
      fecha: new Date().toISOString(),
      usuario: user?.nombre || 'Administrador',
      rol: user?.role || 'administrador',
      evento: 'REGISTRO_COMPRA',
      descripcion: `Se registró compra de ${cantidad} ${producto} a ${proveedor} por un total de $${totalCalculado.toFixed(2)} (${tipo}).`,
      metadata: nuevaCompra
    };

    const newTimelineEvent = {
      id: 'time-' + Date.now(),
      fecha: new Date().toISOString(),
      tipo: 'COMPRA',
      titulo: `Compra registrada: $${totalCalculado.toFixed(2)}`,
      subtitulo: `${proveedor} - ${producto} (${tipo === 'EFECTIVO' ? 'Efectivo' : 'A Crédito'})`,
      detalles: `Cantidad: ${cantidad} x $${Number(costo).toFixed(2)} c/u.`
    };

    localStorage.setItem('t_control_audit_logs', JSON.stringify([newAuditLog, ...auditLogs]));
    localStorage.setItem('t_control_timeline_events', JSON.stringify([newTimelineEvent, ...timeline]));

    // Trigger success state and clean inputs
    setSuccessNotif(`Compra registrada exitosamente como pago en ${tipo === 'EFECTIVO' ? 'Efectivo' : 'Crédito'}`);
    setProveedor('');
    setProducto('');
    setCantidad('');
    setCosto('');

    setTimeout(() => {
      setSuccessNotif(null);
    }, 4000);
  };

  const eliminarCompra = (id: string) => {
    if (confirm('¿Deseas eliminar este registro de compra?')) {
      const filtered = compras.filter(c => c.id !== id);
      setCompras(filtered);
      localStorage.setItem('t_control_compras', JSON.stringify(filtered));
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 py-4 px-2 font-sans pb-16">
      
      {/* Title block */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <span className="text-[10px] font-mono font-extrabold uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-md">
            Materia Prima y Suministros
          </span>
          <h2 className="text-xl font-black text-slate-950 dark:text-white uppercase tracking-tight mt-1.5">
            Módulo de Compras
          </h2>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Registra egresos e insumos de la tortillería al instante.
          </p>
        </div>
      </div>

      {/* SUCCESS BANNER */}
      <AnimatePresence>
        {successNotif && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-emerald-500/15 border border-emerald-500/25 p-3.5 rounded-2xl flex items-center gap-2 text-emerald-800 dark:text-emerald-400 text-xs font-bold"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successNotif}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CORE ENTRY FORM CARD */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-5">
        
        {/* Supplier Selector */}
        <div className="space-y-2">
          <label className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-emerald-600" />
            Proveedor
          </label>
          <input 
            type="text"
            placeholder="Escribe el nombre del proveedor..."
            value={proveedor}
            onChange={e => setProveedor(e.target.value)}
            className="w-full bg-slate-50/50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 rounded-2xl px-4 py-3 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {/* Quick-select chips */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {proveedoresSugeridos.map(p => (
              <button
                key={p}
                onClick={() => setProveedor(p)}
                className={`text-[9px] font-extrabold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${proveedor === p ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-850 text-slate-500 border-gray-100 dark:border-slate-800'}`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Product Selector */}
        <div className="space-y-2">
          <label className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
            Producto comprado
          </label>
          <input 
            type="text"
            placeholder="Escribe o selecciona un insumo o suministro..."
            value={producto}
            onChange={e => setProducto(e.target.value)}
            className="w-full bg-slate-50/50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 rounded-2xl px-4 py-3 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {/* Quick-select chips */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {productosSugeridos.map(p => (
              <button
                key={p}
                onClick={() => setProducto(p)}
                className={`text-[9px] font-extrabold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${producto === p ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-850 text-slate-500 border-gray-100 dark:border-slate-800'}`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Quantity, Cost & Live Auto-computed Total */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          
          <div className="space-y-1.5">
            <label className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-emerald-600" />
              Cantidad
            </label>
            <input 
              type="number"
              placeholder="0.00"
              value={cantidad}
              onChange={e => setCantidad(e.target.value)}
              className="w-full bg-slate-50/50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 rounded-2xl px-4 py-3 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
              Costo Unitario ($)
            </label>
            <input 
              type="number"
              placeholder="0.00"
              value={costo}
              onChange={e => setCosto(e.target.value)}
              className="w-full bg-slate-50/50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 rounded-2xl px-4 py-3 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Autocomputed read-only total box */}
          <div className="bg-slate-50 dark:bg-slate-950/50 rounded-2xl p-4 border border-dashed border-gray-200 dark:border-slate-800/80 flex flex-col justify-center">
            <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Total Calculado
            </span>
            <span className="text-xl font-mono font-black text-slate-950 dark:text-white mt-1">
              ${totalCalculado.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

        </div>

        {/* DUAL CTA BUTTONS */}
        <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
          
          <button
            onClick={() => registrarCompra('EFECTIVO')}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white py-3.5 px-4 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Botón Comprar</span>
          </button>

          <button
            onClick={() => registrarCompra('CREDITO')}
            className="flex-1 bg-slate-900 hover:bg-slate-800 active:scale-98 text-white py-3.5 px-4 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Clock className="w-4 h-4" />
            <span>Botón Guardar como Crédito</span>
          </button>

        </div>

      </div>

      {/* SIMPLE HISTORY LIST */}
      {compras.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">
            Compras Recientes
          </h3>

          <div className="space-y-2">
            {compras.map((c) => (
              <div 
                key={c.id}
                className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 p-4 rounded-2xl shadow-xs flex justify-between items-center text-xs transition-all hover:border-slate-200 dark:hover:border-slate-800/80"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-800 dark:text-slate-100">{c.producto}</span>
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${c.tipo === 'EFECTIVO' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400'}`}>
                      {c.tipo === 'EFECTIVO' ? 'Efectivo' : 'Crédito'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">
                    Proveedor: <span className="font-semibold text-slate-600 dark:text-slate-300">{c.proveedor}</span> • {c.cantidad} unidades • {c.fechaHora}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="font-mono text-xs font-black text-slate-950 dark:text-white">
                      ${c.total.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <button 
                    onClick={() => eliminarCompra(c.id)}
                    className="p-2 hover:bg-rose-50 hover:text-rose-600 rounded-lg text-slate-400 transition-colors cursor-pointer"
                    title="Eliminar registro"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
