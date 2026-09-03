/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Scale,
  Hash,
  AlertCircle,
  X,
  Smartphone,
  Layers,
  ArrowRight,
  Cloud,
  CloudOff
} from 'lucide-react';
import { ConfigGeneral, UserAccount, POSItem, POSVentaDirecta } from '../types';
import { 
  getPOSSales, 
  savePOSSales, 
  getSyncQueue, 
  enqueueSyncOperation, 
  recordInventoryMovementsForSale, 
  recordCashTransactionForSale 
} from '../utils/storage';
import { 
  setFirebasePOSVenta, 
  processPOSSyncQueue 
} from '../lib/firebase';

interface POSViewProps {
  config: ConfigGeneral;
  user: UserAccount | null;
  isOnline: boolean;
}

export default function POSView({ config, user, isOnline }: POSViewProps) {
  const [cart, setCart] = useState<POSItem[]>([]);
  const [ventasHoy, setVentasHoy] = useState<POSVentaDirecta[]>([]);
  const [pagoCon, setPagoCon] = useState('');
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'>('EFECTIVO');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotif, setSuccessNotif] = useState<string | null>(null);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [pendingOpsCount, setPendingOpsCount] = useState(0);

  // Modal / Quick Entry State for Weighted Products (Decimal kg & Direct $ Amount)
  const [activeWeightedProduct, setActiveWeightedProduct] = useState<{
    id: string;
    nombre: string;
    precio: number;
    esPorPeso: boolean;
  } | null>(null);
  const [quickMode, setQuickMode] = useState<'PESO' | 'DINERO'>('PESO');
  const [quickInputVal, setQuickInputVal] = useState<string>('1.000');
  const quickInputRef = useRef<HTMLInputElement>(null);

  // Active Catalog based on Config
  const catalog = useMemo(() => [
    { id: 'tortilla_normal', nombre: 'Tortilla Normal (Kg)', precio: config.precioKgDefault, esPorPeso: true, color: 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20' },
    { id: 'masa_fresca', nombre: 'Masa de Maíz (Kg)', precio: config.precioMasaDefault ?? 18.00, esPorPeso: true, color: 'border-amber-500/40 bg-amber-50/50 dark:bg-amber-950/20' },
    { id: 'medio_kg', nombre: 'Paquete ½ Kg (Tortilla)', precio: Number((config.precioKgDefault / 2).toFixed(2)), esPorPeso: false, color: 'border-blue-500/40 bg-blue-50/50 dark:bg-blue-950/20' },
    { id: 'frijol', nombre: 'Frijol Cocido (Pza)', precio: config.precioFrijolDefault, esPorPeso: false, color: 'border-purple-500/40 bg-purple-50/50 dark:bg-purple-950/20' },
    { id: 'totopos', nombre: 'Totopos Bolsa (Pza)', precio: config.precioTotoposDefault ?? 30, esPorPeso: false, color: 'border-orange-500/40 bg-orange-50/50 dark:bg-orange-950/20' },
    { id: 'salsas', nombre: 'Salsa Casera (Pza)', precio: config.precioSalsasDefault ?? 20, esPorPeso: false, color: 'border-rose-500/40 bg-rose-50/50 dark:bg-rose-950/20' },
    { id: 'otros', nombre: 'Otros Productos ($)', precio: 1, esPorPeso: true, color: 'border-slate-500/40 bg-slate-50/50 dark:bg-slate-950/20' },
  ], [config]);

  const refreshPendingCount = () => {
    const queue = getSyncQueue(user?.tenantId);
    const pending = queue.filter(op => op.status === 'PENDIENTE' || op.status === 'ERROR');
    setPendingOpsCount(pending.length);
  };

  // Load Sales History (Scoped by Tenant) & Flush Sync Queue
  useEffect(() => {
    const sales = getPOSSales(user?.tenantId);
    setVentasHoy(sales);
    refreshPendingCount();

    if (isOnline && user?.tenantId) {
      processPOSSyncQueue(user.tenantId, user.uid || user.userId).then((res) => {
        refreshPendingCount();
        if (res.processed > 0) {
          setVentasHoy(getPOSSales(user.tenantId));
        }
      }).catch(err => {
        console.warn('Sync queue background run deferred:', err);
      });
    }
  }, [config, user, isOnline]);

  // Listen for real-time downward sync from Firestore across devices
  useEffect(() => {
    const handleRemoteSync = () => {
      setVentasHoy(getPOSSales(user?.tenantId));
      refreshPendingCount();
    };
    window.addEventListener('t_control_pos_sync', handleRemoteSync);
    return () => {
      window.removeEventListener('t_control_pos_sync', handleRemoteSync);
    };
  }, [user?.tenantId]);

  // Handle Quick Modal Input focus
  useEffect(() => {
    if (activeWeightedProduct && quickInputRef.current) {
      quickInputRef.current.focus();
      quickInputRef.current.select();
    }
  }, [activeWeightedProduct, quickMode]);

  // Add standard product or open modal for weighted products
  const handleProductSelect = (product: typeof catalog[0]) => {
    setErrorMessage(null);
    if (product.esPorPeso) {
      setActiveWeightedProduct(product);
      setQuickMode('PESO');
      setQuickInputVal('1.000');
    } else {
      addProductDirectly(product, 1);
    }
  };

  // Direct addition to cart with precise subtotal math
  const addProductDirectly = (product: typeof catalog[0], qty: number) => {
    if (qty <= 0) return;
    const existingIndex = cart.findIndex(item => item.id === product.id);
    if (existingIndex >= 0) {
      const updated = [...cart];
      const newQty = Number((updated[existingIndex].cantidad + qty).toFixed(3));
      const newSubtotal = Math.round(newQty * updated[existingIndex].precio * 100) / 100;
      updated[existingIndex] = {
        ...updated[existingIndex],
        cantidad: newQty,
        subtotal: newSubtotal
      };
      setCart(updated);
    } else {
      const subtotal = Math.round(qty * product.precio * 100) / 100;
      setCart([...cart, {
        id: product.id,
        nombre: product.nombre,
        precio: product.precio,
        cantidad: qty,
        esPorPeso: product.esPorPeso,
        subtotal
      }]);
    }
  };

  // Confirm Quick Weighted Modal
  const confirmQuickProduct = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeWeightedProduct) return;

    const parsed = parseFloat(quickInputVal);
    if (isNaN(parsed) || parsed <= 0) {
      setErrorMessage('Por favor ingresa una cantidad o importe válido mayor a 0');
      return;
    }

    let calculatedQty = 0;
    if (quickMode === 'PESO') {
      calculatedQty = Number(parsed.toFixed(3));
    } else {
      // Venta por importe en dinero ($)
      if (activeWeightedProduct.precio <= 0) {
        calculatedQty = parsed;
      } else {
        calculatedQty = Number((parsed / activeWeightedProduct.precio).toFixed(3));
      }
    }

    if (calculatedQty <= 0) {
      setErrorMessage('La cantidad calculada es inválida');
      return;
    }

    addProductDirectly(activeWeightedProduct, calculatedQty);
    setActiveWeightedProduct(null);
  };

  // Quantity updates with precise decimal support
  const updateQuantity = (id: string, delta: number) => {
    setErrorMessage(null);
    const item = cart.find(i => i.id === id);
    if (!item) return;

    const newQty = Number((item.cantidad + delta).toFixed(3));
    if (newQty <= 0) {
      setCart(cart.filter(i => i.id !== id));
    } else {
      const newSubtotal = Math.round(newQty * item.precio * 100) / 100;
      setCart(cart.map(i => i.id === id ? { ...i, cantidad: newQty, subtotal: newSubtotal } : i));
    }
  };

  const setExactQuantity = (id: string, exactQtyStr: string) => {
    setErrorMessage(null);
    const item = cart.find(i => i.id === id);
    if (!item) return;

    const parsed = parseFloat(exactQtyStr);
    if (isNaN(parsed) || parsed <= 0) {
      setCart(cart.filter(i => i.id !== id));
    } else {
      const newQty = Number(parsed.toFixed(3));
      const newSubtotal = Math.round(newQty * item.precio * 100) / 100;
      setCart(cart.map(i => i.id === id ? { ...i, cantidad: newQty, subtotal: newSubtotal } : i));
    }
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
    setErrorMessage(null);
  };

  // Computations (Rounding safely in cents to avoid float drift)
  const totalCart = useMemo(() => {
    const sumCents = cart.reduce((acc, curr) => acc + Math.round(curr.subtotal * 100), 0);
    return sumCents / 100;
  }, [cart]);

  const numericPagoCon = parseFloat(pagoCon) || 0;
  const changeResult = useMemo(() => {
    if (numericPagoCon > totalCart) {
      return Math.round((numericPagoCon - totalCart) * 100) / 100;
    }
    return 0;
  }, [numericPagoCon, totalCart]);

  // Robust checkout with Anti-Double-Click & Multi-Tenant Scoping
  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (cart.length === 0) {
      setErrorMessage('El ticket de venta está vacío.');
      return;
    }

    if (isSubmitting) return; // Prevent concurrent executions

    if (metodoPago === 'EFECTIVO' && numericPagoCon > 0 && numericPagoCon < totalCart) {
      const faltante = (totalCart - numericPagoCon).toFixed(2);
      setErrorMessage(`Pago insuficiente: Faltan $${faltante} para cubrir el total de la venta.`);
      return;
    }

    setIsSubmitting(true);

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

      // 1. Generate Idempotent Unique Sale Record using crypto.randomUUID when available
      const uniqueSuffix = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').substring(0, 10)
        : Math.random().toString(36).substring(2, 10);
      const uniqueId = `pos_${Date.now()}_${uniqueSuffix}`;
      const now = new Date();
      const nuevaVenta: POSVentaDirecta = {
        id: uniqueId,
        fechaHora: now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
        fechaCompleta: now.toISOString(),
        items: [...cart],
        subtotal: totalCart,
        total: totalCart,
        pagoCon: metodoPago === 'EFECTIVO' ? (numericPagoCon || totalCart) : totalCart,
        cambio: metodoPago === 'EFECTIVO' ? changeResult : 0,
        metodoPago,
        cajero: user?.nombre || 'Cajero de Mostrador',
        cajeroUid: user?.uid || user?.userId || 'unknown',
        tenantId: user?.tenantId || 'general',
        totalKgTortilla: Number(kgTortilla.toFixed(3)),
        totalKgMasa: Number(kgMasa.toFixed(3)),
        totalTotopos: Math.round(pzTotopos),
        totalSalsas: Math.round(pzSalsas),
        totalFrijol: Math.round(pzFrijol),
        estado: 'COMPLETADA',
        synced: false,
        syncStatus: 'PENDIENTE',
        createdAt: now.toISOString()
      };

      // 2. Persistencia Local Scoped (Offline-First Inmediata)
      const nuevasVentas = [nuevaVenta, ...ventasHoy];
      setVentasHoy(nuevasVentas);
      savePOSSales(nuevasVentas, user?.tenantId);

      // 3. Registrar Movimientos de Inventario (IDEMPOTENTE por ventaId)
      recordInventoryMovementsForSale(nuevaVenta, user?.tenantId);

      // 4. Registrar Movimiento en Caja / Ledger (IDEMPOTENTE por ventaId)
      recordCashTransactionForSale(nuevaVenta, user?.tenantId);

      // 5. Encolar en Sync Queue (IDEMPOTENTE por entityId)
      enqueueSyncOperation({
        tenantId: nuevaVenta.tenantId,
        entity: 'pos_venta',
        entityId: nuevaVenta.id,
        operation: 'CREATE',
        payload: nuevaVenta
      }, user?.tenantId);

      refreshPendingCount();

      // 6. Si hay conexión a internet, sincronizar con Firestore en segundo plano
      if (isOnline) {
        setFirebasePOSVenta(nuevaVenta, nuevaVenta.tenantId, user?.uid || user?.userId).then(res => {
          if (res.success) {
            const currentSales = getPOSSales(user?.tenantId);
            const updated = currentSales.map(v => v.id === nuevaVenta.id ? { ...v, synced: true, syncStatus: 'SINCRONIZADA' as const } : v);
            savePOSSales(updated, user?.tenantId);
            setVentasHoy(updated);
          }
          refreshPendingCount();
        }).catch(err => {
          console.warn('Sync en segundo plano diferido:', err);
          refreshPendingCount();
        });
      }

      // 7. Clear Cart & Reset Form
      setCart([]);
      setPagoCon('');
      setMetodoPago('EFECTIVO');
      setSuccessNotif(`¡Venta de $${totalCart.toFixed(2)} registrada con éxito! ${changeResult > 0 ? `(Cambio: $${changeResult.toFixed(2)})` : ''}`);
      setTimeout(() => setSuccessNotif(null), 4000);
    } catch (err) {
      console.error('Error during POS checkout:', err);
      setErrorMessage('Ocurrió un error al registrar la venta. Por favor intenta de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleManualSync = async () => {
    if (syncingQueue || !user?.tenantId) return;
    setSyncingQueue(true);
    try {
      const res = await processPOSSyncQueue(user.tenantId, user.uid || user.userId);
      refreshPendingCount();
      setVentasHoy(getPOSSales(user.tenantId));
      if (res.processed > 0) {
        setSuccessNotif(`Sincronización completada: ${res.processed} operaciones sincronizadas con éxito.`);
        setTimeout(() => setSuccessNotif(null), 3500);
      }
    } catch (e) {
      setErrorMessage('Error al sincronizar operaciones pendientes.');
    } finally {
      setSyncingQueue(false);
    }
  };

  const totalCajaHoy = useMemo(() => {
    const totalCents = ventasHoy.reduce((acc, curr) => acc + Math.round(curr.total * 100), 0);
    return totalCents / 100;
  }, [ventasHoy]);

  const cajaDesglose = useMemo(() => {
    let efectivo = 0;
    let tarjeta = 0;
    let transferencia = 0;
    ventasHoy.forEach(v => {
      if (v.metodoPago === 'TARJETA') tarjeta += v.total;
      else if (v.metodoPago === 'TRANSFERENCIA') transferencia += v.total;
      else efectivo += v.total;
    });
    return {
      efectivo: Math.round(efectivo * 100) / 100,
      tarjeta: Math.round(tarjeta * 100) / 100,
      transferencia: Math.round(transferencia * 100) / 100
    };
  }, [ventasHoy]);

  const totalKgTortillaHoy = useMemo(() => {
    return Number(ventasHoy.reduce((acc, curr) => acc + (curr.totalKgTortilla || 0), 0).toFixed(2));
  }, [ventasHoy]);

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

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Pending Queue Sync Status & Button */}
          {pendingOpsCount > 0 ? (
            <button
              onClick={handleManualSync}
              disabled={syncingQueue || !isOnline}
              className="bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 px-3 py-2 rounded-2xl flex items-center gap-1.5 text-xs font-bold font-mono transition-colors cursor-pointer shadow-xs disabled:opacity-60"
              title={isOnline ? "Clic para sincronizar ventas pendientes con la nube" : "Sin conexión a internet: ventas guardadas en dispositivo local"}
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${syncingQueue ? 'animate-spin' : ''}`} />
              <span>{pendingOpsCount} en cola {isOnline ? '(Sincronizar)' : '(Offline)'}</span>
            </button>
          ) : (
            <div className="hidden sm:flex bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-2xl items-center gap-1.5 text-[10px] text-slate-500 font-mono font-bold">
              <Cloud className="w-3.5 h-3.5 text-emerald-500" />
              <span>Sincronizado</span>
            </div>
          )}

          <div className="bg-emerald-600/10 border border-emerald-500/25 px-3.5 py-2 rounded-2xl flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider shadow-sm">
            <Coins className="w-4 h-4 shrink-0" />
            <span>Caja: <strong className="font-black text-slate-900 dark:text-white">${totalCajaHoy.toFixed(2)}</strong></span>
            {cajaDesglose.tarjeta > 0 || cajaDesglose.transferencia > 0 ? (
              <span className="text-[10px] text-slate-400 font-mono font-normal">
                (Efec: ${cajaDesglose.efectivo.toFixed(0)})
              </span>
            ) : null}
          </div>

          <div className="hidden sm:flex bg-blue-600/10 border border-blue-500/25 px-3 py-2 rounded-2xl items-center gap-1.5 text-blue-600 dark:text-blue-400 font-bold text-xs uppercase tracking-wider shadow-sm font-mono">
            <Scale className="w-3.5 h-3.5 shrink-0" />
            <span>{totalKgTortillaHoy} kg tort.</span>
          </div>
        </div>
      </div>

      {/* Error & Success Notifications */}
      {errorMessage && (
        <div className="bg-rose-500/10 border border-rose-500/25 rounded-2xl p-3.5 flex items-start gap-2.5 text-rose-600 dark:text-rose-400 text-xs font-bold shadow-sm animate-shake">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">{errorMessage}</div>
          <button onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-rose-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successNotif && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-3.5 flex items-start gap-2.5 text-emerald-600 dark:text-emerald-400 text-xs font-bold shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successNotif}</span>
        </div>
      )}

      {/* POS Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Catalog Items Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Catálogo de Mostrador</span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 font-mono">Toca para agregar</span>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {catalog.map((prod) => (
              <button
                key={prod.id}
                onClick={() => handleProductSelect(prod)}
                className={`bg-white dark:bg-slate-900 border ${prod.color} hover:border-emerald-500/60 p-4 rounded-3xl shadow-sm text-left flex flex-col justify-between min-h-[110px] transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer group`}
              >
                <div className="flex justify-between items-start">
                  <div className="p-1.5 bg-white/80 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-200 shrink-0 w-8 h-8 flex items-center justify-center shadow-xs">
                    {prod.esPorPeso ? <Scale className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Tag className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                  </div>
                  {prod.esPorPeso && (
                    <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-mono">
                      Báscula / $
                    </span>
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 line-clamp-1 leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {prod.nombre}
                  </h4>
                  <p className="text-sm font-black text-slate-950 dark:text-white font-mono mt-1">
                    ${prod.precio.toFixed(2)}
                    {prod.esPorPeso && prod.id !== 'otros' && <span className="text-[10px] text-slate-400 font-medium">/kg</span>}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Today's POS Sales History */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs">
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-xs font-extrabold text-slate-950 dark:text-white uppercase tracking-wider">
                Ventas de Mostrador del Turno ({ventasHoy.length})
              </h4>
              <span className="text-[10px] font-mono text-slate-400 font-bold">
                Hoy: ${totalCajaHoy.toFixed(2)}
              </span>
            </div>
            
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {ventasHoy.length > 0 ? (
                ventasHoy.map((v) => (
                  <div key={v.id} className="py-2.5 px-3 bg-slate-50 dark:bg-slate-950 rounded-2xl flex justify-between items-center text-xs border border-gray-100 dark:border-slate-850 font-mono">
                    <div className="space-y-1 font-sans">
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{v.fechaHora}</span>
                        <span className="text-[9px] bg-slate-200/60 dark:bg-slate-800 px-1.5 py-0.2 rounded font-mono text-slate-600 dark:text-slate-300">
                          {v.metodoPago || 'EFECTIVO'}
                        </span>
                        {v.synced || v.syncStatus === 'SINCRONIZADA' ? (
                          <span className="flex items-center gap-0.5 text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-1 py-0.2 rounded" title="Sincronizada con nube">
                            <Cloud className="w-2.5 h-2.5" /> Nube
                          </span>
                        ) : (
                          <span className="flex items-center gap-0.5 text-[9px] font-mono font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 px-1 py-0.2 rounded" title="Guardada en dispositivo local, en cola de sincronización">
                            <CloudOff className="w-2.5 h-2.5" /> Local
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        {v.items.map(i => `${i.cantidad}${i.esPorPeso ? 'kg' : 'pz'} ${i.nombre.split(' ')[0]}`).join(', ')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-slate-950 dark:text-white text-xs">${v.total.toFixed(2)}</div>
                      <span className="text-[9px] font-semibold text-slate-400 font-sans">{v.cajero}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-10 text-center text-slate-400 font-mono text-xs">
                  Sin ventas directas en este turno
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Active Ticket / Checkout Column (Sticky on Desktop) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between min-h-[500px] sticky top-4">
          <div>
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                <span>Ticket de Venta</span>
                {cart.length > 0 && (
                  <span className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ml-1">
                    {cart.length} {cart.length === 1 ? 'producto' : 'productos'}
                  </span>
                )}
              </span>
              {cart.length > 0 && (
                <button
                  onClick={() => setCart([])}
                  className="text-[10px] text-rose-500 hover:text-rose-600 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Vaciar</span>
                </button>
              )}
            </div>

            {/* Ticket items list */}
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {cart.length > 0 ? (
                cart.map((item) => (
                  <div key={item.id} className="p-2.5 bg-slate-50/60 dark:bg-slate-950/60 rounded-2xl border border-gray-100 dark:border-slate-850 flex justify-between items-center text-xs">
                    <div className="flex-1 min-w-0 pr-2">
                      <h5 className="font-extrabold text-slate-800 dark:text-slate-200 truncate">{item.nombre}</h5>
                      <span className="font-mono text-[10px] text-slate-400 font-semibold">${item.precio.toFixed(2)} c/u</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Quantity Editor */}
                      <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-0.5 shadow-2xs">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.esPorPeso ? -0.5 : -1)}
                          className="w-7 h-7 flex items-center justify-center hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer text-slate-400 transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          step={item.esPorPeso ? "0.001" : "1"}
                          min="0.001"
                          value={item.cantidad}
                          onChange={(e) => setExactQuantity(item.id, e.target.value)}
                          className="w-14 text-center font-mono font-black text-slate-850 dark:text-slate-100 text-xs bg-transparent focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.esPorPeso ? 0.5 : 1)}
                          className="w-7 h-7 flex items-center justify-center hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-lg cursor-pointer text-slate-400 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="font-mono font-black text-right min-w-[56px] text-slate-950 dark:text-white text-xs">
                        ${item.subtotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-14 text-center text-slate-400 font-mono text-xs flex flex-col items-center justify-center gap-2">
                  <ShoppingBag className="w-10 h-10 stroke-[1.2] text-slate-300 dark:text-slate-700" />
                  <span>Ticket vacío. Selecciona productos del catálogo</span>
                </div>
              )}
            </div>
          </div>

          {/* Checkout Totals block */}
          <div className="mt-4 border-t border-gray-100 dark:border-slate-800 pt-4 space-y-4">
            
            <div className="flex justify-between items-baseline font-mono bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-gray-100 dark:border-slate-850">
              <span className="text-xs font-bold text-slate-500 uppercase font-sans">Total a Cobrar</span>
              <strong className="text-2xl font-black text-slate-950 dark:text-white">${totalCart.toFixed(2)}</strong>
            </div>

            {/* Change calculator and payment form */}
            {totalCart > 0 && (
              <form onSubmit={handleCheckout} className="space-y-3.5 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-gray-100 dark:border-slate-850">
                
                {/* Payment Method Selector */}
                <div className="flex gap-2">
                  {(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setMetodoPago(method)}
                      className={`flex-1 py-1.5 rounded-xl text-[10px] font-extrabold transition-all cursor-pointer ${
                        metodoPago === method
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>

                {metodoPago === 'EFECTIVO' && (
                  <>
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Efectivo Recibido</label>
                      <div className="flex gap-1.5 font-mono">
                        {['20', '50', '100', '200', '500'].map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setPagoCon(val)}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 px-2 py-0.5 rounded-lg text-[10px] font-extrabold text-slate-600 dark:text-slate-300 hover:text-emerald-600 transition-colors cursor-pointer"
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
                        step="0.5"
                        placeholder={`Monto (ej. ${totalCart.toFixed(2)})`}
                        value={pagoCon}
                        onChange={e => setPagoCon(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-9 pr-4 text-xs text-slate-900 dark:text-white font-extrabold tracking-wide focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {numericPagoCon > totalCart && (
                      <div className="flex justify-between items-center font-mono pt-1 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
                        <span className="text-[10px] font-extrabold font-sans uppercase">Cambio a Entregar:</span>
                        <strong className="text-base font-black">${changeResult.toFixed(2)}</strong>
                      </div>
                    )}
                  </>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none text-white py-3.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wide transition-all shadow-md shadow-emerald-950/25 cursor-pointer flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Registrando Venta...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Cobrar y Registrar Venta</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {cart.length > 0 && totalCart === 0 && (
              <button
                onClick={handleCheckout}
                disabled={isSubmitting}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white py-3.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Registrar Venta ($0.00)</span>
              </button>
            )}
          </div>

        </div>
      </div>

      {/* QUICK WEIGHED / AMOUNT MODAL */}
      {activeWeightedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-extrabold uppercase text-emerald-600 tracking-wider font-mono">Captura Rápida de Mostrador</span>
                <h3 className="text-base font-black text-slate-950 dark:text-white mt-0.5">
                  {activeWeightedProduct.nombre}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Precio base: ${activeWeightedProduct.precio.toFixed(2)}/kg
                </p>
              </div>
              <button
                onClick={() => setActiveWeightedProduct(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher: By Weight (Kg) or By Cash Amount ($) */}
            <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-2xl border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setQuickMode('PESO');
                  setQuickInputVal('1.000');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  quickMode === 'PESO'
                    ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Por Peso (Kg)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickMode('DINERO');
                  setQuickInputVal('20');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  quickMode === 'DINERO'
                    ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>Por Importe ($ Pesos)</span>
              </button>
            </div>

            {/* Quick Preset Buttons */}
            <div>
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block mb-2 font-mono">
                {quickMode === 'PESO' ? 'Pesos habituales:' : 'Importes habituales:'}
              </span>
              <div className="grid grid-cols-4 gap-2 font-mono">
                {quickMode === 'PESO' ? (
                  ['0.250', '0.500', '0.750', '1.000', '1.500', '2.000', '2.500', '3.000'].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setQuickInputVal(val)}
                      className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 py-2 rounded-xl text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:text-emerald-600 transition-colors cursor-pointer"
                    >
                      {val} kg
                    </button>
                  ))
                ) : (
                  ['10', '15', '20', '25', '30', '40', '50', '100'].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setQuickInputVal(val)}
                      className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 py-2 rounded-xl text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:text-emerald-600 transition-colors cursor-pointer"
                    >
                      ${val}
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Custom Input */}
            <form onSubmit={confirmQuickProduct} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wide font-mono">
                  {quickMode === 'PESO' ? 'Escribe los kilos exactos (de báscula):' : 'Escribe el dinero exacto ($ pesos):'}
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-3 text-slate-400 font-mono font-extrabold text-sm">
                    {quickMode === 'PESO' ? 'KG' : '$'}
                  </div>
                  <input
                    ref={quickInputRef}
                    type="number"
                    step={quickMode === 'PESO' ? "0.001" : "1"}
                    min="0.001"
                    placeholder="0.00"
                    value={quickInputVal}
                    onChange={e => setQuickInputVal(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-emerald-500/40 focus:border-emerald-500 rounded-2xl py-3 pl-12 pr-4 text-base font-black font-mono text-slate-950 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Calculated Result Preview */}
              {parseFloat(quickInputVal) > 0 && (
                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 p-3 rounded-2xl flex justify-between items-center text-xs font-mono">
                  <span className="text-emerald-700 dark:text-emerald-300 font-sans font-bold">
                    {quickMode === 'PESO' ? 'Total en dinero:' : 'Kilos a despachar:'}
                  </span>
                  <strong className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                    {quickMode === 'PESO' 
                      ? `$${(parseFloat(quickInputVal) * activeWeightedProduct.precio).toFixed(2)}`
                      : `${(parseFloat(quickInputVal) / (activeWeightedProduct.precio || 1)).toFixed(3)} kg`
                    }
                  </strong>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveWeightedProduct(null)}
                  className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 py-3 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-2 bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl text-xs font-extrabold uppercase tracking-wide transition-all shadow-md shadow-emerald-950/20 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar al Ticket</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
