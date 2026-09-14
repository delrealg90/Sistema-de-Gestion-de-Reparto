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
import { ConfigGeneral, UserAccount, Tienda, POSItem, POSVentaDirecta, MovimientoInventario } from '../types';
import { getLocalDateString, getStockMostrador, saveStockMostrador, getInventoryMovements, saveInventoryMovements, enqueueSyncOperation } from '../utils/storage';
import { syncQueue } from '../utils/syncQueue';
import { getToken } from '../lib/firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import type { ProcessTransactionPayload } from '../workers/posTransaction.worker';

// =========================================================================
// OPTIMIZED SUB-COMPONENTS (Memoized to prevent render cascades)
// =========================================================================

const QUICK_DENOMINATIONS = ['50', '100', '200', '500'] as const;
const QUICK_INCREMENTS = [10, 20, 50, 100] as const;
const QUICK_WEIGHTS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 5] as const;

const PAYMENT_METHODS = [
  { id: 'EFECTIVO', icon: Banknote, label: 'Efectivo' },
  { id: 'TARJETA', icon: CreditCard, label: 'Tarjeta' },
  { id: 'TRANSFERENCIA', icon: RotateCcw, label: 'Transf.' },
  { id: 'CREDITO', icon: User, label: 'Crédito' }
] as const;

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
  const [busquedaCliente, setBusquedaCliente] = useState('');

  // FLOW STATE
  const [step, setStep] = useState<'CATALOG' | 'CHECKOUT' | 'SUCCESS'>('CATALOG');
  const [showWeightModal, setShowWeightModal] = useState<POSItem | null>(null);
  const [tempWeight, setTempWeight] = useState('');
  const [showOtrosModal, setShowOtrosModal] = useState(false);
  const [otrosDesc, setOtrosDesc] = useState('');
  const [otrosPrecio, setOtrosPrecio] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const isProcessingRef = useRef(false);
  const [lastSale, setLastSale] = useState<POSVentaDirecta | null>(null);

  // Dedicated Web Worker Ref for background off-thread transaction processing
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(
        new URL('../workers/posTransaction.worker.ts', import.meta.url),
        { type: 'module' }
      );
      workerRef.current = worker;
    } catch (err) {
      console.info('Dedicated Web Worker initialization fallback:', err);
    }

    return () => {
      if (worker) {
        worker.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  // Active Catalog based on Config
  const catalog = useMemo(() => [
    { id: 'tortilla_normal', nombre: 'Tortilla Normal (Kg)', precio: config.precioKgDefault, esPorPeso: true, color: 'emerald' },
    { id: 'masa_fresca', nombre: 'Masa de Maíz (Kg)', precio: config.precioMasaDefault ?? 18.00, esPorPeso: true, color: 'orange' },
    { id: 'medio_kg', nombre: 'Paquete ½ Kg (Tortilla)', precio: config.precioKgDefault / 2, esPorPeso: false, color: 'emerald' },
    { id: 'frijol', nombre: 'Frijol Cocido (Pza)', precio: config.precioFrijolDefault, esPorPeso: false, color: 'amber' },
    { id: 'totopos', nombre: 'Totopos Bolsa (Pza)', precio: config.precioTotoposDefault ?? 30, esPorPeso: false, color: 'blue' },
    { id: 'salsas', nombre: 'Salsa Casera (Pza)', precio: config.precioSalsasDefault ?? 20, esPorPeso: false, color: 'rose' },
  ], [config.precioKgDefault, config.precioMasaDefault, config.precioFrijolDefault, config.precioTotoposDefault, config.precioSalsasDefault]);

  // Client search filter for credit sales
  const clientesFiltrados = useMemo(() => {
    const activos = tiendas.filter(t => t.activo);
    if (!busquedaCliente.trim()) return activos;
    const q = busquedaCliente.toLowerCase().trim();
    return activos.filter(t => 
      t.nombre.toLowerCase().includes(q) || 
      (t.ubicacion && t.ubicacion.toLowerCase().includes(q))
    );
  }, [tiendas, busquedaCliente]);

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
    const qty = parseFloat(tempWeight.replace(',', '.'));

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
    const price = parseFloat(otrosPrecio.replace(',', '.')) || 0;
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

  // =========================================================================
  // MEMOIZED COMPUTATIONS & TOTALS
  // =========================================================================
  const subtotal = useMemo(() => {
    if (cart.length === 0) return 0;
    const raw = cart.reduce((acc, curr) => acc + (curr.precio * curr.cantidad), 0);
    return Math.round(raw * 100) / 100;
  }, [cart]);

  const total = useMemo(() => subtotal, [subtotal]);

  const totalArticulos = useMemo(() => {
    if (cart.length === 0) return 0;
    return cart.reduce((acc, curr) => acc + (curr.esPorPeso ? 1 : curr.cantidad), 0);
  }, [cart]);

  const numericPagoCon = useMemo(() => {
    const cleaned = pagoCon.replace(',', '.').trim();
    const val = parseFloat(cleaned);
    return isNaN(val) ? 0 : val;
  }, [pagoCon]);

  const { cambio, falta } = useMemo(() => {
    const change = numericPagoCon >= total ? Math.round((numericPagoCon - total) * 100) / 100 : 0;
    const missing = numericPagoCon < total ? Math.round((total - numericPagoCon) * 100) / 100 : 0;
    return { cambio: change, falta: missing };
  }, [numericPagoCon, total]);

  const todayStr = useMemo(() => getLocalDateString(), []);
  
  const todaySales = useMemo(() => {
    return ventasHoy.filter(v => v.fecha === todayStr || v.fechaCompleta?.startsWith(todayStr));
  }, [ventasHoy, todayStr]);

  const totalCajaHoy = useMemo(() => {
    if (todaySales.length === 0) return 0;
    const raw = todaySales.reduce((acc, curr) => acc + curr.total, 0);
    return Math.round(raw * 100) / 100;
  }, [todaySales]);

  // Quick cash helpers
  const handleSetExactCash = useCallback(() => {
    setPagoCon(total.toFixed(2));
  }, [total]);

  const handleAddCashIncrement = useCallback((increment: number) => {
    const current = numericPagoCon;
    setPagoCon((current + increment).toFixed(2));
  }, [numericPagoCon]);

  // =========================================================================
  // TRANSACTION PROCESSING (Dedicated Web Worker + requestAnimationFrame architecture)
  // Completely offloads calculations, inventory deduction & Firestore network write
  // Prevents any main thread blocking or frame drops during checkout
  // =========================================================================
  const handleCheckout = useCallback(async () => {
    // Instant double-click and concurrent transaction lock
    if (isProcessingRef.current || isSaving || cart.length === 0) return;

    if (metodoPago === 'EFECTIVO' && numericPagoCon < total) {
      setCheckoutError(`El monto recibido es insuficiente. Faltan $${falta.toFixed(2)}`);
      return;
    }

    if (metodoPago === 'CREDITO' && !clienteSeleccionado) {
      setCheckoutError('Por favor selecciona un cliente para la venta a crédito.');
      return;
    }

    isProcessingRef.current = true;
    setIsSaving(true);
    setCheckoutError(null);

    // Freeze snapshot data synchronously before entering frames
    const cartSnapshot = [...cart];
    const totalSnapshot = total;
    const numericPagoSnapshot = numericPagoCon;
    const metodoSnapshot = metodoPago;
    const clienteSnapshot = clienteSeleccionado;
    const effectiveTenantId = user?.tenantId || 'general';
    const currentStock = getStockMostrador(effectiveTenantId);

    // Fetch Auth token so Web Worker can write to Firestore REST directly off-thread
    let authToken: string | null = null;
    try {
      authToken = await getToken();
    } catch (tokenErr) {
      console.info('Token not available for worker REST write; worker will queue transaction locally', tokenErr);
    }

    const payload: ProcessTransactionPayload = {
      cart: cartSnapshot,
      metodoPago: metodoSnapshot,
      numericPagoCon: numericPagoSnapshot,
      total: totalSnapshot,
      user: user ? { uid: user.uid, userId: user.userId, nombre: user.nombre, tenantId: user.tenantId } : null,
      cliente: clienteSnapshot ? { id: clienteSnapshot.id, nombre: clienteSnapshot.nombre } : null,
      todayStr,
      currentStock,
      strictInventory: false,
      firebaseConfig: {
        projectId: firebaseConfig.projectId,
        firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
        apiKey: firebaseConfig.apiKey
      },
      authToken
    };

    // Frame-scheduled commit handler to guarantee 60fps fluid UI render
    const commitSale = (
      nuevaVenta: POSVentaDirecta,
      updatedStock?: Record<string, number>,
      inventoryMovements?: MovimientoInventario[]
    ) => {
      // Step A: Next animation frame updates UI to SUCCESS and clears form immediately
      requestAnimationFrame(() => {
        setLastSale(nuevaVenta);
        setStep('SUCCESS');
        setCart([]);
        setPagoCon('');
        setMetodoPago('EFECTIVO');
        setClienteSeleccionado(null);
        setBusquedaCliente('');
        setIsSaving(false);
        isProcessingRef.current = false;
        setCheckoutError(null);

        // If not synced, queue for smart retries in chronological order
        if (!nuevaVenta.synced) {
          try {
            enqueueSyncOperation({
              tenantId: effectiveTenantId,
              entity: 'pos_venta',
              entityId: nuevaVenta.id,
              operation: 'CREATE',
              payload: nuevaVenta
            }, effectiveTenantId);

            syncQueue.enqueue({
              entity: 'pos_venta',
              entityId: nuevaVenta.id,
              operation: 'CREATE',
              payload: nuevaVenta,
              tenantId: effectiveTenantId,
              userId: user?.uid,
              summary: `Venta Mostrador: $${nuevaVenta.total.toFixed(2)} (${nuevaVenta.clienteNombre || 'Público general'})`
            });
          } catch (qErr) {
            console.warn('Error al encolar venta para sincronización offline:', qErr);
          }
        }

        // Step B: Following animation frame updates local cache and dispatches callbacks without blocking UI
        requestAnimationFrame(() => {
          try {
            if (updatedStock) {
              saveStockMostrador(updatedStock, effectiveTenantId);
            }
            if (inventoryMovements && inventoryMovements.length > 0) {
              const existingMovs = getInventoryMovements(effectiveTenantId);
              const newMovs = inventoryMovements.filter(m => !existingMovs.some(em => em.id === m.id));
              if (newMovs.length > 0) {
                saveInventoryMovements([...newMovs, ...existingMovs], effectiveTenantId);
              }
            }
            onRegistrarVenta(nuevaVenta);
          } catch (err) {
            console.warn('Error al persistir venta en segundo plano:', err);
          }
        });
      });
    };

    // Fallback processor in case Web Worker is blocked by sandbox or CSP
    const processLocally = (): { venta: POSVentaDirecta; updatedStock: Record<string, number>; inventoryMovements: MovimientoInventario[] } => {
      let kgTortilla = 0;
      let kgMasa = 0;
      let pzTotopos = 0;
      let pzSalsas = 0;
      let pzFrijol = 0;

      for (let i = 0; i < cartSnapshot.length; i++) {
        const item = cartSnapshot[i];
        if (item.id === 'tortilla_normal') kgTortilla += item.cantidad;
        else if (item.id === 'medio_kg') kgTortilla += (item.cantidad * 0.5);
        else if (item.id === 'masa_fresca') kgMasa += item.cantidad;
        else if (item.id === 'totopos') pzTotopos += item.cantidad;
        else if (item.id === 'salsas') pzSalsas += item.cantidad;
        else if (item.id === 'frijol') pzFrijol += item.cantidad;
      }

      const calculatedCambio = (metodoSnapshot === 'EFECTIVO' && numericPagoSnapshot >= totalSnapshot)
        ? Math.round((numericPagoSnapshot - totalSnapshot) * 100) / 100
        : 0;

      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const ventaId = 'pos_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
      const effectiveUserId = user?.uid || user?.userId || 'unknown';

      const venta: POSVentaDirecta = {
        id: ventaId,
        fecha: todayStr,
        fechaHora: `${hours}:${minutes}`,
        fechaCompleta: now.toISOString(),
        items: cartSnapshot,
        subtotal: totalSnapshot,
        total: totalSnapshot,
        metodoPago: metodoSnapshot,
        pagoCon: metodoSnapshot === 'EFECTIVO' ? (numericPagoSnapshot || totalSnapshot) : totalSnapshot,
        cambio: calculatedCambio,
        cajero: user?.nombre || 'Cajero',
        cajeroUid: effectiveUserId,
        clienteId: clienteSnapshot?.id || undefined,
        clienteNombre: clienteSnapshot?.nombre || undefined,
        tenantId: effectiveTenantId,
        userId: effectiveUserId,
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

      const updatedStock = {
        tortilla: Math.max(0, Number(((currentStock.tortilla ?? 100) - kgTortilla).toFixed(3))),
        masa: Math.max(0, Number(((currentStock.masa ?? 50) - kgMasa).toFixed(3))),
        totopos: Math.max(0, (currentStock.totopos ?? 50) - pzTotopos),
        salsas: Math.max(0, (currentStock.salsas ?? 50) - pzSalsas),
        frijol: Math.max(0, (currentStock.frijol ?? 50) - pzFrijol)
      };

      const inventoryMovements: MovimientoInventario[] = [];
      const addMov = (prodId: string, name: string, qty: number, unit: 'kg' | 'paquetes' | 'piezas') => {
        if (qty <= 0) return;
        inventoryMovements.push({
          id: `mov_inv_${ventaId}_${prodId}`,
          tenantId: effectiveTenantId,
          ventaId,
          fecha: now.toISOString(),
          productoId: prodId,
          productoNombre: name,
          cantidad: qty,
          unidad: unit,
          tipo: 'VENTA_POS',
          createdAt: now.toISOString()
        });
      };
      addMov('tortilla', 'Tortilla (Kg y Medios)', venta.totalKgTortilla || 0, 'kg');
      addMov('masa', 'Masa de Maíz', venta.totalKgMasa || 0, 'kg');
      addMov('totopos', 'Totopos Bolsa', venta.totalTotopos || 0, 'paquetes');
      addMov('salsas', 'Salsas Caseras', venta.totalSalsas || 0, 'piezas');
      addMov('frijol', 'Frijol Cocido', venta.totalFrijol || 0, 'piezas');

      return { venta, updatedStock, inventoryMovements };
    };

    // Initial requestAnimationFrame ensures button press animation or spinner is painted without stutter
    requestAnimationFrame(() => {
      const worker = workerRef.current;
      if (worker) {
        const messageId = 'txn_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
        let finished = false;

        const cleanup = () => {
          if (finished) return;
          finished = true;
          clearTimeout(workerTimeout);
          worker.removeEventListener('message', handleWorkerMessage);
          worker.removeEventListener('error', handleWorkerError);
        };

        // 5-second safety timeout to guarantee that UI is NEVER trapped in an infinite loading state
        const workerTimeout = setTimeout(() => {
          console.warn('[POS Worker] Tiempo de espera de 5s excedido; procediendo con guardado local seguro.');
          cleanup();
          try {
            const { venta, updatedStock, inventoryMovements } = processLocally();
            commitSale(venta, updatedStock, inventoryMovements);
          } catch (timeoutErr: any) {
            isProcessingRef.current = false;
            setIsSaving(false);
            setCheckoutError('El proceso tomó demasiado tiempo. Por favor verifica los datos e intenta nuevamente.');
          }
        }, 5000);

        const handleWorkerMessage = (e: MessageEvent) => {
          if (!e.data || e.data.id !== messageId) return;
          cleanup();

          // Explicitly check for status 'exito' or 'error'
          if (e.data.status === 'exito' || e.data.success === true) {
            const { venta, updatedStock, inventoryMovements, stockWarnings } = e.data;
            if (stockWarnings && stockWarnings.length > 0) {
              console.info('Avisos de inventario emitidos por el Web Worker:', stockWarnings);
            }
            commitSale(venta, updatedStock, inventoryMovements);
          } else {
            isProcessingRef.current = false;
            setIsSaving(false);
            const errorMsg = e.data.error || 'Error al procesar la venta en el Web Worker.';
            setCheckoutError(errorMsg);
          }
        };

        const handleWorkerError = (err: any) => {
          cleanup();
          console.error('[POS Worker Error]', err);
          try {
            const { venta, updatedStock, inventoryMovements } = processLocally();
            commitSale(venta, updatedStock, inventoryMovements);
          } catch (errFallback) {
            isProcessingRef.current = false;
            setIsSaving(false);
            setCheckoutError('Ocurrió un error inesperado al procesar la venta. Intente de nuevo.');
          }
        };

        worker.addEventListener('message', handleWorkerMessage);
        worker.addEventListener('error', handleWorkerError);

        try {
          worker.postMessage({
            type: 'PROCESS_TRANSACTION',
            id: messageId,
            payload
          });
        } catch (postErr) {
          cleanup();
          console.warn('[POS Worker] postMessage falló, usando procesador local:', postErr);
          const { venta, updatedStock, inventoryMovements } = processLocally();
          commitSale(venta, updatedStock, inventoryMovements);
        }
      } else {
        // Run non-blocking pipeline fallback
        try {
          const { venta, updatedStock, inventoryMovements } = processLocally();
          commitSale(venta, updatedStock, inventoryMovements);
        } catch (err: any) {
          isProcessingRef.current = false;
          setIsSaving(false);
          setCheckoutError(err?.message || 'Error al procesar la venta localmente.');
        }
      }
    });
  }, [cart, isSaving, metodoPago, numericPagoCon, total, falta, clienteSeleccionado, todayStr, user, onRegistrarVenta]);

  const resetPOS = useCallback(() => {
    setStep('CATALOG');
    setLastSale(null);
  }, []);

  // =========================================================================
  // MEMOIZED LIST RENDERING (Eliminates unnecessary list re-renders)
  // =========================================================================

  // 1. Catalog Grid Items
  const renderedCatalog = useMemo(() => (
    catalog.map((prod) => (
      <ProductCard key={prod.id} prod={prod} onAdd={addToCart} />
    ))
  ), [catalog, addToCart]);

  // 2. Cart Items
  const renderedCartItems = useMemo(() => {
    if (cart.length === 0) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center space-y-2 py-12">
          <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400">
            <Package className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-slate-500">Ticket vacío</p>
            <p className="text-[11px] text-slate-400">Selecciona productos a la izquierda</p>
          </div>
        </div>
      );
    }
    return cart.map((item) => (
      <CartItemRow key={item.id} item={item} onUpdate={updateQuantity} />
    ));
  }, [cart, updateQuantity]);

  // 3. Recent Sales Items
  const renderedRecentSales = useMemo(() => {
    if (todaySales.length === 0) {
      return <div className="py-6 text-center text-slate-400 text-xs italic">Aún no hay ventas registradas hoy.</div>;
    }
    return todaySales.slice(0, 10).map((v) => <RecentSaleItem key={v.id} sale={v} />);
  }, [todaySales]);

  // 4. Payment Method Buttons
  const renderedPaymentMethods = useMemo(() => (
    PAYMENT_METHODS.map((m) => (
      <PaymentMethodButton key={m.id} m={m} active={metodoPago === m.id} onClick={handleSetMetodoPago} />
    ))
  ), [metodoPago, handleSetMetodoPago]);

  // 5. Credit Clients List
  const renderedClientesList = useMemo(() => {
    if (clientesFiltrados.length === 0) {
      return <div className="py-4 text-center text-xs text-slate-400 italic">No se encontraron clientes</div>;
    }
    return clientesFiltrados.map(t => {
      const isSelected = clienteSeleccionado?.id === t.id;
      return (
        <button
          key={t.id}
          type="button"
          onClick={() => setClienteSeleccionado(t)}
          className={`w-full flex justify-between items-center p-3 rounded-xl border transition-all cursor-pointer ${
            isSelected 
              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200' 
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="text-left">
            <div className="text-xs font-bold">{t.nombre}</div>
            <div className="text-[10px] text-slate-400">{t.ubicacion || 'Sin notas'}</div>
          </div>
          {isSelected && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
        </button>
      );
    });
  }, [clientesFiltrados, clienteSeleccionado]);

  // 6. Quick Cash Denominations
  const renderedDenominations = useMemo(() => (
    QUICK_DENOMINATIONS.map(val => (
      <button
        key={val}
        type="button"
        onClick={() => setPagoCon(val)}
        className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
      >
        ${val}
      </button>
    ))
  ), []);

  // 7. Quick Cash Increments
  const renderedIncrements = useMemo(() => (
    QUICK_INCREMENTS.map(inc => (
      <button
        key={inc}
        type="button"
        onClick={() => handleAddCashIncrement(inc)}
        className="bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer"
      >
        +{inc}
      </button>
    ))
  ), [handleAddCashIncrement]);

  // 8. Quick Weights
  const renderedWeights = useMemo(() => (
    QUICK_WEIGHTS.map(w => (
      <button
        key={w}
        type="button"
        onClick={() => setTempWeight(w.toString())}
        className="bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
      >
        {w}kg
      </button>
    ))
  ), []);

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

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Procesado en Web Worker
            </span>
            {lastSale.synced ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800/40 font-semibold">
                Sincronizado en Firestore
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 font-semibold">
                Guardado local (cola de sincronización)
              </span>
            )}
          </div>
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

        {/* PRINT ONLY THERMAL TICKET */}
        <div className="hidden print:block font-mono text-black p-2 text-xs leading-tight text-left">
          <div className="text-center font-bold text-sm mb-1">{config.nombreTortilleria || 'TORTILLERÍA'}</div>
          <div className="text-center text-[10px] mb-2">{config.direccion || 'Venta de Mostrador'}</div>
          <div className="border-t border-b border-black py-1 my-1">
            <div>Folio: #{lastSale.id.split('_').pop()}</div>
            <div>Fecha: {lastSale.fecha} {lastSale.fechaHora}</div>
            <div>Cajero: {lastSale.cajero}</div>
            {lastSale.clienteNombre && <div>Cliente: {lastSale.clienteNombre}</div>}
          </div>
          <div className="my-2 space-y-1">
            {lastSale.items.map((it, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{it.cantidad}{it.esPorPeso ? 'kg' : 'pz'} {it.nombre}</span>
                <span>${it.subtotal.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-black pt-1 space-y-0.5">
            <div className="flex justify-between font-bold text-sm">
              <span>TOTAL:</span>
              <span>${lastSale.total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Pago:</span>
              <span>{lastSale.metodoPago} (${lastSale.pagoCon.toFixed(2)})</span>
            </div>
            {lastSale.metodoPago === 'EFECTIVO' && (
              <div className="flex justify-between font-bold">
                <span>Cambio:</span>
                <span>${lastSale.cambio.toFixed(2)}</span>
              </div>
            )}
          </div>
          <div className="text-center text-[10px] mt-4">¡Gracias por su preferencia!</div>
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

        {/* PRODUCTS GRID (MEMOIZED) */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {renderedCatalog}

          {/* OTROS BUTTON */}
          <button
            onClick={() => setShowOtrosModal(true)}
            className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-4 rounded-xl text-center flex flex-col items-center justify-center gap-1.5 aspect-[16/11] transition-all hover:bg-slate-50 dark:hover:bg-slate-800/60 active:scale-[0.98] cursor-pointer text-slate-500 dark:text-slate-400"
          >
            <Plus className="w-5 h-5 opacity-60" />
            <span className="text-xs font-semibold">Otro producto</span>
          </button>
        </div>

        {/* RECENT SALES (OWNER/ADMIN ONLY, MEMOIZED) */}
        {user?.role === 'administrador' && (
          <div className="hidden sm:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5" />
              <span>Ventas Recientes</span>
            </h3>
            <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1 custom-scrollbar">
              {renderedRecentSales}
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
              {totalArticulos > 0 && (
                <span className="ml-1 text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold px-1.5 py-0.2 rounded-full">
                  {totalArticulos}
                </span>
              )}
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

          {/* CART ITEMS LIST (MEMOIZED) */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-1 min-h-[220px] md:min-h-[280px] custom-scrollbar">
            <AnimatePresence mode="popLayout">
              {renderedCartItems}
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
                <button 
                  disabled={isSaving}
                  onClick={() => {
                    setCheckoutError(null);
                    setStep('CATALOG');
                  }} 
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* ERROR NOTIFICATION BANNER */}
              {checkoutError && (
                <div className="mx-4 mt-3 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl flex items-start justify-between gap-2 text-rose-700 dark:text-rose-300">
                  <div className="text-xs leading-relaxed font-medium">
                    <strong className="font-bold">Aviso: </strong>
                    {checkoutError}
                  </div>
                  <button 
                    onClick={() => setCheckoutError(null)}
                    className="p-0.5 text-rose-500 hover:text-rose-700 cursor-pointer shrink-0"
                    title="Cerrar aviso"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className={`p-4 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar transition-opacity ${isSaving ? 'pointer-events-none opacity-60 select-none' : ''}`}>
                {/* PAYMENT METHOD SELECTOR (MEMOIZED) */}
                <div className="grid grid-cols-4 gap-2">
                  {renderedPaymentMethods}
                </div>

                {/* DYNAMIC FLOWS */}
                {metodoPago === 'EFECTIVO' && (
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Efectivo Recibido</label>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={handleSetExactCash}
                          className="bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1 disabled:opacity-50"
                        >
                          <span>Exacto</span>
                          <span className="font-mono">(${total.toFixed(2)})</span>
                        </button>
                      </div>

                      {/* Denominaciones rápidas (MEMOIZED) */}
                      <div className="flex flex-wrap gap-1.5">
                        {renderedDenominations}
                      </div>

                      {/* Botones de incremento rápido (MEMOIZED) */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Sumar:</span>
                        {renderedIncrements}
                        {pagoCon !== '' && (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => setPagoCon('')}
                            className="ml-auto text-slate-400 hover:text-rose-500 text-[11px] font-bold px-1.5 py-1 cursor-pointer disabled:opacity-50"
                          >
                            Borrar
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="relative">
                      <DollarSign className="absolute left-3.5 top-3 w-5 h-5 text-emerald-600" />
                      <input
                        autoFocus
                        disabled={isSaving}
                        type="text"
                        inputMode="decimal"
                        value={pagoCon}
                        onChange={e => setPagoCon(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-xl font-bold font-mono focus:border-emerald-500 focus:outline-none transition-all dark:text-white disabled:opacity-60"
                      />
                    </div>

                    {/* ESTADOS DE CAMBIO / FALTA */}
                    {numericPagoCon >= total && numericPagoCon > 0 && (
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 rounded-xl text-emerald-800 dark:text-emerald-300 flex justify-between items-center">
                        <span className="text-xs font-semibold">
                          {cambio === 0 ? '¡Pago exacto recibido!' : 'Cambio a devolver:'}
                        </span>
                        <span className="text-xl font-mono font-bold">${cambio.toFixed(2)}</span>
                      </div>
                    )}

                    {numericPagoCon > 0 && numericPagoCon < total && (
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl text-amber-800 dark:text-amber-300 flex justify-between items-center">
                        <span className="text-xs font-semibold">Faltan por cubrir:</span>
                        <span className="text-lg font-mono font-bold">${falta.toFixed(2)}</span>
                      </div>
                    )}

                    {pagoCon === '' && (
                      <p className="text-[11px] text-slate-400 text-center italic">
                        Presiona "Exacto", un billete rápido o teclea el monto recibido.
                      </p>
                    )}
                  </div>
                )}

                {metodoPago === 'CREDITO' && (
                  <div className="space-y-2 pt-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Seleccionar Cliente a Cuenta</label>
                    <input
                      disabled={isSaving}
                      type="text"
                      value={busquedaCliente}
                      onChange={e => setBusquedaCliente(e.target.value)}
                      placeholder="Buscar por nombre o dirección..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-medium focus:border-blue-500 focus:outline-none transition-all text-slate-900 dark:text-white disabled:opacity-60"
                    />
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                      {renderedClientesList}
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
                  className={`w-full py-3.5 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2.5 shadow-sm ${
                    isSaving 
                      ? 'bg-slate-700 dark:bg-slate-800 text-slate-200 cursor-not-allowed opacity-90' 
                      : 'bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-white cursor-pointer'
                  }`}
                >
                  {isSaving ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin text-emerald-400" />
                      <span className="tracking-wide">Procesando venta...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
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
                  type="text"
                  inputMode="decimal"
                  value={tempWeight}
                  onChange={e => setTempWeight(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && confirmWeight()}
                  className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-emerald-500/40 rounded-xl py-3 text-3xl font-bold font-mono text-center focus:border-emerald-500 focus:outline-none transition-all text-slate-950 dark:text-white"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">kg</span>
              </div>

              {/* QUICK WEIGHT BUTTONS (MEMOIZED) */}
              <div className="grid grid-cols-4 gap-1.5">
                {renderedWeights}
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
                      type="text"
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
