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
  SyncOperation,
  RegistroNomina
} from '../types';

export const STORAGE_KEYS = {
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
  NOMINAS: 't_control_nominas',
  AUDIT_LOGS: 't_control_audit_logs',
  TIMELINE: 't_control_timeline_events'
};

// In-memory cache to reduce JSON.parse overhead during tight UI loops
// IMPORTANT: This cache is transient and lost on page refresh.
const memoryCache: Record<string, any> = {};

/**
 * Generates a unique key for a tenant to ensure data isolation.
 */
export function getScopedKey(key: string, tenantId?: string): string {
  if (!tenantId || tenantId === 'legacy' || tenantId === 'undefined' || tenantId === 'null') return key;
  // If the key is already scoped (contains the prefix), don't scope it again
  const prefix = `t_${tenantId}_`;
  if (key.startsWith(prefix)) return key;
  return `${prefix}${key}`;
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

/**
 * Ensures basic structure exists in localStorage for a given tenant.
 */
export function initializeStorage(tenantId?: string) {
  const effectiveTenantId = tenantId || 'tenant_default';
  const PURGE_KEY = 'reparto_database_v5_clean_ready';

  if (!localStorage.getItem(PURGE_KEY)) {
    try {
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
    } catch (e) {
      console.error('Storage purge error:', e);
    }
  }

  const scopedConfigKey = getScopedKey(STORAGE_KEYS.CONFIG, effectiveTenantId);
  const scopedTiendasKey = getScopedKey(STORAGE_KEYS.TIENDAS, effectiveTenantId);
  const scopedRepartosKey = getScopedKey(STORAGE_KEYS.REPARTOS, effectiveTenantId);

  try {
    if (!localStorage.getItem(scopedConfigKey)) {
      localStorage.setItem(scopedConfigKey, JSON.stringify(DEFAULT_CONFIG));
    }
    if (!localStorage.getItem(scopedTiendasKey)) {
      localStorage.setItem(scopedTiendasKey, JSON.stringify(DEFAULT_TIENDAS));
    }
    if (!localStorage.getItem(scopedRepartosKey)) {
      localStorage.setItem(scopedRepartosKey, JSON.stringify([]));
    }
  } catch (e) {
    console.error('Storage initialization error:', e);
  }
}

/**
 * Retrieves configuration with multi-layer fallback.
 */
export function getConfig(tenantId?: string): ConfigGeneral {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.CONFIG, effectiveTenantId);

  if (memoryCache[key]) return memoryCache[key];

  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.nombreTortilleria) {
        memoryCache[key] = parsed;
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Config parse error, falling back to default:', e);
  }

  initializeStorage(effectiveTenantId);
  memoryCache[key] = DEFAULT_CONFIG;
  return DEFAULT_CONFIG;
}

export function saveConfig(config: ConfigGeneral, tenantId?: string): void {
  if (!config) return;
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.CONFIG, effectiveTenantId);
  try {
    localStorage.setItem(key, JSON.stringify(config));
    memoryCache[key] = config;
  } catch (e) {
    console.error('Error saving config:', e);
  }
}

export function getTiendas(tenantId?: string): Tienda[] {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.TIENDAS, effectiveTenantId);
  if (memoryCache[key]) return memoryCache[key];

  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Tienda[];
      if (Array.isArray(parsed)) {
        memoryCache[key] = parsed;
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Tiendas parse error:', e);
  }

  initializeStorage(effectiveTenantId);
  memoryCache[key] = DEFAULT_TIENDAS;
  return DEFAULT_TIENDAS;
}

export function saveTiendas(tiendas: Tienda[], tenantId?: string): void {
  if (!Array.isArray(tiendas)) return;
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.TIENDAS, effectiveTenantId);
  try {
    localStorage.setItem(key, JSON.stringify(tiendas));
    memoryCache[key] = tiendas;
  } catch (e) {
    console.error('Error saving tiendas:', e);
  }
}

export function getRepartos(tenantId?: string): RepartoDia[] {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.REPARTOS, effectiveTenantId);
  if (memoryCache[key]) return memoryCache[key];

  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as RepartoDia[];
      if (Array.isArray(parsed)) {
        memoryCache[key] = parsed;
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Repartos parse error:', e);
  }

  initializeStorage(effectiveTenantId);
  memoryCache[key] = [];
  return [];
}

export function saveRepartos(repartos: RepartoDia[], tenantId?: string): void {
  if (!Array.isArray(repartos)) return;
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.REPARTOS, effectiveTenantId);
  try {
    localStorage.setItem(key, JSON.stringify(repartos));
    memoryCache[key] = repartos;
  } catch (e) {
    console.error('Error saving repartos:', e);
  }
}

export function getRepartoActualId(tenantId?: string): string | null {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.REPARTO_ACTUAL_ID, effectiveTenantId);
  return localStorage.getItem(key);
}

export function setRepartoActualId(id: string | null, tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.REPARTO_ACTUAL_ID, effectiveTenantId);
  if (id === null) {
    localStorage.removeItem(key);
    delete memoryCache[key];
  } else {
    localStorage.setItem(key, id);
    memoryCache[key] = id;
  }
}

// =========================================================================
// POS Mostrador Helpers
// =========================================================================

export function getPOSSales(tenantId?: string): POSVentaDirecta[] {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.POS_SALES, effectiveTenantId);
  if (memoryCache[key]) return memoryCache[key];

  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      memoryCache[key] = parsed;
      return parsed;
    }
  } catch (e) {
    console.warn('Error reading POS sales:', e);
  }
  return [];
}

export function savePOSSales(sales: POSVentaDirecta[], tenantId?: string): void {
  if (!Array.isArray(sales)) return;
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.POS_SALES, effectiveTenantId);
  try {
    localStorage.setItem(key, JSON.stringify(sales));
    memoryCache[key] = sales;
  } catch (e) {
    console.error('Error saving POS sales:', e);
  }
}

/**
 * Registers a production log entry in local storage.
 */
export function getProduccionLogs(tenantId?: string): any[] {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.PRODUCCION_LOG, effectiveTenantId);
  if (memoryCache[key]) return memoryCache[key];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    memoryCache[key] = parsed;
    return parsed;
  } catch { return []; }
}

export function saveProduccionLogs(logs: any[], tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.PRODUCCION_LOG, effectiveTenantId);
  localStorage.setItem(key, JSON.stringify(logs));
  memoryCache[key] = logs;
}

/**
 * Registers a purchase entry in local storage.
 */
export function getCompras(tenantId?: string): any[] {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.COMPRAS, effectiveTenantId);
  if (memoryCache[key]) return memoryCache[key];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    memoryCache[key] = parsed;
    return parsed;
  } catch { return []; }
}

export function saveCompras(compras: any[], tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.COMPRAS, effectiveTenantId);
  localStorage.setItem(key, JSON.stringify(compras));
  memoryCache[key] = compras;
}

/**
 * Registers and retrieves payroll (nóminas) entries in local storage.
 */
export function getNominas(tenantId?: string): RegistroNomina[] {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.NOMINAS, effectiveTenantId);
  if (memoryCache[key]) return memoryCache[key];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    memoryCache[key] = parsed;
    return parsed;
  } catch { return []; }
}

export function saveNominas(nominas: RegistroNomina[], tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.NOMINAS, effectiveTenantId);
  localStorage.setItem(key, JSON.stringify(nominas));
  memoryCache[key] = nominas;
}

export function saveNomina(nomina: RegistroNomina, tenantId?: string): void {
  const nominas = getNominas(tenantId);
  const index = nominas.findIndex(n => n.id === nomina.id);
  if (index >= 0) {
    nominas[index] = nomina;
  } else {
    nominas.unshift(nomina);
  }
  saveNominas(nominas, tenantId);
}

export function deleteNomina(id: string, tenantId?: string): void {
  const nominas = getNominas(tenantId).filter(n => n.id !== id);
  saveNominas(nominas, tenantId);
}

// -------------------------------------------------------------------------
// Sync Queue
// -------------------------------------------------------------------------

export function getSyncQueue(tenantId?: string): SyncOperation[] {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.SYNC_QUEUE, effectiveTenantId);
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Error reading sync queue:', e);
    return [];
  }
}

export function saveSyncQueue(queue: SyncOperation[], tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.SYNC_QUEUE, effectiveTenantId);
  localStorage.setItem(key, JSON.stringify(queue));
}

export function enqueueSyncOperation(
  op: Omit<SyncOperation, 'operationId' | 'createdAt' | 'status' | 'attempts'>,
  tenantId?: string
): SyncOperation {
  const effectiveTenantId = tenantId || 'tenant_default';
  const queue = getSyncQueue(effectiveTenantId);
  const existingIdx = queue.findIndex(item => item.entity === op.entity && item.entityId === op.entityId);
  
  if (existingIdx !== -1) {
    const existing = queue[existingIdx];
    // If it was already synchronized, or if it has new updates, re-queue with updated payload
    const updated: SyncOperation = {
      ...existing,
      payload: op.payload,
      operation: op.operation,
      status: 'PENDIENTE',
      nextRetryAt: undefined,
      lastError: undefined
    };
    const nextQueue = [...queue];
    nextQueue[existingIdx] = updated;
    saveSyncQueue(nextQueue, effectiveTenantId);
    return updated;
  }

  const newOp: SyncOperation = {
    operationId: `sync_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    createdAt: new Date().toISOString(),
    status: 'PENDIENTE',
    attempts: 0,
    ...op
  };

  saveSyncQueue([...queue, newOp], effectiveTenantId);
  return newOp;
}

export function updateSyncOperation(
  operationId: string,
  updates: Partial<SyncOperation>,
  tenantId?: string
): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const queue = getSyncQueue(effectiveTenantId);
  const updatedQueue = queue.map(item => item.operationId === operationId ? { ...item, ...updates } : item);
  saveSyncQueue(updatedQueue, effectiveTenantId);
}

export function pruneSyncQueue(tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const queue = getSyncQueue(effectiveTenantId);
  const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
  const filtered = queue.filter(op => {
    if (op.status === 'SINCRONIZADA') {
      return new Date(op.createdAt).getTime() > oneDayAgo;
    }
    return true;
  });
  if (filtered.length !== queue.length) {
    saveSyncQueue(filtered, effectiveTenantId);
  }
}

export function markPOSSaleAsSyncedLocally(saleId: string, tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const currentSales = getPOSSales(effectiveTenantId);
  const idx = currentSales.findIndex(s => s.id === saleId);
  if (idx !== -1) {
    currentSales[idx] = {
      ...currentSales[idx],
      synced: true,
      syncStatus: 'SINCRONIZADA',
      lastSyncedAt: new Date().toISOString()
    };
    savePOSSales(currentSales, effectiveTenantId);
  }
}

// -------------------------------------------------------------------------
// Inventario Mostrador: Movimientos e Idempotencia por ventaId
// -------------------------------------------------------------------------

export function getInventoryMovements(tenantId?: string): MovimientoInventario[] {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.INVENTORY_MOVEMENTS, effectiveTenantId);
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Error reading inventory movements:', e);
    return [];
  }
}

export function saveInventoryMovements(movements: MovimientoInventario[], tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.INVENTORY_MOVEMENTS, effectiveTenantId);
  localStorage.setItem(key, JSON.stringify(movements));
}

export function getStockMostrador(tenantId?: string): Record<string, number> {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.STOCK_MOSTRADOR, effectiveTenantId);
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : { tortilla: 100, masa: 50, totopos: 50, salsas: 50, frijol: 50 };
  } catch (e) {
    return { tortilla: 100, masa: 50, totopos: 50, salsas: 50, frijol: 50 };
  }
}

export function saveStockMostrador(stock: Record<string, number>, tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.STOCK_MOSTRADOR, effectiveTenantId);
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
  const effectiveTenantId = tenantId || sale.tenantId || 'tenant_default';
  const existingMovements = getInventoryMovements(effectiveTenantId);
  
  if (existingMovements.some(m => m.ventaId === sale.id)) {
    return existingMovements.filter(m => m.ventaId === sale.id);
  }

  const now = new Date().toISOString();
  const newMovements: MovimientoInventario[] = [];

  const addMov = (prodId: string, name: string, qty: number, unit: 'kg' | 'paquetes' | 'piezas') => {
    if (qty <= 0) return;
    newMovements.push({
      id: `mov_inv_${sale.id}_${prodId}`,
      tenantId: effectiveTenantId,
      ventaId: sale.id,
      fecha: sale.fechaCompleta || now,
      productoId: prodId,
      productoNombre: name,
      cantidad: qty,
      unidad: unit,
      tipo: 'VENTA_POS',
      createdAt: now
    });
  };

  addMov('tortilla', 'Tortilla (Kg y Medios)', sale.totalKgTortilla || 0, 'kg');
  addMov('masa', 'Masa de Maíz', sale.totalKgMasa || 0, 'kg');
  addMov('totopos', 'Totopos Bolsa', sale.totalTotopos || 0, 'paquetes');
  addMov('salsas', 'Salsas Caseras', sale.totalSalsas || 0, 'piezas');
  addMov('frijol', 'Frijol Cocido', sale.totalFrijol || 0, 'piezas');

  if (newMovements.length > 0) {
    saveInventoryMovements([...newMovements, ...existingMovements], effectiveTenantId);
    const stock = getStockMostrador(effectiveTenantId);
    if (sale.totalKgTortilla && sale.totalKgTortilla > 0) stock.tortilla = Math.max(0, Number((stock.tortilla - sale.totalKgTortilla).toFixed(3)));
    if (sale.totalKgMasa && sale.totalKgMasa > 0) stock.masa = Math.max(0, Number((stock.masa - sale.totalKgMasa).toFixed(3)));
    if (sale.totalTotopos && sale.totalTotopos > 0) stock.totopos = Math.max(0, stock.totopos - sale.totalTotopos);
    if (sale.totalSalsas && sale.totalSalsas > 0) stock.salsas = Math.max(0, stock.salsas - sale.totalSalsas);
    if (sale.totalFrijol && sale.totalFrijol > 0) stock.frijol = Math.max(0, stock.frijol - sale.totalFrijol);
    saveStockMostrador(stock, effectiveTenantId);
  }

  return newMovements;
}

// -------------------------------------------------------------------------
// Caja y Ledger de Transacciones
// -------------------------------------------------------------------------

export function getCashTransactions(tenantId?: string): MovimientoCaja[] {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.CASH_TRANSACTIONS, effectiveTenantId);
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Error reading cash transactions:', e);
    return [];
  }
}

export function saveCashTransactions(transactions: MovimientoCaja[], tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';
  const key = getScopedKey(STORAGE_KEYS.CASH_TRANSACTIONS, effectiveTenantId);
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
  const effectiveTenantId = tenantId || sale.tenantId || 'tenant_default';
  const existingTransactions = getCashTransactions(effectiveTenantId);
  
  if (existingTransactions.some(t => t.ventaId === sale.id)) {
    return existingTransactions.find(t => t.ventaId === sale.id) || null;
  }

  const now = new Date().toISOString();
  const newTx: MovimientoCaja = {
    id: `tx_${sale.id}`,
    tenantId: effectiveTenantId,
    ventaId: sale.id,
    fecha: sale.fechaCompleta || now,
    tipo: 'VENTA_POS',
    metodoPago: sale.metodoPago,
    importe: sale.total,
    usuario: sale.cajero,
    usuarioUid: sale.cajeroUid,
    createdAt: now
  };

  saveCashTransactions([newTx, ...existingTransactions], effectiveTenantId);
  return newTx;
}

// -------------------------------------------------------------------------
// Sincronización Descendente Multi-Dispositivo & Proyección Idempotente
// -------------------------------------------------------------------------

/**
 * Aplica una venta POS sincronizada desde Firestore de forma 100% idempotente:
 */
export function applySyncedPOSVentaLocally(
  sale: POSVentaDirecta,
  tenantId?: string
): { isNew: boolean; venta: POSVentaDirecta } {
  const effectiveTenantId = tenantId || sale.tenantId || 'tenant_default';
  const currentSales = getPOSSales(effectiveTenantId);
  const existingIdx = currentSales.findIndex(s => s.id === sale.id);
  const isNew = existingIdx === -1;

  if (isNew) {
    savePOSSales([{ ...sale, synced: true, syncStatus: 'SINCRONIZADA' }, ...currentSales], effectiveTenantId);
  } else {
    currentSales[existingIdx] = { ...currentSales[existingIdx], ...sale, synced: true, syncStatus: 'SINCRONIZADA' };
    savePOSSales(currentSales, effectiveTenantId);
  }

  recordCashTransactionForSale(sale, effectiveTenantId);
  recordInventoryMovementsForSale(sale, effectiveTenantId);

  return { isNew, venta: sale };
}

/**
 * Sincroniza un lote de ventas remotas desde Firestore de forma ultra-optimizada y no bloqueante:
 */
export function syncRemotePOSVentasLocally(
  remoteVentas: POSVentaDirecta[],
  tenantId?: string
): { updatedSales: POSVentaDirecta[]; newCount: number } {
  const effectiveTenantId = tenantId || 'tenant_default';
  if (!remoteVentas || remoteVentas.length === 0) {
    return { updatedSales: getPOSSales(effectiveTenantId), newCount: 0 };
  }

  const currentSales = getPOSSales(effectiveTenantId);
  const salesMap = new Map<string, POSVentaDirecta>();
  for (const s of currentSales) salesMap.set(s.id, s);

  // Detect genuinely new sales to avoid repeated disk reads/writes in loops
  const trulyNewSales: POSVentaDirecta[] = [];
  let hasStatusChange = false;

  for (const remoteSale of remoteVentas) {
    const existing = salesMap.get(remoteSale.id);
    if (!existing) {
      trulyNewSales.push(remoteSale);
      salesMap.set(remoteSale.id, { ...remoteSale, synced: true, syncStatus: 'SINCRONIZADA' });
    } else if (!existing.synced || existing.syncStatus !== 'SINCRONIZADA') {
      salesMap.set(remoteSale.id, { ...existing, ...remoteSale, synced: true, syncStatus: 'SINCRONIZADA' });
      hasStatusChange = true;
    }
  }

  // If nothing new arrived and no status changed, do not block the thread with disk writes
  if (trulyNewSales.length === 0 && !hasStatusChange) {
    return { updatedSales: currentSales, newCount: 0 };
  }

  // Only record transactions and inventory movements for the genuinely new sales
  if (trulyNewSales.length > 0) {
    for (const newSale of trulyNewSales) {
      recordCashTransactionForSale(newSale, effectiveTenantId);
      recordInventoryMovementsForSale(newSale, effectiveTenantId);
    }
  }

  const mergedSales = Array.from(salesMap.values()).sort(
    (a, b) => new Date(b.fechaCompleta || b.createdAt).getTime() - new Date(a.fechaCompleta || a.createdAt).getTime()
  );

  savePOSSales(mergedSales, effectiveTenantId);

  // Notify listeners like CierreView so drawer metrics update without page reloads
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('t_control_pos_sync'));
  }

  return { updatedSales: mergedSales, newCount: trulyNewSales.length };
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

  return { kgNetos, totalVenta, pagoSugerido: totalVenta, deudor, estado };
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

// Initiate a brand new delivery sheet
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

  return {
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
}

// Clears all past deliveries, pending route closures, POS caja sales, and operational logs while strictly preserving tiendas, config, and user session
export function limpiarHistorialOperativo(tenantId?: string): void {
  const effectiveTenantId = tenantId || 'tenant_default';

  setRepartoActualId(null, effectiveTenantId);
  saveRepartos([], effectiveTenantId);
  savePOSSales([], effectiveTenantId);
  saveProduccionLogs([], effectiveTenantId);
  saveCompras([], effectiveTenantId);

  const keysToClear = [
    STORAGE_KEYS.SYNC_QUEUE,
    STORAGE_KEYS.INVENTORY_MOVEMENTS,
    STORAGE_KEYS.CASH_TRANSACTIONS,
    STORAGE_KEYS.STOCK_MOSTRADOR,
    STORAGE_KEYS.AUDIT_LOGS,
    STORAGE_KEYS.TIMELINE,
    'reparto_ultimo_cierre',
    'reparto_modo_lectura'
  ];

  keysToClear.forEach(baseKey => {
    const key = getScopedKey(baseKey, effectiveTenantId);
    localStorage.removeItem(key);
    delete memoryCache[key];
  });
}

// Clears absolutely everything: all stores/clients, delivery history, active delivery, POS caja sales, and resets config to clean state
export function limpiarTodoDeFabrica(tenantId?: string, nuevoNombreTortilleria?: string): ConfigGeneral {
  const effectiveTenantId = tenantId || 'tenant_default';
  const cleanConfig: ConfigGeneral = {
    ...DEFAULT_CONFIG,
    nombreTortilleria: nuevoNombreTortilleria?.trim() || 'Mi Tortillería'
  };

  // 1. Clear operational history first
  limpiarHistorialOperativo(effectiveTenantId);

  // 2. Clear master data
  saveTiendas([], effectiveTenantId);
  saveConfig(cleanConfig, effectiveTenantId);

  // 3. Update tortilleria name in logged-in user profile if exists (preserved identity)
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
