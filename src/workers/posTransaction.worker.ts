/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { POSItem, POSVentaDirecta, MovimientoInventario, MovimientoCaja } from '../types';

export interface ProcessTransactionPayload {
  cart: POSItem[];
  metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'CREDITO';
  numericPagoCon: number;
  total?: number;
  user: {
    uid?: string;
    userId?: string;
    nombre?: string;
    tenantId?: string;
  } | null;
  cliente: {
    id: string;
    nombre: string;
  } | null;
  todayStr: string;
  currentStock?: Record<string, number>;
  strictInventory?: boolean;
  firebaseConfig?: {
    projectId: string;
    firestoreDatabaseId?: string;
    apiKey?: string;
  };
  authToken?: string | null;
}

export interface WorkerSuccessResponse {
  status: 'exito';
  success: true;
  venta: POSVentaDirecta;
  updatedStock: Record<string, number>;
  inventoryMovements: MovimientoInventario[];
  cajaMovement: MovimientoCaja;
  stockWarnings: string[];
  firestoreResult: {
    synced: boolean;
    syncStatus: 'SINCRONIZADA' | 'PENDIENTE' | 'ERROR';
    error?: string;
    responseTimeMs?: number;
  };
}

export interface WorkerErrorResponse {
  status: 'error';
  success: false;
  error: string;
  code?: 'INSUFFICIENT_FUNDS' | 'INSUFFICIENT_STOCK' | 'INVALID_CART' | 'PROCESSING_ERROR' | 'TIMEOUT' | 'UNKNOWN';
  missing?: number;
  details?: any;
}

export type WorkerMessage = 
  | { type: 'PROCESS_TRANSACTION'; id: string; payload: ProcessTransactionPayload }
  | { type: 'CALCULATE_TOTALS'; id: string; payload: { cart: POSItem[]; numericPagoCon: number; metodoPago: string } };

/**
 * Transforms a standard JS object into Firestore REST API Value structure
 */
function toFirestoreValue(val: any): any {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === 'boolean') {
    return { booleanValue: val };
  }
  if (typeof val === 'number') {
    if (Number.isInteger(val)) {
      return { integerValue: String(val) };
    }
    return { doubleValue: val };
  }
  if (typeof val === 'string') {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    return {
      arrayValue: {
        values: val.filter(v => v !== undefined).map(toFirestoreValue)
      }
    };
  }
  if (typeof val === 'object') {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function toFirestoreFields(obj: Record<string, any>): Record<string, any> {
  const fields: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  return fields;
}

/**
 * Writes the transaction document directly to Firestore via REST API off the main thread
 */
async function writeTransactionToFirestore(
  venta: POSVentaDirecta,
  firebaseConfig?: { projectId: string; firestoreDatabaseId?: string; apiKey?: string },
  authToken?: string | null
): Promise<{ synced: boolean; syncStatus: 'SINCRONIZADA' | 'PENDIENTE' | 'ERROR'; error?: string; responseTimeMs?: number }> {
  if (!firebaseConfig?.projectId) {
    return { synced: false, syncStatus: 'PENDIENTE', error: 'No Firebase configuration provided' };
  }

  const startTime = Date.now();
  const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';
  const docId = venta.id;
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${databaseId}/documents/ventas/${docId}`;

  const payload = {
    ...venta,
    synced: true,
    syncStatus: 'SINCRONIZADA',
    lastSyncedAt: new Date().toISOString()
  };

  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(url, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        fields: toFirestoreFields(payload)
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    const responseTimeMs = Date.now() - startTime;

    if (res.ok) {
      return {
        synced: true,
        syncStatus: 'SINCRONIZADA',
        responseTimeMs
      };
    } else {
      const errText = await res.text().catch(() => '');
      return {
        synced: false,
        syncStatus: 'PENDIENTE',
        error: `Firestore HTTP ${res.status}: ${errText.substring(0, 150)}`,
        responseTimeMs
      };
    }
  } catch (err: any) {
    const responseTimeMs = Date.now() - startTime;
    return {
      synced: false,
      syncStatus: 'PENDIENTE',
      error: err.name === 'AbortError' ? 'Timeout en conexión a Firestore' : (err.message || 'Error de red en Worker'),
      responseTimeMs
    };
  }
}

/**
 * Main Web Worker message dispatcher
 */
self.onmessage = async (e: MessageEvent<WorkerMessage>) => {
  const message = e.data;
  if (!message || typeof message !== 'object') return;

  if (message.type === 'PROCESS_TRANSACTION') {
    const { id, payload } = message;
    try {
      const {
        cart = [],
        metodoPago,
        numericPagoCon = 0,
        user,
        cliente,
        todayStr,
        currentStock = { tortilla: 100, masa: 50, totopos: 50, salsas: 50, frijol: 50 },
        strictInventory = false,
        firebaseConfig,
        authToken
      } = payload;

      if (!cart || cart.length === 0) {
        const errorResponse: WorkerErrorResponse = {
          status: 'error',
          success: false,
          code: 'INVALID_CART',
          error: 'El carrito de compras está vacío.'
        };
        self.postMessage({ id, ...errorResponse });
        return;
      }

      // 1. CÁLCULO DE TOTALES Y CATEGORÍAS
      let total = 0;
      let subtotal = 0;
      let kgTortilla = 0;
      let kgMasa = 0;
      let pzTotopos = 0;
      let pzSalsas = 0;
      let pzFrijol = 0;

      const sanitizedItems: POSItem[] = [];

      for (let i = 0; i < cart.length; i++) {
        const item = cart[i];
        const itemQty = Math.max(0, item.cantidad);
        const itemPrice = Math.max(0, item.precio);
        const itemSubtotal = Math.round(itemQty * itemPrice * 100) / 100;

        subtotal += itemSubtotal;

        if (item.id === 'tortilla_normal') {
          kgTortilla += itemQty;
        } else if (item.id === 'medio_kg') {
          kgTortilla += (itemQty * 0.5);
        } else if (item.id === 'masa_fresca') {
          kgMasa += itemQty;
        } else if (item.id === 'totopos') {
          pzTotopos += itemQty;
        } else if (item.id === 'salsas') {
          pzSalsas += itemQty;
        } else if (item.id === 'frijol') {
          pzFrijol += itemQty;
        }

        sanitizedItems.push({
          id: item.id,
          nombre: item.nombre,
          precio: itemPrice,
          cantidad: itemQty,
          esPorPeso: !!item.esPorPeso,
          subtotal: itemSubtotal
        });
      }

      subtotal = Math.round(subtotal * 100) / 100;
      total = subtotal;

      // 2. VALIDACIÓN FINANCIERA Y PAGO
      let cambio = 0;
      if (metodoPago === 'EFECTIVO') {
        if (numericPagoCon < total) {
          const missing = Math.round((total - numericPagoCon) * 100) / 100;
          const errorResponse: WorkerErrorResponse = {
            status: 'error',
            success: false,
            code: 'INSUFFICIENT_FUNDS',
            error: `El importe recibido ($${numericPagoCon.toFixed(2)}) es menor al total ($${total.toFixed(2)}).`,
            missing
          };
          self.postMessage({ id, ...errorResponse });
          return;
        }
        cambio = Math.round((numericPagoCon - total) * 100) / 100;
      }

      // 3. VALIDACIÓN Y DEDUCCIÓN DE INVENTARIO
      const stockWarnings: string[] = [];
      const updatedStock = { ...currentStock };

      const availableTortilla = currentStock.tortilla ?? 100;
      const availableMasa = currentStock.masa ?? 50;
      const availableTotopos = currentStock.totopos ?? 50;
      const availableSalsas = currentStock.salsas ?? 50;
      const availableFrijol = currentStock.frijol ?? 50;

      if (kgTortilla > availableTortilla) {
        if (strictInventory) {
          const errorResponse: WorkerErrorResponse = {
            status: 'error',
            success: false,
            code: 'INSUFFICIENT_STOCK',
            error: `Inventario insuficiente: Tortilla solicitada (${kgTortilla.toFixed(2)} kg) supera disponible (${availableTortilla.toFixed(2)} kg).`
          };
          self.postMessage({ id, ...errorResponse });
          return;
        } else {
          stockWarnings.push(`Venta excede stock registrado de Tortilla (${availableTortilla.toFixed(2)} kg disponibles)`);
        }
      }

      if (kgMasa > availableMasa) {
        if (strictInventory) {
          const errorResponse: WorkerErrorResponse = {
            status: 'error',
            success: false,
            code: 'INSUFFICIENT_STOCK',
            error: `Inventario insuficiente: Masa solicitada (${kgMasa.toFixed(2)} kg) supera disponible (${availableMasa.toFixed(2)} kg).`
          };
          self.postMessage({ id, ...errorResponse });
          return;
        } else {
          stockWarnings.push(`Venta excede stock de Masa (${availableMasa.toFixed(2)} kg disponibles)`);
        }
      }

      if (pzTotopos > availableTotopos) {
        if (strictInventory) {
          const errorResponse: WorkerErrorResponse = {
            status: 'error',
            success: false,
            code: 'INSUFFICIENT_STOCK',
            error: `Inventario insuficiente: Totopos solicitados (${pzTotopos}) superan disponible (${availableTotopos}).`
          };
          self.postMessage({ id, ...errorResponse });
          return;
        } else {
          stockWarnings.push(`Stock bajo de Totopos (${availableTotopos} pzas)`);
        }
      }

      // Deduct stock
      updatedStock.tortilla = Math.max(0, Number((availableTortilla - kgTortilla).toFixed(3)));
      updatedStock.masa = Math.max(0, Number((availableMasa - kgMasa).toFixed(3)));
      updatedStock.totopos = Math.max(0, availableTotopos - pzTotopos);
      updatedStock.salsas = Math.max(0, availableSalsas - pzSalsas);
      updatedStock.frijol = Math.max(0, availableFrijol - pzFrijol);

      // 4. CONSTRUCCIÓN DE LA TRANSACCIÓN
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const ventaId = 'pos_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);

      const effectiveTenantId = user?.tenantId || 'general';
      const effectiveUserId = user?.uid || user?.userId || 'unknown';

      const nuevaVenta: POSVentaDirecta = {
        id: ventaId,
        fecha: todayStr,
        fechaHora: `${hours}:${minutes}`,
        fechaCompleta: now.toISOString(),
        items: sanitizedItems,
        subtotal,
        total,
        metodoPago,
        pagoCon: metodoPago === 'EFECTIVO' ? (numericPagoCon || total) : total,
        cambio,
        cajero: user?.nombre || 'Cajero',
        cajeroUid: effectiveUserId,
        clienteId: cliente ? cliente.id : undefined,
        clienteNombre: cliente ? cliente.nombre : undefined,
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

      // 5. MOVIMIENTOS DE INVENTARIO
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

      addMov('tortilla', 'Tortilla (Kg y Medios)', nuevaVenta.totalKgTortilla || 0, 'kg');
      addMov('masa', 'Masa de Maíz', nuevaVenta.totalKgMasa || 0, 'kg');
      addMov('totopos', 'Totopos Bolsa', nuevaVenta.totalTotopos || 0, 'paquetes');
      addMov('salsas', 'Salsas Caseras', nuevaVenta.totalSalsas || 0, 'piezas');
      addMov('frijol', 'Frijol Cocido', nuevaVenta.totalFrijol || 0, 'piezas');

      // 6. MOVIMIENTO DE CAJA
      const cajaMovement: MovimientoCaja = {
        id: `caja_${ventaId}`,
        tenantId: effectiveTenantId,
        ventaId,
        fecha: now.toISOString(),
        tipo: 'VENTA_POS',
        metodoPago,
        importe: total,
        usuario: user?.nombre || 'Cajero',
        usuarioUid: effectiveUserId,
        createdAt: now.toISOString()
      };

      // 7. ESCRITURA EN FIRESTORE FUERA DEL HILO PRINCIPAL
      let firestoreResult: {
        synced: boolean;
        syncStatus: 'SINCRONIZADA' | 'PENDIENTE' | 'ERROR';
        error?: string;
        responseTimeMs?: number;
      } = {
        synced: false,
        syncStatus: 'PENDIENTE',
        error: undefined,
        responseTimeMs: 0
      };

      if (firebaseConfig) {
        firestoreResult = await writeTransactionToFirestore(nuevaVenta, firebaseConfig, authToken);
        if (firestoreResult.synced) {
          nuevaVenta.synced = true;
          nuevaVenta.syncStatus = 'SINCRONIZADA';
          nuevaVenta.lastSyncedAt = new Date().toISOString();
        }
      }

      // 8. RESPUESTA AL HILO PRINCIPAL
      const response: WorkerSuccessResponse = {
        status: 'exito',
        success: true,
        venta: nuevaVenta,
        updatedStock,
        inventoryMovements,
        cajaMovement,
        stockWarnings,
        firestoreResult
      };

      self.postMessage({ id, ...response });
    } catch (err: any) {
      const errorResponse: WorkerErrorResponse = {
        status: 'error',
        success: false,
        code: 'PROCESSING_ERROR',
        error: err?.message || 'Error inesperado durante el procesamiento de la venta en el Web Worker.'
      };
      self.postMessage({ id: (message as any)?.id || 'unknown', ...errorResponse });
    }
  } else if (message.type === 'CALCULATE_TOTALS') {
    const { id, payload } = message;
    try {
      const { cart = [], numericPagoCon = 0, metodoPago } = payload;
      let subtotal = 0;
      for (const item of cart) {
        subtotal += (item.precio * item.cantidad);
      }
      subtotal = Math.round(subtotal * 100) / 100;
      const total = subtotal;
      const cambio = (metodoPago === 'EFECTIVO' && numericPagoCon >= total)
        ? Math.round((numericPagoCon - total) * 100) / 100
        : 0;
      const falta = (metodoPago === 'EFECTIVO' && numericPagoCon < total)
        ? Math.round((total - numericPagoCon) * 100) / 100
        : 0;

      self.postMessage({
        id,
        status: 'exito',
        success: true,
        totals: { subtotal, total, cambio, falta }
      });
    } catch (err: any) {
      self.postMessage({
        id,
        status: 'error',
        success: false,
        error: err?.message || 'Error al calcular totales'
      });
    }
  }
};

// Global uncaught error handler for the worker to guarantee notification to host if an unhandled crash occurs
self.addEventListener('error', (event) => {
  try {
    self.postMessage({
      id: 'worker_uncaught_error',
      status: 'error',
      success: false,
      code: 'PROCESSING_ERROR',
      error: event.message || 'Error interno no capturado en Web Worker.'
    });
  } catch {}
});
