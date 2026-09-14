/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../lib/firebase';
import { markPOSSaleAsSyncedLocally } from './storage';

export type SyncOperationEntity =
  | 'pos_venta'
  | 'movimiento_inventario'
  | 'movimiento_caja'
  | 'reparto'
  | 'produccion'
  | 'compra'
  | 'nomina'
  | 'tienda'
  | 'config'
  | string;

export interface SyncQueueOperation {
  id: string;
  entity: SyncOperationEntity;
  entityId: string;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  payload: any;
  tenantId: string;
  userId?: string;
  createdAt: string;
  attempts?: number;
  lastError?: string;
  collectionName?: string; // Optional custom firestore collection
  summary?: string; // Human-readable description (e.g. "Venta mostrador $150.00")
  status?: 'PENDIENTE' | 'SINCRONIZANDO' | 'SINCRONIZADA' | 'ERROR';
}

export interface SyncQueueProgressEvent {
  processed: number;
  total: number;
  percent: number;
  currentOp?: SyncQueueOperation;
  remaining: number;
}

export interface SyncQueueCompletedEvent {
  processed: number;
  failed: number;
  total: number;
  remaining: number;
  timestamp: string;
}

export class SyncQueue {
  private storageKey: string;
  private isProcessing: boolean = false;

  constructor(storageKey: string = 't_control_sync_queue_v2') {
    this.storageKey = storageKey;
  }

  /**
   * Check if sync processor is actively running
   */
  public isBusy(): boolean {
    return this.isProcessing;
  }

  /**
   * Get the current queue of operations from localStorage
   */
  public getQueue(): SyncQueueOperation[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.warn('[SyncQueue] Error al leer la cola de localStorage:', e);
      return [];
    }
  }

  /**
   * Persist the queue list back to localStorage
   */
  private saveQueue(queue: SyncQueueOperation[]): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(queue));
      window.dispatchEvent(
        new CustomEvent('t_control_sync_queue_changed', {
          detail: { queueLength: queue.length, items: queue }
        })
      );
      window.dispatchEvent(new CustomEvent('t_control_pos_sync'));
    } catch (e) {
      console.error('[SyncQueue] Error al guardar la cola en localStorage:', e);
    }
  }

  /**
   * Enqueue a new operation.
   * If an operation with the same entity and entityId already exists in the queue,
   * updates its payload and preserves chronological placement.
   */
  public enqueue(op: Omit<SyncQueueOperation, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): SyncQueueOperation {
    const queue = this.getQueue();
    const existingIndex = queue.findIndex(item => item.entity === op.entity && item.entityId === op.entityId);

    const fullOp: SyncQueueOperation = {
      id: op.id || `sync_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      createdAt: op.createdAt || new Date().toISOString(),
      attempts: op.attempts || 0,
      status: 'PENDIENTE',
      ...op
    };

    if (existingIndex !== -1) {
      queue[existingIndex] = {
        ...queue[existingIndex],
        payload: op.payload,
        operation: op.operation,
        userId: op.userId || queue[existingIndex].userId,
        summary: op.summary || queue[existingIndex].summary,
        lastError: undefined,
        status: 'PENDIENTE',
        attempts: 0
      };
      this.saveQueue(queue);
      return queue[existingIndex];
    } else {
      queue.push(fullOp);
      this.saveQueue(queue);
      return fullOp;
    }
  }

  /**
   * Remove and return the first operation in the queue (FIFO)
   */
  public dequeue(): SyncQueueOperation | undefined {
    const queue = this.getQueue();
    if (queue.length === 0) return undefined;
    const [first, ...rest] = queue;
    this.saveQueue(rest);
    return first;
  }

  /**
   * Get count of pending operations in the queue
   */
  public count(): number {
    return this.getQueue().length;
  }

  /**
   * Get summary breakdown by entity type
   */
  public getPendingBreakdown(): {
    ventas: number;
    repartos: number;
    produccion: number;
    compras: number;
    nominas: number;
    tiendas: number;
    otros: number;
    total: number;
  } {
    const queue = this.getQueue();
    const breakdown = {
      ventas: 0,
      repartos: 0,
      produccion: 0,
      compras: 0,
      nominas: 0,
      tiendas: 0,
      otros: 0,
      total: queue.length
    };

    for (const item of queue) {
      if (item.entity === 'pos_venta') breakdown.ventas++;
      else if (item.entity === 'reparto') breakdown.repartos++;
      else if (item.entity === 'produccion') breakdown.produccion++;
      else if (item.entity === 'compra') breakdown.compras++;
      else if (item.entity === 'nomina') breakdown.nominas++;
      else if (item.entity === 'tienda') breakdown.tiendas++;
      else breakdown.otros++;
    }

    return breakdown;
  }

  /**
   * Dispatches explicit event notifying that network has recovered and queue has pending items
   */
  public notifyNetworkRecovery(): void {
    if (typeof window === 'undefined') return;
    const queue = this.getQueue();
    if (queue.length === 0) return;

    window.dispatchEvent(
      new CustomEvent('t_control_sync_network_recovered', {
        detail: {
          pendingCount: queue.length,
          breakdown: this.getPendingBreakdown(),
          items: queue,
          timestamp: new Date().toISOString()
        }
      })
    );
  }

  /**
   * Determines the target Firestore collection based on operation entity
   */
  private getCollectionForEntity(entity: SyncOperationEntity): string {
    switch (entity) {
      case 'pos_venta':
        return 'ventas';
      case 'reparto':
        return 'repartos';
      case 'produccion':
        return 'produccion_log';
      case 'compra':
        return 'compras';
      case 'nomina':
        return 'nominas';
      case 'tienda':
        return 'tiendas';
      case 'movimiento_inventario':
        return 'movimientos_inventario';
      case 'movimiento_caja':
        return 'movimientos_caja';
      case 'config':
        return 'configuracion';
      default:
        return entity;
    }
  }

  /**
   * Upload an individual operation to Firestore.
   * Throws an error if Firestore write fails.
   */
  private async uploadOperationToFirestore(op: SyncQueueOperation): Promise<void> {
    const colName = op.collectionName || this.getCollectionForEntity(op.entity);
    const docRef = doc(db, colName, op.entityId);

    if (op.operation === 'DELETE') {
      await deleteDoc(docRef);
      return;
    }

    const activeUserId = op.userId || 'unknown';
    const payload = {
      ...(op.payload || {}),
      id: op.entityId,
      tenantId: op.tenantId || 'tenant_default',
      userId: activeUserId,
      updatedBy: activeUserId,
      synced: true,
      lastSyncedAt: new Date().toISOString()
    };

    const sanitized = sanitizeForFirestore(payload);
    await setDoc(docRef, sanitized, { merge: true });

    // If it's a pos_venta, mark local sale as synced
    if (op.entity === 'pos_venta') {
      markPOSSaleAsSyncedLocally(op.entityId, op.tenantId);
    }
  }

  /**
   * Process all pending operations in the queue sequentially.
   * Emits start, progress, and completion events for reactive UI notifications.
   * Only deletes an operation from the queue after confirmed successful write to Firestore.
   */
  public async processQueue(): Promise<{ processed: number; failed: number }> {
    if (this.isProcessing) {
      return { processed: 0, failed: 0 };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { processed: 0, failed: 0 };
    }

    this.isProcessing = true;
    let processed = 0;
    let failed = 0;

    try {
      // Re-read queue fresh from storage
      let queue = this.getQueue();
      const initialTotal = queue.length;

      if (initialTotal === 0) {
        return { processed: 0, failed: 0 };
      }

      // Notify UI that sync process has started
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('t_control_sync_started', {
            detail: { total: initialTotal, items: queue }
          })
        );
      }

      while (queue.length > 0) {
        // Stop if network dropped mid-process
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          break;
        }

        const currentOp = queue[0];

        // Notify progress before writing
        if (typeof window !== 'undefined') {
          const percent = Math.round((processed / initialTotal) * 100);
          window.dispatchEvent(
            new CustomEvent('t_control_sync_progress', {
              detail: {
                processed,
                total: initialTotal,
                percent,
                currentOp,
                remaining: queue.length
              } as SyncQueueProgressEvent
            })
          );
        }

        try {
          // Attempt write to Firestore
          await this.uploadOperationToFirestore(currentOp);

          // Success confirmed! Remove strictly this item from the front of queue
          queue.shift();
          this.saveQueue(queue);
          processed++;

          // Dispatch event for reactive UI updates
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('t_control_sync_completed', {
                detail: {
                  entity: currentOp.entity,
                  id: currentOp.entityId,
                  operationId: currentOp.id
                }
              })
            );
          }
        } catch (error: any) {
          failed++;
          const errorMsg = error instanceof Error ? error.message : String(error);
          console.warn(`[SyncQueue] Falló sincronización de ${currentOp.entity}/${currentOp.entityId}:`, errorMsg);

          // Update attempt count & last error on this item
          currentOp.attempts = (currentOp.attempts || 0) + 1;
          currentOp.lastError = errorMsg;
          currentOp.status = 'ERROR';
          this.saveQueue(queue);

          // If it's a network error, stop processing rest of queue to avoid request floods
          if (
            errorMsg.includes('network') ||
            errorMsg.includes('offline') ||
            errorMsg.includes('unavailable') ||
            errorMsg.includes('failed to fetch')
          ) {
            break;
          }

          // If the item failed with another error, pause or abort batch to maintain chronological order
          break;
        }
      }

      // Notify UI that batch process has ended
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('t_control_sync_completed_all', {
            detail: {
              processed,
              failed,
              total: initialTotal,
              remaining: queue.length,
              timestamp: new Date().toISOString()
            } as SyncQueueCompletedEvent
          })
        );
      }

      return { processed, failed };
    } finally {
      this.isProcessing = false;
    }
  }
}

// Global default singleton instance
export const syncQueue = new SyncQueue();
