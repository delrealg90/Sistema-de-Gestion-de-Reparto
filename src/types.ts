/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Tienda {
  id: string;
  nombre: string;
  ubicacion: string;
  precioBase: number; // Precio por kg específico de esta tienda (ej. $22.00)
  precioMasa?: number; // Precio por kg de masa específico de esta tienda (ej. $18.00)
  precioFrijol?: number; // Precio base de frijol específico de esta tienda (ej. $18.00)
  productosHabituales?: string[]; // Productos que recibe esta tienda (ej: ['tortilla', 'frijol'] o ['tortilla', 'masa'])
  notas: string;
  activo: boolean;
  userId?: string;
  createdBy?: string;
  tenantId?: string;
  migratedAt?: string;
}

export interface FilaReparto {
  tiendaId: string;
  tiendaNombre: string;
  precioBaseHistorico: number; // Guardar el precio de tortilla que tenía en ese momento
  precioMasaHistorico?: number; // Guardar el precio de masa que tenía en ese momento
  precioFrijolHistorico?: number; // Guardar el precio de frijol que tenía en ese momento
  productosActivos?: string[]; // Productos activos en la vista para esta tienda
  kgManana: number;
  kgTarde: number;
  kgMasa?: number; // Kg de masa entregados/vendidos
  mediosKilos?: number; // Cantidad de paquetes de medio kg vendidos
  cambios: number; // Kg devueltos o merma
  frijol: number;  // Cantidad de paquetes de frijol vendidos
  mermaFrijol?: number; // Cantidad de paquetes de frijol mermados/devueltos
  totopos?: number; // Cantidad de bolsas de totopos vendidas
  salsas?: number;  // Cantidad de salsas vendidas
  otros: number;   // Monto en pesos de totopos, productos extra, etc.
  pago: number;    // Captura de pago manual
  pagoManual: boolean; // Si el pago fue ingresado manualmente o es automático
  lastSyncedAt?: string; // Última sincronización exitosa de esta fila
  notas?: string; // Notas breves o incidencias de entrega (ej. 'tienda cerrada', 'pedir cambio')
}

export interface RepartoDia {
  id: string; // YYYY-MM-DD o UUID
  fecha: string; // YYYY-MM-DD
  repartidor: string;
  ruta: string;
  observaciones: string;
  completado: boolean;
  filas: FilaReparto[];
  totalGeneralKg: number;
  totalVentaPesos: number;
  totalCobradoPesos: number;
  totalDeudaPesos: number;
  createdAt: string;
  updatedAt: string;
  userId?: string;
  createdBy?: string;
  tenantId?: string;
  migratedAt?: string;
}

export interface ConfigGeneral {
  precioKgDefault: number;
  precioMasaDefault?: number; // Precio default de masa por kg (ej. $18.00)
  precioFrijolDefault: number;
  precioOtrosDefault: number;
  precioTotoposDefault?: number; // Precio default de totopos
  precioSalsasDefault?: number;  // Precio default de salsas
  repartidores: string[];
  rutas: string[];
  nombreTortilleria: string;
  pantallaInicialDefault?: 'reparto' | 'dashboard' | 'produccion' | 'pos' | 'historial';
  umbralMinimoHarinaSacos?: number; // Umbral mínimo de alerta para sacos de harina (ej. 10)
  umbralMinimoGasLitros?: number;   // Umbral mínimo de alerta para litros de gas (ej. 150)
  modoAltoContraste?: boolean;      // Modo alto contraste para exteriores/sol directo
  userId?: string;
  updatedBy?: string;
  tenantId?: string;
  migratedAt?: string;
}

export type UserRole = 'administrador' | 'repartidor' | 'produccion' | 'cajero';

export interface Tenant {
  id: string; // tenantId
  nombre: string;
  ownerUid?: string;
  propietarioUid?: string;
  createdAt: string;
  updatedAt?: string;
  estado?: 'prueba' | 'activo' | 'suspendido' | 'active' | 'suspended';
  status?: 'active' | 'suspended' | 'activo' | 'inactivo';
  migratedFromLegacy?: boolean;
}

export interface UserAccount {
  uid?: string;
  userId?: string;
  email: string;
  nombre: string;
  role: UserRole;
  status?: 'activo' | 'inactivo' | 'active' | 'suspended';
  tortilleria: string;
  pin: string;
  photoURL?: string;
  authProvider?: string;
  passwordHash?: string;
  isGuest?: boolean;
  lastLoginAt?: string;
  createdAt?: string;
  tenantId?: string;
  migratedAt?: string;
}

export type IntegrityStatus = 'MATCH' | 'HASH_MISMATCH' | 'MISSING_IN_FIRESTORE' | 'MISSING_IN_LOCAL';

export interface EntityMismatchDetail {
  id: string;
  name: string;
  type: 'tienda' | 'reparto' | 'config' | 'usuario';
  status: IntegrityStatus;
  localHash?: string;
  remoteHash?: string;
  differenceSummary?: string;
}

export interface DeepIntegrityReport {
  status: 'INTEGRO' | 'MISMATCH_DETECTED' | 'OFFLINE' | 'ERROR';
  checkedAt: string;
  durationMs: number;
  summary: {
    totalEntitiesChecked: number;
    matchedCount: number;
    mismatchCount: number;
    missingInFirestoreCount: number;
    missingInLocalCount: number;
  };
  categories: {
    tiendas: {
      localCount: number;
      remoteCount: number;
      matched: number;
      mismatched: number;
      missingInFirestore: number;
      missingInLocal: number;
      details: EntityMismatchDetail[];
    };
    repartos: {
      localCount: number;
      remoteCount: number;
      matched: number;
      mismatched: number;
      missingInFirestore: number;
      missingInLocal: number;
      details: EntityMismatchDetail[];
    };
    config: {
      matched: boolean;
      localHash: string;
      remoteHash: string;
      status: IntegrityStatus;
      details?: EntityMismatchDetail;
    };
  };
  mismatches: EntityMismatchDetail[];
  hasMismatches: boolean;
  message: string;
}


