/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ShoppingBag, 
  Trash2, 
  Plus, 
  Minus, 
  Coins, 
  CheckCircle2, 
  Printer, 
  FileText,
  DollarSign,
  Tag,
  RefreshCw,
  Clock,
  ChevronRight,
  User,
  CreditCard,
  Banknote,
  ArrowRight,
  RotateCcw,
  X,
  Keyboard,
  Package,
  CircleHelp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ConfigGeneral, UserAccount, Tienda, POSItem, POSVentaDirecta } from '../types';
import { getLocalDateString } from '../utils/storage';

// =========================================================================
// OPTIMIZED SUB-COMPONENTS (Memoized to prevent render cascades)
// =========================================================================

const ProductCard = React.memo(({ prod, onAdd }: { prod: any, onAdd: (p: any) => void }) => (
  <button
    onClick={() => onAdd(prod)}
    className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/60 p-4 rounded-xl shadow-xs text-left flex flex-col justify-between aspect-[16/11] transition-all hover:bg-slate-50/50 dark:hover:bg-slate-800/40 active:scale-[0.98] cursor-pointer group"
  >
    <div className="flex justify-between items-start">
      <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
        <Tag className="w-4 h-4" />
      </div>
      {prod.esPorPeso && (
        <span className="text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md text-slate-500">
          Por kilo
        </span>
      )}
    </div>
    <div>
      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">{prod.nombre}</h4>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="text-base font-bold text-slate-950 dark:text-white font-mono">${prod.precio.toFixed(2)}</span>
        {prod.esPorPeso && <span className="text-[10px] text-slate-400 font-medium">/kg</span>}
      </div>
    </div>
  </button>
));

const CartItemRow = React.memo(({ item, onUpdate }: { item: POSItem, onUpdate: (id: string, amt: number) => void }) => (
  <motion.div
    layout
    initial={{ opacity: 0, x: 10 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -10 }}
    className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/60 last:border-none"
  >
    <div className="flex-1 min-w-0 pr-2">
      <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{item.nombre}</h5>
      <span className="text-[11px] font-mono text-slate-400">${item.precio.toFixed(2)} c/u</span>
    </div>

    <div className="flex items-center gap-2">
      <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
        <button
          onClick={() => onUpdate(item.id, item.esPorPeso ? -0.5 : -1)}
          className="w-6 h-6 flex items-center justify-center text-slate-500 hover:text-rose-600 cursor-pointer"
        >
          <Minus className="w-3 h-3" />
        </button>
        <span className="w-8 text-center text-xs font-bold font-mono text-slate-900 dark:text-white">
          {item.cantidad}
        </span>
        <button
          onClick={() => onUpdate(item.id, item.esPorPeso ? 0.5 : 1)}
          className="w-6 h-6 flex items-center justify-center text-slate-500 hover:text-emerald-600 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
      <span className="w-14 text-right text-xs font-bold font-mono text-slate-900 dark:text-white">
        ${(item.precio * item.cantidad).toFixed(2)}
      </span>
    </div>
  </motion.div>
));

const RecentSaleItem = React.memo(({ sale }: { sale: POSVentaDirecta }) => (
  <div className="flex justify-between items-center p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/60 dark:border-slate-800">
    <div className="space-y-0.5 min-w-0 pr-2">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">#{sale.id.split('_').pop()}</span>
        <span className="text-[10px] text-slate-400">{sale.fechaHora}</span>
      </div>
      <p className="text-[10px] text-slate-500 truncate">
        {sale.items.map(i => `${i.cantidad}${i.esPorPeso ? 'kg' : 'pz'} ${i.nombre.split(' ')[0]}`).join(', ')}
      </p>
    </div>
    <div className="text-right shrink-0">
      <div className="text-xs font-bold text-slate-900 dark:text-white font-mono">${sale.total.toFixed(2)}</div>
      <span className="text-[10px] font-medium text-emerald-600">{sale.metodoPago}</span>
    </div>
  </div>
));

const PaymentMethodButton = React.memo(({ m, active, onClick }: { m: any, active: boolean, onClick: (id: any) => void }) => (
  <button
    onClick={() => onClick(m.id)}
    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all cursor-pointer ${
      active 
        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold shadow-xs' 
        : 'border-slate-200/80 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium'
    }`}
  >
    <m.icon className="w-4 h-4 mb-1" />
    <span className="text-[11px]">{m.label}</span>
  </button>
));

// =========================================================================
// MAIN POS VIEW COMPONENT
// =========================================================================

interface POSViewProps {
  config: ConfigGeneral;
  user: UserAccount | null;
  isOnline: boolean;
  ventasHoy: POSVentaDirecta[];
  onRegistrarVenta: (venta: POSVentaDirecta) => void;
  tiendas: Tienda[];
}

export default function POSView({ config, user, isOnline, ventasHoy, onRegistrarVenta, tiendas }: POSViewProps) {
  // CORE STATE
  const [cart, setCart] = useState<POSItem[]>([]);
  const [pagoCon, setPagoCon] = useState('');
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'CREDITO'>('EFECTIVO');
  const [clienteSeleccionado, setClienteSeleccionado] = useState<Tienda | null>(null);

  // FLOW STATE
  const [step, setStep] = useState<'CATALOG' | 'CHECKOUT' | 'SUCCESS'>('CATALOG');
  const [showWeightModal, setShowWeightModal] = useState<POSItem | null>(null);
  const [tempWeight, setTempWeight] = useState('');
  const [showOtrosModal, setShowOtrosModal] = useState(false);
  const [otrosDesc, setOtrosDesc] = useState('');
  const [otrosPrecio, setOtrosPrecio] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSale, setLastSale] = useState<POSVentaDirecta | null>(null);

  // Active Catalog based on Config
  const catalog = useMemo(() => [
    { id: 'tortilla_normal', nombre: 'Tortilla Normal (Kg)', precio: config.precioKgDefault, esPorPeso: true, color: 'emerald' },
    { id: 'masa_fresca', nombre: 'Masa de Maíz (Kg)', precio: config.precioMasaDefault ?? 18.00, esPorPeso: true, color: 'orange' },
    { id: 'medio_kg', nombre: 'Paquete ½ Kg (Tortilla)', precio: config.precioKgDefault / 2, esPorPeso: false, color: 'emerald' },
    { id: 'frijol', nombre: 'Frijol Cocido (Pza)', precio: config.precioFrijolDefault, esPorPeso: false, color: 'amber' },
    { id: 'totopos', nombre: 'Totopos Bolsa (Pza)', precio: config.precioTotoposDefault ?? 30, esPorPeso: false, color: 'blue' },
    { id: 'salsas', nombre: 'Salsa Casera (Pza)', precio: config.precioSalsasDefault ?? 20, esPorPeso: false, color: 'rose' },
  ], [config.precioKgDefault, config.precioMasaDefault, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault]);

  // HANDLERS (Memoized)
  const addToCart = useCallback((product: any) => {
    if (product.esPorPeso) {
      setShowWeightModal({ ...product, cantidad: 0 });
      setTempWeight('1.0');
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => {
          if (item.id === product.id) {
            const newQty = item.cantidad + 1;
            return { ...item, cantidad: newQty, subtotal: parseFloat((newQty * item.precio).toFixed(2)) };
          }
          return item;
        });
      }
      return [...prev, { ...product, cantidad: 1, subtotal: product.precio }];
    });
  }, []);

  const confirmWeight = useCallback(() => {
    if (!showWeightModal) return;
    const qty = parseFloat(tempWeight);

    if (isNaN(qty) || qty <= 0 || !isFinite(qty)) {
      alert('Por favor ingresa una cantidad válida mayor a cero.');
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.id === showWeightModal.id);
      if (existing) {
        return prev.map(item => {
          if (item.id === showWeightModal.id) {
            const newQty = item.cantidad + qty;
            return { ...item, cantidad: newQty, subtotal: parseFloat((newQty * item.precio).toFixed(2)) };
          }
          return item;
        });
      }
      return [...prev, { ...showWeightModal, cantidad: qty, subtotal: parseFloat((qty * showWeightModal.precio).toFixed(2)) }];
    });
    setShowWeightModal(null);
  }, [showWeightModal, tempWeight]);

  const handleAddOtros = useCallback(() => {
    const desc = otrosDesc.trim() || 'Otros Productos';
    const price = parseFloat(otrosPrecio) || 0;
    if (price <= 0) return;

    const item: POSItem = {
      id: 'otros_' + Date.now(),
      nombre: desc,
      precio: price,
      cantidad: 1,
      esPorPeso: false,
      subtotal: price
    };

    setCart(prev => [...prev, item]);
    setShowOtrosModal(false);
    setOtrosDesc('');
    setOtrosPrecio('');
  }, [otrosDesc, otrosPrecio]);

  const updateQuantity = useCallback((id: string, amount: number) => {
    setCart(prev => {
      const item = prev.find(i => i.id === id);
      if (!item) return prev;

      const newQty = Math.max(0, item.cantidad + amount);
      if (newQty === 0) {
        return prev.filter(i => i.id !== id);
      }
      return prev.map(i => i.id === id ? { ...i, cantidad: parseFloat(newQty.toFixed(2)), subtotal: parseFloat((newQty * i.precio).toFixed(2)) } : i);
    });
  }, []);

  const handleSetMetodoPago = useCallback((id: any) => setMetodoPago(id), []);

  // COMPUTATIONS
  const subtotal = useMemo(() => {
    if (cart.length === 0) return 0;
    const raw = cart.reduce((acc, curr) => acc + (curr.precio * curr.cantidad), 0);
    return Math.round(raw * 100) / 100;
  }, [cart]);

  const total = subtotal;
  const numericPagoCon = parseFloat(pagoCon) || 0;
  const cambio = numericPagoCon > total ? Math.round((numericPagoCon - total) * 100) / 100 : 0;

  const totalCajaHoy = useMemo(() => {
    if (ventasHoy.length === 0) return 0;
    const raw = ventasHoy.reduce((acc, curr) => acc + curr.total, 0);
    return Math.round(raw * 100) / 100;
  }, [ventasHoy]);

  // CHECKOUT
  const handleCheckout = async () => {
    if (cart.length === 0 || isSaving) return;

    if (metodoPago === 'EFECTIVO' && numericPagoCon < total) {
      alert('El monto recibido es insuficiente.');
      return;
    }

    if (metodoPago === 'CREDITO' && !clienteSeleccionado) {
      alert('Por favor selecciona un cliente para la venta a crédito.');
      return;
    }

    setIsSaving(true);

    try {
      // Calculate Product Quantities for Stock / Production deduction
      let kgTortilla = 0;
      let kgMasa = 0;
      let pzTotopos = 0;
      let pzSalsas = 0;
      let pzFrijol = 0;

      cart.forEach(item => {
        if (item.id === 'tortilla_normal') kgTortilla += item.cantidad;
        else if (item.id === 'medio_kg') kgTortilla += (item.cantidad * 0.5);
        else if (item.id === 'masa_fresca') kgMasa += item.cantidad;
        else if (item.id === 'totopos') pzTotopos += item.cantidad;
        else if (item.id === 'salsas') pzSalsas += item.cantidad;
        else if (item.id === 'frijol') pzFrijol += item.cantidad;
      });

      const now = new Date();
      const nuevaVenta: POSVentaDirecta = {
        id: 'pos_' + Date.now(),
        fecha: getLocalDateString(),
        fechaHora: now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
        fechaCompleta: now.toISOString(),
        items: [...cart],
        subtotal,
        total,
        metodoPago,
        pagoCon: metodoPago === 'EFECTIVO' ? (numericPagoCon || total) : total,
        cambio: metodoPago === 'EFECTIVO' ? cambio : 0,
        cajero: user?.nombre || 'Cajero',
        cajeroUid: user?.uid || user?.userId,
        clienteId: clienteSeleccionado?.id,
        clienteNombre: clienteSeleccionado?.nombre,
        tenantId: user?.tenantId,
        userId: user?.uid,
        totalKgTortilla: Number(kgTortilla.toFixed(3)),
        totalKgMasa: Number(kgMasa.toFixed(3)),
        totalTotopos: Math.round(pzTotopos),
        totalSalsas: Math.round(pzSalsas),
        totalFrijol: Math.round(pzFrijol),
        estado: 'COMPLETADA',
        createdAt: now.toISOString()
      };

      // Perform heavy operations asynchronously or deferred to let UI update
      onRegistrarVenta(nuevaVenta);
      setLastSale(nuevaVenta);
      setStep('SUCCESS');

      // Reset logic for next sale
      setCart([]);
      setPagoCon('');
      setMetodoPago('EFECTIVO');
      setClienteSeleccionado(null);
    } catch (err) {
      alert('Error al registrar la venta. Por favor intenta de nuevo.');
    } finally {
      setIsSaving(false);
    }
  };

  const resetPOS = useCallback(() => {
    setStep('CATALOG');
    setLastSale(null);
  }, []);

  // SUCCESS SCREEN RENDER
  if (step === 'SUCCESS' && lastSale) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl p-8 border border-emerald-100 dark:border-emerald-900/30 shadow-xl text-center space-y-6"
      >
        <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 className="w-12 h-12" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">¡Venta Completada!</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium">El registro se ha guardado correctamente.</p>
        </div>

        <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 space-y-4 text-left">
          <div className="flex justify-between items-center pb-3 border-b border-dashed border-slate-200 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-400 uppercase">Monto Total</span>
            <span className="text-2xl font-mono font-black text-slate-900 dark:text-white">${lastSale.total.toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-400 font-bold uppercase block mb-1">Método</span>
              <span className="font-extrabold text-slate-800 dark:text-slate-200">{lastSale.metodoPago}</span>
            </div>
            {lastSale.metodoPago === 'EFECTIVO' && (
              <div className="text-right">
                <span className="text-slate-400 font-bold uppercase block mb-1">Cambio</span>
                <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-lg">${lastSale.cambio.toFixed(2)}</span>
              </div>
            )}
          </div>
          {lastSale.clienteNombre && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-slate-400 font-bold uppercase block mb-1">Cliente (Crédito)</span>
              <span className="font-extrabold text-blue-600 dark:text-blue-400">{lastSale.clienteNombre}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={resetPOS}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white py-4 px-6 rounded-2xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/20 cursor-pointer uppercase tracking-wider"
          >
            <Plus className="w-5 h-5" />
            <span>Nueva Venta</span>
          </button>
          <button
            onClick={() => window.print()}
            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 py-4 px-6 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-5 h-5" />
            <span>Ticket</span>
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row gap-6 min-h-[calc(100vh-10rem)]">

      {/* LEFT: CATALOG & ACTIONS */}
      <div className="flex-1 space-y-4">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-emerald-600 text-white rounded-lg flex items-center justify-center shrink-0 shadow-xs">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white leading-tight">Punto de Venta</h2>
              <p className="text-[11px] text-slate-400">Venta rápida en mostrador</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-100 dark:bg-slate-800/80 px-3 py-1 rounded-lg border border-slate-200/60 dark:border-slate-700/50 flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <Coins className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-bold font-mono">${totalCajaHoy.toFixed(2)}</span>
            </div>
            {!isOnline && (
              <div className="bg-amber-50 dark:bg-amber-950/20 px-2.5 py-1 rounded-lg border border-amber-200/60 dark:border-amber-800/50 text-amber-700 dark:text-amber-400 text-[10px] font-semibold flex items-center gap-1.5">
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>Offline</span>
              </div>
            )}
          </div>
        </div>

        {/* PRODUCTS GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {catalog.map((prod) => (
            <ProductCard key={prod.id} prod={prod} onAdd={addToCart} />
          ))}

          {/* OTROS BUTTON */}
          <button
            onClick={() => setShowOtrosModal(true)}
            className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-4 rounded-xl text-center flex flex-col items-center justify-center gap-1.5 aspect-[16/11] transition-all hover:bg-slate-50 dark:hover:bg-slate-800/60 active:scale-[0.98] cursor-pointer text-slate-500 dark:text-slate-400"
          >
            <Plus className="w-5 h-5 opacity-60" />
            <span className="text-xs font-semibold">Otro producto</span>
          </button>
        </div>

        {/* RECENT SALES (OWNER/ADMIN ONLY) */}
        {user?.role === 'administrador' && (
          <div className="hidden sm:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5" />
              <span>Ventas Recientes</span>
            </h3>
            <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1 custom-scrollbar">
              {ventasHoy.length > 0 ? (
                ventasHoy.map((v) => <RecentSaleItem key={v.id} sale={v} />)
              ) : (
                <div className="py-6 text-center text-slate-400 text-xs italic">Aún no hay ventas registradas hoy.</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: CART & TOTALS */}
      <div className="w-full md:w-80 lg:w-96 flex flex-col gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:h-full overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/70 dark:bg-slate-950/40">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ticket de Venta</span>
            </h3>
            {cart.length > 0 && (
              <button 
                onClick={() => setCart([])} 
                title="Limpiar ticket"
                className="p-1 text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* CART ITEMS LIST */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-1 min-h-[220px] md:min-h-[280px] custom-scrollbar">
            <AnimatePresence mode="popLayout">
              {cart.length > 0 ? (
                cart.map((item) => (
                  <CartItemRow key={item.id} item={item} onUpdate={updateQuantity} />
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-2 py-12">
                  <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400">
                    <Package className="w-6 h-6" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-500">Ticket vacío</p>
                    <p className="text-[11px] text-slate-400">Selecciona productos a la izquierda</p>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* TOTALS & COBRAR */}
          <div className="p-4 bg-slate-900 dark:bg-slate-950 border-t border-slate-800 space-y-3">
            <div className="flex justify-between items-baseline">
              <span className="text-xs font-medium text-slate-400">Total a pagar</span>
              <div className="flex flex-col items-end">
                <span className="text-2xl font-bold font-mono text-white">${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              disabled={cart.length === 0}
              onClick={() => setStep('CHECKOUT')}
              className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-white py-3 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <span>Cobrar (${total.toFixed(2)})</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL: CHECKOUT & PAYMENT */}
      <AnimatePresence>
        {step === 'CHECKOUT' && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl w-full max-w-md overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800"
            >
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/70 dark:bg-slate-900/50">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Cobrar Venta</h3>
                  <p className="text-xs text-slate-500 font-mono">Total a liquidar: <strong className="text-slate-900 dark:text-white">${total.toFixed(2)}</strong></p>
                </div>
                <button onClick={() => setStep('CATALOG')} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
                {/* PAYMENT METHOD SELECTOR */}
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'EFECTIVO', icon: Banknote, label: 'Efectivo' },
                    { id: 'TARJETA', icon: CreditCard, label: 'Tarjeta' },
                    { id: 'TRANSFERENCIA', icon: RotateCcw, label: 'Transf.' },
                    { id: 'CREDITO', icon: User, label: 'Crédito' }
                  ].map((m) => (
                    <PaymentMethodButton key={m.id} m={m} active={metodoPago === m.id} onClick={handleSetMetodoPago} />
                  ))}
                </div>

                {/* DYNAMIC FLOWS */}
                {metodoPago === 'EFECTIVO' && (
                  <div className="space-y-3 pt-1">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Efectivo Recibido</label>
                      <div className="flex gap-1">
                        {['50', '100', '200', '500'].map(val => (
                          <button
                            key={val}
                            onClick={() => setPagoCon(val)}
                            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2 py-1 rounded-md text-[11px] font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                          >
                            ${val}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative">
                      <DollarSign className="absolute left-3.5 top-3 w-5 h-5 text-emerald-600" />
                      <input
                        autoFocus
                        type="number"
                        inputMode="decimal"
                        value={pagoCon}
                        onChange={e => setPagoCon(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-xl font-bold font-mono focus:border-emerald-500 focus:outline-none transition-all dark:text-white"
                      />
                    </div>

                    {numericPagoCon > total && (
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 rounded-xl text-emerald-800 dark:text-emerald-300 flex justify-between items-center">
                        <span className="text-xs font-medium">Cambio a devolver:</span>
                        <span className="text-xl font-mono font-bold">${cambio.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                )}

                {metodoPago === 'CREDITO' && (
                  <div className="space-y-2 pt-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Seleccionar Cliente a Cuenta</label>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                      {tiendas.filter(t => t.activo).map(t => (
                        <button
                          key={t.id}
                          onClick={() => setClienteSeleccionado(t)}
                          className={`w-full flex justify-between items-center p-3 rounded-xl border transition-all cursor-pointer ${
                            clienteSeleccionado?.id === t.id 
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200' 
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-left">
                            <div className="text-xs font-bold">{t.nombre}</div>
                            <div className="text-[10px] text-slate-400">{t.ubicacion || 'Sin notas'}</div>
                          </div>
                          {clienteSeleccionado?.id === t.id && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(metodoPago === 'TARJETA' || metodoPago === 'TRANSFERENCIA') && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-center space-y-1.5 border border-slate-200 dark:border-slate-700">
                    <CreditCard className="w-6 h-6 text-slate-500 mx-auto" />
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Cobro electrónico por terminal bancaria o SPEI</p>
                    <p className="text-[11px] text-slate-400">Verifica la confirmación de la terminal antes de guardar.</p>
                  </div>
                )}
              </div>

              {/* FINAL ACTION BUTTON */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800">
                <button
                  disabled={isSaving || (metodoPago === 'EFECTIVO' && numericPagoCon < total) || (metodoPago === 'CREDITO' && !clienteSeleccionado)}
                  onClick={handleCheckout}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-50 text-white py-3 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSaving ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Completar Venta</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: WEIGHT INPUT */}
      <AnimatePresence>
        {showWeightModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 w-full max-w-xs shadow-xl border border-slate-200 dark:border-slate-800 text-center space-y-4"
            >
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold text-emerald-600 uppercase">Ingresar Peso</span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{showWeightModal.nombre}</h3>
              </div>

              <div className="relative">
                <input
                  autoFocus
                  type="number"
                  inputMode="decimal"
                  value={tempWeight}
                  onChange={e => setTempWeight(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && confirmWeight()}
                  className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-emerald-500/40 rounded-xl py-3 text-3xl font-bold font-mono text-center focus:border-emerald-500 focus:outline-none transition-all text-slate-950 dark:text-white"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">kg</span>
              </div>

              {/* QUICK WEIGHT BUTTONS */}
              <div className="grid grid-cols-4 gap-1.5">
                {[0.5, 1, 2, 5].map(w => (
                  <button
                    key={w}
                    onClick={() => setTempWeight(w.toString())}
                    className="bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    {w}kg
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <button 
                  onClick={() => setShowWeightModal(null)} 
                  className="flex-1 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmWeight} 
                  className="flex-[2] bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Agregar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: OTROS INPUT */}
      <AnimatePresence>
        {showOtrosModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 w-full max-w-xs shadow-xl border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white text-center">Otro Producto</h3>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-500">Descripción</label>
                  <input
                    type="text"
                    value={otrosDesc}
                    onChange={e => setOtrosDesc(e.target.value)}
                    placeholder="Ej. Bebida, Salsa..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-medium focus:border-emerald-500 focus:outline-none transition-all text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-500">Precio Unitario ($)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-emerald-600" />
                    <input
                      type="number"
                      inputMode="decimal"
                      value={otrosPrecio}
                      onChange={e => setOtrosPrecio(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 pl-8 pr-3 text-xs font-bold font-mono focus:border-emerald-500 focus:outline-none transition-all text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button 
                  onClick={() => setShowOtrosModal(false)} 
                  className="flex-1 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleAddOtros} 
                  className="flex-[2] bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Agregar al Ticket
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #334155;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

    </div>
  );
}
