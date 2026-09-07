/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Tienda, 
  RepartoDia, 
  ConfigGeneral, 
  FilaReparto, 
  POSVentaDirecta, 
  MovimientoInventario, 
  MovimientoCaja, 
  SyncOperation 
} from '../types';

const STORAGE_KEYS = {
  TIENDAS: 'tortilla_reparto_tiendas',
  REPARTOS: 'tortilla_reparto_historial',
  CONFIG: 'tortilla_reparto_config',
  REPARTO_ACTUAL_ID: 'tortilla_reparto_actual_id',
  POS_SALES: 't_control_pos_sales',
  SYNC_QUEUE: 't_control_sync_queue',
  INVENTORY_MOVEMENTS: 't_control_inventory_movements',
  CASH_TRANSACTIONS: 't_control_cash_transactions',
  STOCK_MOSTRADOR: 't_control_stock_mostrador',
  PRODUCCION_LOG: 't_control_produccion_log',
  COMPRAS: 't_control_compras',
  AUDIT_LOGS: 't_control_audit_logs',
  TIMELINE: 't_control_timeline_events'
};

// In-memory cache to reduce JSON.parse overhead during tight UI loops
const memoryCache: Record<string, any> = {};

export function getScopedKey(key: string, tenantId?: string): string {
  if (!tenantId || tenantId === 'legacy') return key;
  return `t_${tenantId}_${key}`;
}

export const DEFAULT_CONFIG: ConfigGeneral = {
  nombreTortilleria: 'Mi Tortillería',
  precioKgDefault: 22.00,
  precioMasaDefault: 18.00,
  precioFrijolDefault: 18.00,
  precioOtrosDefault: 15.00,
  precioTotoposDefault: 30.00,
  precioSalsasDefault: 20.00,
  repartidores: ['Repartidor 1'],
  rutas: ['Ruta 1'],
  pantallaInicialDefault: 'reparto'
};

const DEFAULT_TIENDAS: Tienda[] = [];

// Helper to format date as YYYY-MM-DD
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function initializeStorage(tenantId?: string) {
  // Legacy purge logic
  const PURGE_KEY = 'reparto_database_v5_clean_ready';
  if (!localStorage.getItem(PURGE_KEY)) {
    const user = localStorage.getItem('t_control_logged_user');
    const accounts = localStorage.getItem('t_control_accounts');
    const darkMode = localStorage.getItem('reparto_dark_mode');
    localStorage.clear();
    // Clear cache too
    Object.keys(memoryCache).forEach(k => delete memoryCache[k]);
    if (user) localStorage.setItem('t_control_logged_user', user);
    if (accounts) localStorage.setItem('t_control_accounts', accounts);
    if (darkMode) localStorage.setItem('reparto_dark_mode', darkMode);
    localStorage.setItem(PURGE_KEY, 'true');
  }

  const scopedConfigKey = getScopedKey(STORAGE_KEYS.CONFIG, tenantId);
  const scopedTiendasKey = getScopedKey(STORAGE_KEYS.TIENDAS, tenantId);
  const scopedRepartosKey = getScopedKey(STORAGE_KEYS.REPARTOS, tenantId);

  if (!localStorage.getItem(scopedConfigKey)) {
    localStorage.setItem(scopedConfigKey, JSON.stringify(DEFAULT_CONFIG));
  }
  if (!localStorage.getItem(scopedTiendasKey)) {
    localStorage.setItem(scopedTiendasKey, JSON.stringify(DEFAULT_TIENDAS));
  }
  if (!localStorage.getItem(scopedRepartosKey)) {
    localStorage.setItem(scopedRepartosKey, JSON.stringify([]));
  }
}

export function getConfig(tenantId?: string): ConfigGeneral {
  const key = getScopedKey(STORAGE_KEYS.CONFIG, tenantId);
  if (memoryCache[key]) return memoryCache[key];

  const raw = localStorage.getItem(key);
  if (!raw) {
    initializeStorage(tenantId);
    const retry = localStorage.getItem(key);
    const parsed = JSON.parse(retry!);
    memoryCache[key] = parsed;
    return parsed;
  }
  const parsed = JSON.parse(raw);
  memoryCache[key] = parsed;
  return parsed;
}

export function saveConfig(config: ConfigGeneral, tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.CONFIG, tenantId);
  localStorage.setItem(key, JSON.stringify(config));
  memoryCache[key] = config;
}

export function getTiendas(tenantId?: string): Tienda[] {
  const key = getScopedKey(STORAGE_KEYS.TIENDAS, tenantId);
  if (memoryCache[key]) return memoryCache[key];

  const raw = localStorage.getItem(key);
  if (!raw) {
    initializeStorage(tenantId);
    const retry = localStorage.getItem(key);
    const parsed = JSON.parse(retry!) as Tienda[];
    memoryCache[key] = parsed;
    return parsed;
  }
  const parsed = JSON.parse(raw);
  memoryCache[key] = parsed;
  return parsed;
}

export function saveTiendas(tiendas: Tienda[], tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.TIENDAS, tenantId);
  localStorage.setItem(key, JSON.stringify(tiendas));
  memoryCache[key] = tiendas;
}

export function getRepartos(tenantId?: string): RepartoDia[] {
  const key = getScopedKey(STORAGE_KEYS.REPARTOS, tenantId);
  if (memoryCache[key]) return memoryCache[key];

  const raw = localStorage.getItem(key);
  if (!raw) {
    initializeStorage(tenantId);
    const retry = localStorage.getItem(key);
    const parsed = JSON.parse(retry || '[]') as RepartoDia[];
    memoryCache[key] = parsed;
    return parsed;
  }
  const parsed = JSON.parse(raw);
  memoryCache[key] = parsed;
  return parsed;
}

export function saveRepartos(repartos: RepartoDia[], tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.REPARTOS, tenantId);
  localStorage.setItem(key, JSON.stringify(repartos));
  memoryCache[key] = repartos;
}

export function getRepartoActualId(tenantId?: string): string | null {
  const key = getScopedKey(STORAGE_KEYS.REPARTO_ACTUAL_ID, tenantId);
  return localStorage.getItem(key);
}

export function setRepartoActualId(id: string | null, tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.REPARTO_ACTUAL_ID, tenantId);
  if (id === null) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, id);
  }
}

// Generate dynamic formula or raw financial calculations for a single store row
export function calcularTotalesFila(
  fila: FilaReparto, 
  precioFrijol: number = 18.00,
  precioTotopos: number = 30.00,
  precioSalsas: number = 20.00,
  precioMasa: number = 18.00
): { kgNetos: number; totalVenta: number; pagoSugerido: number; deudor: number; estado: 'PAGADO' | 'DEBE' | 'PARCIAL' } {
  const kgNetos = Math.max(0, (fila.kgManana || 0) + (fila.kgTarde || 0) + ((fila.mediosKilos || 0) * 0.5) - (fila.cambios || 0));
  const precioFrijolEfectivo = (fila.precioFrijolHistorico !== undefined && fila.precioFrijolHistorico !== null && fila.precioFrijolHistorico > 0)
    ? fila.precioFrijolHistorico
    : (precioFrijol || 18.00);

  const precioMasaEfectivo = (fila.precioMasaHistorico !== undefined && fila.precioMasaHistorico !== null && fila.precioMasaHistorico > 0)
    ? fila.precioMasaHistorico
    : (precioMasa || 18.00);

  // Frijol neto a cobrar: entregado menos devolución / merma de frijol
  const frijolNeto = Math.max(0, (fila.frijol || 0) - (fila.mermaFrijol || 0));

  const totalVenta = parseFloat((
    (kgNetos * (fila.precioBaseHistorico || 0)) + 
    ((fila.kgMasa || 0) * precioMasaEfectivo) +
    (frijolNeto * precioFrijolEfectivo) + 
    ((fila.totopos || 0) * (precioTotopos || 30.00)) + 
    ((fila.salsas || 0) * (precioSalsas || 20.00)) + 
    (fila.otros || 0)
  ).toFixed(2));
  
  const pago = fila.pago || 0;
  const deudor = parseFloat(Math.max(0, totalVenta - pago).toFixed(2));
  
  let estado: 'PAGADO' | 'DEBE' | 'PARCIAL' = 'PAGADO';
  if (pago === 0 && totalVenta > 0) {
    estado = 'DEBE';
  } else if (pago > 0 && pago < totalVenta) {
    estado = 'PARCIAL';
  }

  return {
    kgNetos,
    totalVenta,
    pagoSugerido: totalVenta,
    deudor,
    estado
  };
}

// Recalculates total values for the entire Delivery day
export function calcularTotalesDia(
  reparto: RepartoDia, 
  precioFrijol: number,
  precioTotopos: number = 30.00,
  precioSalsas: number = 20.00,
  precioMasa: number = 18.00
): RepartoDia {
  let totalGeneralKg = 0;
  let totalVentaPesos = 0;
  let totalCobradoPesos = 0;
  let totalDeudaPesos = 0;

  const filasActualizadas = reparto.filas.map(fila => {
    const { kgNetos, totalVenta, deudor } = calcularTotalesFila(fila, precioFrijol, precioTotopos, precioSalsas, precioMasa);
    totalGeneralKg += kgNetos;
    totalVentaPesos += totalVenta;
    totalCobradoPesos += fila.pago;
    totalDeudaPesos += deudor;
    return fila;
  });

  return {
    ...reparto,
    filas: filasActualizadas,
    totalGeneralKg: parseFloat(totalGeneralKg.toFixed(2)),
    totalVentaPesos: parseFloat(totalVentaPesos.toFixed(2)),
    totalCobradoPesos: parseFloat(totalCobradoPesos.toFixed(2)),
    totalDeudaPesos: parseFloat(totalDeudaPesos.toFixed(2)),
    updatedAt: new Date().toISOString()
  };
}

// Initiate a brand new delivery sheet (usually copy of stores or blank sheet)
export function iniciarNuevoReparto(
  fecha: string, 
  repartidor: string, 
  ruta: string, 
  tiendas: Tienda[],
  config: ConfigGeneral
): RepartoDia {
  const filas: FilaReparto[] = tiendas
    .filter(t => t.activo)
    .map(t => ({
      tiendaId: t.id,
      tiendaNombre: t.nombre,
      precioBaseHistorico: t.precioBase,
      precioMasaHistorico: (t.precioMasa !== undefined && t.precioMasa > 0) ? t.precioMasa : (config.precioMasaDefault || 18.00),
      precioFrijolHistorico: (t.precioFrijol !== undefined && t.precioFrijol > 0) ? t.precioFrijol : config.precioFrijolDefault,
      kgManana: 0,
      kgTarde: 0,
      kgMasa: 0,
      mediosKilos: 0,
      cambios: 0,
      frijol: 0,
      mermaFrijol: 0,
      totopos: 0,
      salsas: 0,
      otros: 0,
      pago: 0,
      pagoManual: false
    }));

  const nuevo: RepartoDia = {
    id: `reparto-${fecha}-${Date.now()}`,
    fecha,
    repartidor,
    ruta,
    observaciones: '',
    completado: false,
    filas,
    totalGeneralKg: 0,
    totalVentaPesos: 0,
    totalCobradoPesos: 0,
    totalDeudaPesos: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  return nuevo;
}

// Clears all past deliveries, pending route closures, POS caja sales, and operational logs while strictly preserving tiendas, config, and user session
export function limpiarHistorialOperativo(tenantId?: string): void {
  // Clear active and history repartos
  setRepartoActualId(null, tenantId);
  saveRepartos([], tenantId);
  
  // Clear other operational logs & cajas
  // Note: These keys could also be scoped in a future sub-phase
  localStorage.removeItem('t_control_pos_sales');
  localStorage.removeItem('t_control_produccion_log');
  localStorage.removeItem('t_control_compras');
  localStorage.removeItem('t_control_audit_logs');
  localStorage.removeItem('t_control_timeline_events');
  localStorage.removeItem('reparto_ultimo_cierre');
  localStorage.removeItem('reparto_modo_lectura');
}

// Clears absolutely everything: all stores/clients, delivery history, active delivery, POS caja sales, and resets config to clean state
export function limpiarTodoDeFabrica(tenantId?: string, nuevoNombreTortilleria?: string): ConfigGeneral {
  const cleanConfig: ConfigGeneral = {
    ...DEFAULT_CONFIG,
    nombreTortilleria: nuevoNombreTortilleria?.trim() || 'Mi Tortillería'
  };

  setRepartoActualId(null, tenantId);
  saveRepartos([], tenantId);
  saveTiendas([], tenantId);
  saveConfig(cleanConfig, tenantId);

  // Clear operational modules, cajas & historical registries
  localStorage.removeItem('t_control_pos_sales');
  localStorage.removeItem('t_control_produccion_log');
  localStorage.removeItem('t_control_compras');
  localStorage.removeItem('t_control_audit_logs');
  localStorage.removeItem('t_control_timeline_events');
  localStorage.removeItem('reparto_ultimo_cierre');
  localStorage.removeItem('reparto_modo_lectura');

  // Update tortilleria name in logged-in user profile if exists
  const userStr = localStorage.getItem('t_control_logged_user');
  if (userStr) {
    try {
      const parsedUser = JSON.parse(userStr);
      parsedUser.tortilleria = cleanConfig.nombreTortilleria;
      localStorage.setItem('t_control_logged_user', JSON.stringify(parsedUser));
    } catch (e) {
      console.warn('Error updating user tortilleria name in storage:', e);
    }
  }

  return cleanConfig;
}

// =========================================================================
// POS Mostrador: Persistencia Local Scoped, Inventario y Movimientos de Caja
// =========================================================================

export function getPOSSales(tenantId?: string): POSVentaDirecta[] {
  const key = getScopedKey(STORAGE_KEYS.POS_SALES, tenantId);
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Error reading POS sales from storage:', e);
    return [];
  }
}

export function savePOSSales(sales: POSVentaDirecta[], tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.POS_SALES, tenantId);
  localStorage.setItem(key, JSON.stringify(sales));
}

// -------------------------------------------------------------------------
// Sync Queue: Cola de operaciones de sincronización offline-first
// -------------------------------------------------------------------------

export function getSyncQueue(tenantId?: string): SyncOperation[] {
  const key = getScopedKey(STORAGE_KEYS.SYNC_QUEUE, tenantId);
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Error reading sync queue:', e);
    return [];
  }
}

export function saveSyncQueue(queue: SyncOperation[], tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.SYNC_QUEUE, tenantId);
  localStorage.setItem(key, JSON.stringify(queue));
}

export function enqueueSyncOperation(
  op: Omit<SyncOperation, 'operationId' | 'createdAt' | 'status' | 'attempts'>,
  tenantId?: string
): SyncOperation {
  const queue = getSyncQueue(tenantId);
  // Idempotencia estricta de cola: verificar si ya existe una operación para la entidad
  const existing = queue.find(
    item => item.entity === op.entity && item.entityId === op.entityId
  );
  if (existing) {
    return existing;
  }

  const newOp: SyncOperation = {
    operationId: `sync_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    createdAt: new Date().toISOString(),
    status: 'PENDIENTE',
    attempts: 0,
    ...op
  };

  saveSyncQueue([...queue, newOp], tenantId);
  return newOp;
}

export function updateSyncOperation(
  operationId: string,
  updates: Partial<SyncOperation>,
  tenantId?: string
): void {
  const queue = getSyncQueue(tenantId);
  const updatedQueue = queue.map(item => {
    if (item.operationId === operationId) {
      return { ...item, ...updates };
    }
    return item;
  });
  saveSyncQueue(updatedQueue, tenantId);
}

// -------------------------------------------------------------------------
// Inventario Mostrador: Movimientos e Idempotencia por ventaId
// -------------------------------------------------------------------------

export function getInventoryMovements(tenantId?: string): MovimientoInventario[] {
  const key = getScopedKey(STORAGE_KEYS.INVENTORY_MOVEMENTS, tenantId);
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Error reading inventory movements:', e);
    return [];
  }
}

export function saveInventoryMovements(movements: MovimientoInventario[], tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.INVENTORY_MOVEMENTS, tenantId);
  localStorage.setItem(key, JSON.stringify(movements));
}

export function getStockMostrador(tenantId?: string): Record<string, number> {
  const key = getScopedKey(STORAGE_KEYS.STOCK_MOSTRADOR, tenantId);
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : { tortilla: 100, masa: 50, totopos: 50, salsas: 50, frijol: 50 };
  } catch (e) {
    return { tortilla: 100, masa: 50, totopos: 50, salsas: 50, frijol: 50 };
  }
}

export function saveStockMostrador(stock: Record<string, number>, tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.STOCK_MOSTRADOR, tenantId);
  localStorage.setItem(key, JSON.stringify(stock));
}

/**
 * Registra movimientos de inventario asociados a una venta POS.
 * IDEMPOTENTE: Si ya existen movimientos para ventaId, jamás los duplica.
 */
export function recordInventoryMovementsForSale(
  sale: POSVentaDirecta,
  tenantId?: string
): MovimientoInventario[] {
  const existingMovements = getInventoryMovements(tenantId);
  
  // Idempotency check: ¿Esta venta ya descontó inventario previamente?
  const alreadyRecorded = existingMovements.some(m => m.ventaId === sale.id);
  if (alreadyRecorded) {
    return existingMovements.filter(m => m.ventaId === sale.id);
  }

  const now = new Date().toISOString();
  const newMovements: MovimientoInventario[] = [];

  if (sale.totalKgTortilla > 0) {
    newMovements.push({
      id: `mov_inv_${sale.id}_tortilla`,
      tenantId: sale.tenantId || tenantId || 'general',
      ventaId: sale.id,
      fecha: sale.fechaCompleta || now,
      productoId: 'tortilla',
      productoNombre: 'Tortilla (Kg y Medios)',
      cantidad: sale.totalKgTortilla,
      unidad: 'kg',
      tipo: 'VENTA_POS',
      createdAt: now
    });
  }

  if (sale.totalKgMasa > 0) {
    newMovements.push({
      id: `mov_inv_${sale.id}_masa`,
      tenantId: sale.tenantId || tenantId || 'general',
      ventaId: sale.id,
      fecha: sale.fechaCompleta || now,
      productoId: 'masa',
      productoNombre: 'Masa de Maíz',
      cantidad: sale.totalKgMasa,
      unidad: 'kg',
      tipo: 'VENTA_POS',
      createdAt: now
    });
  }

  if (sale.totalTotopos > 0) {
    newMovements.push({
      id: `mov_inv_${sale.id}_totopos`,
      tenantId: sale.tenantId || tenantId || 'general',
      ventaId: sale.id,
      fecha: sale.fechaCompleta || now,
      productoId: 'totopos',
      productoNombre: 'Totopos Bolsa',
      cantidad: sale.totalTotopos,
      unidad: 'paquetes',
      tipo: 'VENTA_POS',
      createdAt: now
    });
  }

  if (sale.totalSalsas > 0) {
    newMovements.push({
      id: `mov_inv_${sale.id}_salsas`,
      tenantId: sale.tenantId || tenantId || 'general',
      ventaId: sale.id,
      fecha: sale.fechaCompleta || now,
      productoId: 'salsas',
      productoNombre: 'Salsas Caseras',
      cantidad: sale.totalSalsas,
      unidad: 'piezas',
      tipo: 'VENTA_POS',
      createdAt: now
    });
  }

  if (sale.totalFrijol > 0) {
    newMovements.push({
      id: `mov_inv_${sale.id}_frijol`,
      tenantId: sale.tenantId || tenantId || 'general',
      ventaId: sale.id,
      fecha: sale.fechaCompleta || now,
      productoId: 'frijol',
      productoNombre: 'Frijol Cocido',
      cantidad: sale.totalFrijol,
      unidad: 'piezas',
      tipo: 'VENTA_POS',
      createdAt: now
    });
  }

  if (newMovements.length > 0) {
    const updatedMovements = [...newMovements, ...existingMovements];
    saveInventoryMovements(updatedMovements, tenantId);

    // Actualizar stock proyectado de mostrador
    const currentStock = getStockMostrador(tenantId);
    if (sale.totalKgTortilla > 0) currentStock.tortilla = Math.max(0, Number((currentStock.tortilla - sale.totalKgTortilla).toFixed(3)));
    if (sale.totalKgMasa > 0) currentStock.masa = Math.max(0, Number((currentStock.masa - sale.totalKgMasa).toFixed(3)));
    if (sale.totalTotopos > 0) currentStock.totopos = Math.max(0, currentStock.totopos - sale.totalTotopos);
    if (sale.totalSalsas > 0) currentStock.salsas = Math.max(0, currentStock.salsas - sale.totalSalsas);
    if (sale.totalFrijol > 0) currentStock.frijol = Math.max(0, currentStock.frijol - sale.totalFrijol);
    saveStockMostrador(currentStock, tenantId);
  }

  return newMovements;
}

// -------------------------------------------------------------------------
// Caja y Ledger de Transacciones: Idempotencia por ventaId
// -------------------------------------------------------------------------

export function getCashTransactions(tenantId?: string): MovimientoCaja[] {
  const key = getScopedKey(STORAGE_KEYS.CASH_TRANSACTIONS, tenantId);
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Error reading cash transactions:', e);
    return [];
  }
}

export function saveCashTransactions(transactions: MovimientoCaja[], tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.CASH_TRANSACTIONS, tenantId);
  localStorage.setItem(key, JSON.stringify(transactions));
}

/**
 * Registra un movimiento de caja asociado a una venta POS.
 * IDEMPOTENTE: Si ya existe un movimiento de caja para ventaId, jamás lo duplica.
 */
export function recordCashTransactionForSale(
  sale: POSVentaDirecta,
  tenantId?: string
): MovimientoCaja | null {
  const existingTransactions = getCashTransactions(tenantId);
  
  // Idempotency check: ¿Esta venta ya generó movimiento de caja?
  const alreadyRecorded = existingTransactions.some(t => t.ventaId === sale.id);
  if (alreadyRecorded) {
    return existingTransactions.find(t => t.ventaId === sale.id) || null;
  }

  const now = new Date().toISOString();
  const newTx: MovimientoCaja = {
    id: `tx_${sale.id}`,
    tenantId: sale.tenantId || tenantId || 'general',
    ventaId: sale.id,
    fecha: sale.fechaCompleta || now,
    tipo: 'VENTA_POS',
    metodoPago: sale.metodoPago,
    importe: sale.total,
    usuario: sale.cajero,
    usuarioUid: sale.cajeroUid,
    createdAt: now
  };

  saveCashTransactions([newTx, ...existingTransactions], tenantId);
  return newTx;
}

// -------------------------------------------------------------------------
// Sincronización Descendente Multi-Dispositivo & Proyección Idempotente
// -------------------------------------------------------------------------

/**
 * Aplica una venta POS sincronizada desde Firestore de forma 100% idempotente:
 * 1. Registra o actualiza la venta en el almacenamiento local sin duplicar venta.id
 * 2. Proyecta el movimiento de caja de manera idempotente (tx.ventaId === sale.id)
 * 3. Proyecta los movimientos de inventario y descuenta stock de manera idempotente (m.ventaId === sale.id)
 */
export function applySyncedPOSVentaLocally(
  sale: POSVentaDirecta,
  tenantId?: string
): { isNew: boolean; venta: POSVentaDirecta } {
  const currentSales = getPOSSales(tenantId);
  const existingIdx = currentSales.findIndex(s => s.id === sale.id);
  const isNew = existingIdx === -1;

  if (isNew) {
    savePOSSales([{ ...sale, synced: true, syncStatus: 'SINCRONIZADA' }, ...currentSales], tenantId);
  } else {
    currentSales[existingIdx] = {
      ...currentSales[existingIdx],
      ...sale,
      synced: true,
      syncStatus: 'SINCRONIZADA'
    };
    savePOSSales(currentSales, tenantId);
  }

  // Proyecciones idempotentes (verifican internamente si la ventaId ya fue procesada)
  recordCashTransactionForSale(sale, tenantId);
  recordInventoryMovementsForSale(sale, tenantId);

  return { isNew, venta: sale };
}

/**
 * Sincroniza un lote de ventas remotas desde Firestore:
 * Procesa cada venta de manera idempotente en la lista local, caja e inventario.
 */
export function syncRemotePOSVentasLocally(
  remoteVentas: POSVentaDirecta[],
  tenantId?: string
): { updatedSales: POSVentaDirecta[]; newCount: number } {
  if (!remoteVentas || remoteVentas.length === 0) {
    return { updatedSales: getPOSSales(tenantId), newCount: 0 };
  }

  const currentSales = getPOSSales(tenantId);
  const salesMap = new Map<string, POSVentaDirecta>();
  for (const s of currentSales) {
    salesMap.set(s.id, s);
  }

  let newCount = 0;
  for (const remoteSale of remoteVentas) {
    if (!salesMap.has(remoteSale.id)) {
      newCount++;
    }
    salesMap.set(remoteSale.id, {
      ...(salesMap.get(remoteSale.id) || {}),
      ...remoteSale,
      synced: true,
      syncStatus: 'SINCRONIZADA'
    });

    // Proyecciones idempotentes
    recordCashTransactionForSale(remoteSale, tenantId);
    recordInventoryMovementsForSale(remoteSale, tenantId);
  }

  const mergedSales = Array.from(salesMap.values()).sort(
    (a, b) => new Date(b.fechaCompleta || b.createdAt).getTime() - new Date(a.fechaCompleta || a.createdAt).getTime()
  );

  savePOSSales(mergedSales, tenantId);
  return { updatedSales: mergedSales, newCount };
}
