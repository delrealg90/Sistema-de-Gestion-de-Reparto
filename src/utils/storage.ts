/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Tienda, RepartoDia, ConfigGeneral, FilaReparto } from '../types';

const STORAGE_KEYS = {
  TIENDAS: 'tortilla_reparto_tiendas',
  REPARTOS: 'tortilla_reparto_historial',
  CONFIG: 'tortilla_reparto_config',
  REPARTO_ACTUAL_ID: 'tortilla_reparto_actual_id',
  POS_SALES: 't_control_pos_sales',
  PRODUCCION_LOG: 't_control_produccion_log',
  COMPRAS: 't_control_compras',
  AUDIT_LOGS: 't_control_audit_logs',
  TIMELINE: 't_control_timeline_events'
};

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
  initializeStorage(tenantId);
  const key = getScopedKey(STORAGE_KEYS.CONFIG, tenantId);
  return JSON.parse(localStorage.getItem(key)!) as ConfigGeneral;
}

export function saveConfig(config: ConfigGeneral, tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.CONFIG, tenantId);
  localStorage.setItem(key, JSON.stringify(config));
}

export function getTiendas(tenantId?: string): Tienda[] {
  initializeStorage(tenantId);
  const key = getScopedKey(STORAGE_KEYS.TIENDAS, tenantId);
  return JSON.parse(localStorage.getItem(key)!) as Tienda[];
}

export function saveTiendas(tiendas: Tienda[], tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.TIENDAS, tenantId);
  localStorage.setItem(key, JSON.stringify(tiendas));
}

export function getRepartos(tenantId?: string): RepartoDia[] {
  initializeStorage(tenantId);
  const key = getScopedKey(STORAGE_KEYS.REPARTOS, tenantId);
  return JSON.parse(localStorage.getItem(key)!) as RepartoDia[];
}

export function saveRepartos(repartos: RepartoDia[], tenantId?: string): void {
  const key = getScopedKey(STORAGE_KEYS.REPARTOS, tenantId);
  localStorage.setItem(key, JSON.stringify(repartos));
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
