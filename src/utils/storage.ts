/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Tienda, RepartoDia, ConfigGeneral, FilaReparto } from '../types';

const STORAGE_KEYS = {
  TIENDAS: 'tortilla_reparto_tiendas',
  REPARTOS: 'tortilla_reparto_historial',
  CONFIG: 'tortilla_reparto_config',
  REPARTO_ACTUAL_ID: 'tortilla_reparto_actual_id'
};

const DEFAULT_CONFIG: ConfigGeneral = {
  nombreTortilleria: 'Tortillería La Mexicana',
  precioKgDefault: 22.00,
  precioFrijolDefault: 18.00,
  precioOtrosDefault: 15.00,
  precioTotoposDefault: 30.00,
  precioSalsasDefault: 20.00,
  repartidores: ['Juan Carlos', 'Mateo Gómez', 'Sofía Mendoza'],
  rutas: ['Ruta Norte - Centro', 'Ruta Sur - Colonias', 'Unidad 02 - Abastos']
};

const DEFAULT_TIENDAS: Tienda[] = [];

// Helper to format date as YYYY-MM-DD
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Generate high-quality past reparto history for demo purposes
function generateMockHistory(tiendas: Tienda[], config: ConfigGeneral): RepartoDia[] {
  return [];
}

export function initializeStorage() {
  const PURGE_KEY = 'reparto_database_v2_clean';
  if (!localStorage.getItem(PURGE_KEY)) {
    localStorage.clear();
    localStorage.setItem(PURGE_KEY, 'true');
  }

  if (!localStorage.getItem(STORAGE_KEYS.CONFIG)) {
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(DEFAULT_CONFIG));
  }
  if (!localStorage.getItem(STORAGE_KEYS.TIENDAS)) {
    localStorage.setItem(STORAGE_KEYS.TIENDAS, JSON.stringify(DEFAULT_TIENDAS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.REPARTOS)) {
    localStorage.setItem(STORAGE_KEYS.REPARTOS, JSON.stringify([]));
  }
}

export function getConfig(): ConfigGeneral {
  initializeStorage();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.CONFIG)!) as ConfigGeneral;
}

export function saveConfig(config: ConfigGeneral): void {
  localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
}

export function getTiendas(): Tienda[] {
  initializeStorage();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.TIENDAS)!) as Tienda[];
}

export function saveTiendas(tiendas: Tienda[]): void {
  localStorage.setItem(STORAGE_KEYS.TIENDAS, JSON.stringify(tiendas));
}

export function getRepartos(): RepartoDia[] {
  initializeStorage();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.REPARTOS)!) as RepartoDia[];
}

export function saveRepartos(repartos: RepartoDia[]): void {
  localStorage.setItem(STORAGE_KEYS.REPARTOS, JSON.stringify(repartos));
}

export function getRepartoActualId(): string | null {
  return localStorage.getItem(STORAGE_KEYS.REPARTO_ACTUAL_ID);
}

export function setRepartoActualId(id: string | null): void {
  if (id === null) {
    localStorage.removeItem(STORAGE_KEYS.REPARTO_ACTUAL_ID);
  } else {
    localStorage.setItem(STORAGE_KEYS.REPARTO_ACTUAL_ID, id);
  }
}

// Generate dynamic formula or raw financial calculations for a single store row
export function calcularTotalesFila(
  fila: FilaReparto, 
  precioFrijol: number,
  precioTotopos: number = 30.00,
  precioSalsas: number = 20.00
): { kgNetos: number; totalVenta: number; pagoSugerido: number; deudor: number; estado: 'PAGADO' | 'DEBE' | 'PARCIAL' } {
  const kgNetos = Math.max(0, fila.kgManana + fila.kgTarde + ((fila.mediosKilos || 0) * 0.5) - fila.cambios);
  const totalVenta = parseFloat((
    (kgNetos * fila.precioBaseHistorico) + 
    (fila.frijol * precioFrijol) + 
    ((fila.totopos || 0) * precioTotopos) + 
    ((fila.salsas || 0) * precioSalsas) + 
    (fila.otros || 0)
  ).toFixed(2));
  
  const pago = fila.pago;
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
  precioSalsas: number = 20.00
): RepartoDia {
  let totalGeneralKg = 0;
  let totalVentaPesos = 0;
  let totalCobradoPesos = 0;
  let totalDeudaPesos = 0;

  const filasActualizadas = reparto.filas.map(fila => {
    const { kgNetos, totalVenta, deudor } = calcularTotalesFila(fila, precioFrijol, precioTotopos, precioSalsas);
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
      kgManana: 0,
      kgTarde: 0,
      mediosKilos: 0,
      cambios: 0,
      frijol: 0,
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
