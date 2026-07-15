/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
  Clock
} from 'lucide-react';
import { ConfigGeneral, UserAccount } from '../types';

interface POSItem {
  id: string;
  nombre: string;
  precio: number;
  cantidad: number;
  esPorPeso: boolean;
}

interface POSVentaDirecta {
  id: string;
  fechaHora: string;
  items: POSItem[];
  subtotal: number;
  total: number;
  pagoCon: number;
  cambio: number;
  cajero: string;
}

interface POSViewProps {
  config: ConfigGeneral;
  user: UserAccount | null;
  isOnline: boolean;
}

export default function POSView({ config, user, isOnline }: POSViewProps) {
  const [cart, setCart] = useState<POSItem[]>([]);
  const [ventasHoy, setVentasHoy] = useState<POSVentaDirecta[]>([]);
  const [pagoCon, setPagoCon] = useState('');
  const [successNotif, setSuccessNotif] = useState<string | null>(null);

  // Active Catalog based on Config
  const catalog = [
    { id: 'tortilla_normal', nombre: 'Tortilla Normal (Kg)', precio: config.precioKgDefault, esPorPeso: true },
    { id: 'medio_kg', nombre: 'Paquete ½ Kg (Tortilla)', precio: config.precioKgDefault / 2, esPorPeso: false },
    { id: 'frijol', nombre: 'Frijol Cocido (Pza)', precio: config.precioFrijolDefault, esPorPeso: false },
    { id: 'totopos', nombre: 'Totopos Bolsa (Pza)', precio: config.precioTotoposDefault ?? 30, esPorPeso: false },
    { id: 'salsas', nombre: 'Salsa Casera (Pza)', precio: config.precioSalsasDefault ?? 20, esPorPeso: false },
    { id: 'otros', nombre: 'Otros Productos ($)', precio: 1, esPorPeso: true },
  ];

  useEffect(() => {
    const saved = localStorage.getItem('t_control_pos_sales');
    if (saved) {
      setVentasHoy(JSON.parse(saved));
    } else {
      // Seed initial mock direct sales for presentation
      const seed: POSVentaDirecta[] = [
        {
          id: 'pos_1',
          fechaHora: new Date(Date.now() - 1500000).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
          items: [
            { id: 'tortilla_normal', nombre: 'Tortilla Normal (Kg)', precio: config.precioKgDefault, cantidad: 2.5, esPorPeso: true },
            { id: 'frijol', nombre: 'Frijol Cocido (Pza)', precio: config.precioFrijolDefault, cantidad: 1, esPorPeso: false }
          ],
          subtotal: (2.5 * config.precioKgDefault) + config.precioFrijolDefault,
          total: (2.5 * config.precioKgDefault) + config.precioFrijolDefault,
          pagoCon: 100,
          cambio: 100 - ((2.5 * config.precioKgDefault) + config.precioFrijolDefault),
          cajero: user?.nombre || 'Cajero'
        }
      ];
      localStorage.setItem('t_control_pos_sales', JSON.stringify(seed));
      setVentasHoy(seed);
    }
  }, [config, user]);

  const addToCart = (product: typeof catalog[0]) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      setCart(cart.map(item => 
        item.id === product.id 
          ? { ...item, cantidad: item.cantidad + (product.esPorPeso ? 0.5 : 1) } 
          : item
      ));
    } else {
      setCart([...cart, { ...product, cantidad: product.esPorPeso ? 1 : 1 }]);
    }
  };

  const updateQuantity = (id: string, amount: number) => {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    const newQty = item.cantidad + amount;
    if (newQty <= 0) {
      setCart(cart.filter(i => i.id !== id));
    } else {
      setCart(cart.map(i => i.id === id ? { ...i, cantidad: newQty } : i));
    }
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  // Computations
  const totalCart = cart.reduce((acc, curr) => acc + (curr.precio * curr.cantidad), 0);
  const numericPagoCon = parseFloat(pagoCon) || 0;
  const changeResult = numericPagoCon > totalCart ? (numericPagoCon - totalCart) : 0;

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    if (numericPagoCon > 0 && numericPagoCon < totalCart) {
      alert('El efectivo recibido es menor al total de la venta.');
      return;
    }

    const nuevaVenta: POSVentaDirecta = {
      id: 'pos_' + Date.now(),
      fechaHora: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
      items: [...cart],
      subtotal: totalCart,
      total: totalCart,
      pagoCon: numericPagoCon || totalCart,
      cambio: changeResult,
      cajero: user?.nombre || 'Cajero de Turno'
    };

    const nuevasVentas = [nuevaVenta, ...ventasHoy];
    setVentasHoy(nuevasVentas);
    localStorage.setItem('t_control_pos_sales', JSON.stringify(nuevasVentas));

    // Reset states
    setCart([]);
    setPagoCon('');
    
    setSuccessNotif(`Venta de $${totalCart.toFixed(2)} registrada correctamente.`);
    setTimeout(() => setSuccessNotif(null), 4000);
  };

  const totalCajaHoy = ventasHoy.reduce((acc, curr) => acc + curr.total, 0);

  return (
    <div className="space-y-6">
      
      {/* POS Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
            💰 Punto de Venta de Mostrador / POS
          </h2>
          <p className="text-xs text-slate-500 font-medium font-mono">
            Ventas rápidas de mostrador para clientes que compran directo en sucursal
          </p>
        </div>

        <div className="bg-emerald-600/10 border border-emerald-500/25 px-4 py-2 rounded-2xl flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider shadow-sm">
          <Coins className="w-4 h-4 shrink-0" />
          <span>Fondo de Caja: <strong className="font-black text-slate-900 dark:text-white">${totalCajaHoy.toFixed(2)}</strong></span>
        </div>
      </div>

      {successNotif && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 flex items-start gap-2.5 text-emerald-600 dark:text-emerald-400 text-xs font-bold shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successNotif}</span>
        </div>
      )}

      {/* POS Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Catalog Items Column */}
        <div className="lg:col-span-7 space-y-4">
          <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Catálogo de Mostrador</span>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {catalog.map((prod) => (
              <button
                key={prod.id}
                onClick={() => addToCart(prod)}
                className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800/80 hover:border-emerald-500/50 p-4 rounded-2xl shadow-sm text-left flex flex-col justify-between aspect-video transition-all hover:scale-[1.02] cursor-pointer"
              >
                <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0 w-8 h-8 flex items-center justify-center mb-2">
                  <Tag className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1 leading-snug">{prod.nombre}</h4>
                  <p className="text-[13px] font-black text-slate-950 dark:text-white font-mono mt-1">
                    ${prod.precio.toFixed(2)}
                    {prod.esPorPeso && prod.id !== 'otros' && <span className="text-[10px] text-slate-400 font-medium">/Kg</span>}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Today's POS Sales History */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs">
            <h4 className="text-xs font-extrabold text-slate-950 dark:text-white uppercase tracking-wider mb-3">Ventas de Mostrador del Turno</h4>
            
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {ventasHoy.length > 0 ? (
                ventasHoy.map((v) => (
                  <div key={v.id} className="py-2.5 px-3 bg-slate-50 dark:bg-slate-950 rounded-xl flex justify-between items-center text-xs border border-gray-100 dark:border-slate-850 font-mono">
                    <div className="space-y-1 font-sans">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{v.fechaHora}</span>
                      </div>
                      <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        {v.items.map(i => `${i.cantidad}${i.esPorPeso ? 'kg' : 'pz'} ${i.nombre.split(' ')[0]}`).join(', ')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-slate-950 dark:text-white text-xs">${v.total.toFixed(2)}</div>
                      <span className="text-[9px] font-semibold text-slate-400 font-sans">Efectivo</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-slate-400 font-mono text-xs">
                  Sin ventas directas en este turno
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Active Ticket Column */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between min-h-[480px]">
          <div>
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                <span>Ticket de Venta</span>
              </span>
              {cart.length > 0 && (
                <button
                  onClick={() => setCart([])}
                  className="text-[10px] text-rose-500 hover:text-rose-600 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Vaciar</span>
                </button>
              )}
            </div>

            {/* Ticket items list */}
            <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
              {cart.length > 0 ? (
                cart.map((item) => (
                  <div key={item.id} className="flex justify-between items-center text-xs">
                    <div className="flex-1 min-w-0 pr-2">
                      <h5 className="font-bold text-slate-800 dark:text-slate-200 truncate">{item.nombre}</h5>
                      <span className="font-mono text-[10px] text-slate-400 font-semibold">${item.precio.toFixed(2)} c/u</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center bg-slate-100 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-lg p-0.5">
                        <button
                          onClick={() => updateQuantity(item.id, item.esPorPeso ? -0.5 : -1)}
                          className="p-1 hover:text-rose-500 rounded-md cursor-pointer text-slate-400"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono font-black text-center min-w-[32px] text-slate-850 dark:text-slate-100 px-1">
                          {item.cantidad}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, item.esPorPeso ? 0.5 : 1)}
                          className="p-1 hover:text-emerald-500 rounded-md cursor-pointer text-slate-400"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono font-black text-right min-w-[54px] text-slate-950 dark:text-white">
                        ${(item.precio * item.cantidad).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-16 text-center text-slate-400 font-mono text-xs flex flex-col items-center justify-center gap-2">
                  <ShoppingBag className="w-10 h-10 stroke-[1.2] text-slate-300" />
                  <span>Ticket vacío. Selecciona productos a la izquierda</span>
                </div>
              )}
            </div>
          </div>

          {/* Checkout Totals block */}
          <div className="mt-6 border-t border-gray-100 dark:border-slate-800 pt-4 space-y-4">
            
            <div className="flex justify-between items-baseline font-mono">
              <span className="text-xs font-bold text-slate-400 uppercase font-sans">Total a Cobrar</span>
              <strong className="text-2xl font-black text-slate-950 dark:text-white">${totalCart.toFixed(2)}</strong>
            </div>

            {/* Change calculator form */}
            {totalCart > 0 && (
              <form onSubmit={handleCheckout} className="space-y-3.5 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-gray-100 dark:border-slate-850">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Efectivo Recibido</label>
                  <div className="flex gap-1.5 font-mono">
                    {['20', '50', '100', '200'].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setPagoCon(val)}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 px-2 py-0.5 rounded-lg text-[10px] font-extrabold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                      >
                        ${val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 w-4 h-4 text-emerald-600" />
                  <input 
                    type="number"
                    placeholder="Monto de efectivo"
                    value={pagoCon}
                    onChange={e => setPagoCon(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-9 pr-4 text-xs text-slate-900 dark:text-white font-extrabold tracking-wide focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {numericPagoCon > totalCart && (
                  <div className="flex justify-between items-center font-mono pt-1 text-emerald-600 dark:text-emerald-400">
                    <span className="text-[10px] font-extrabold font-sans uppercase">Cambio a Entregar:</span>
                    <strong className="text-sm font-black">${changeResult.toFixed(2)}</strong>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white py-3 px-4 rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-950/25 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Cobrar y Registrar Venta</span>
                </button>
              </form>
            )}

            {cart.length > 0 && totalCart === 0 && (
              <button
                onClick={handleCheckout}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white py-3 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Registrar Venta</span>
              </button>
            )}
          </div>

        </div>
      </div>

    </div>
  );
}
