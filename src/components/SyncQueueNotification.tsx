import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Wifi,
  WifiOff,
  CloudUpload,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  X,
  Layers,
  ShoppingCart,
  Truck,
  ShoppingBag,
  Wallet,
  Store,
  Clock,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  syncQueue,
  SyncQueueOperation,
  SyncQueueProgressEvent,
  SyncQueueCompletedEvent
} from '../utils/syncQueue';
import { getSyncQueue } from '../utils/storage';

interface SyncQueueNotificationProps {
  isOnline: boolean;
  tenantId?: string;
  onForceSyncRequested?: () => Promise<void>;
}

export default function SyncQueueNotification({
  isOnline,
  tenantId,
  onForceSyncRequested
}: SyncQueueNotificationProps) {
  // State for the reactive sync queue
  const [queue, setQueue] = useState<SyncQueueOperation[]>(() => syncQueue.getQueue());
  const [isSyncing, setIsSyncing] = useState<boolean>(() => syncQueue.isBusy());
  const [progress, setProgress] = useState<{
    processed: number;
    total: number;
    percent: number;
    currentSummary?: string;
  }>({ processed: 0, total: 0, percent: 0 });

  // Visual notification card controls
  const [showNotificationCard, setShowNotificationCard] = useState<boolean>(false);
  const [showDetailsModal, setShowDetailsModal] = useState<boolean>(false);
  const [lastSyncResult, setLastSyncResult] = useState<{
    processed: number;
    failed: number;
    timestamp: string;
  } | null>(null);

  // Track previous online state to identify exact recovery moment
  const [prevOnline, setPrevOnline] = useState<boolean>(isOnline);

  // Reload local queue state
  const refreshQueueState = useCallback(() => {
    const q = syncQueue.getQueue();
    setQueue(q);
    setIsSyncing(syncQueue.isBusy());
    return q;
  }, []);

  // Sync processing trigger
  const triggerSync = useCallback(async () => {
    if (!navigator.onLine) return;
    setIsSyncing(true);
    try {
      if (onForceSyncRequested) {
        await onForceSyncRequested();
      } else {
        await syncQueue.processQueue();
      }
    } catch (err) {
      console.warn('[SyncNotification] Error running sync queue:', err);
    } finally {
      refreshQueueState();
      setIsSyncing(false);
    }
  }, [onForceSyncRequested, refreshQueueState]);

  // Monitor network transitions & detect connection recovery
  useEffect(() => {
    if (!prevOnline && isOnline) {
      // Transition from offline to online!
      const currentQ = refreshQueueState();
      const legacyQ = getSyncQueue(tenantId).filter(
        op => op.status === 'PENDIENTE' || op.status === 'ERROR'
      );
      const totalPending = currentQ.length + legacyQ.length;

      if (totalPending > 0) {
        // We have pending changes that need synchronization!
        // Show prominent recovery notification
        setShowNotificationCard(true);
        setProgress({
          processed: 0,
          total: totalPending,
          percent: 0,
          currentSummary: currentQ[0]?.summary || 'Preparando sincronización...'
        });

        // Trigger queue flush
        triggerSync();
      }
    }
    setPrevOnline(isOnline);
  }, [isOnline, prevOnline, tenantId, refreshQueueState, triggerSync]);

  // Listen to custom sync queue lifecycle events
  useEffect(() => {
    const handleQueueChanged = () => {
      refreshQueueState();
    };

    const handleNetworkRecovered = (e: CustomEvent) => {
      const pendingCount = e.detail?.pendingCount || 0;
      if (pendingCount > 0) {
        refreshQueueState();
        setShowNotificationCard(true);
      }
    };

    const handleSyncStarted = (e: CustomEvent) => {
      setIsSyncing(true);
      const total = e.detail?.total || queue.length || 1;
      setProgress({
        processed: 0,
        total,
        percent: 0,
        currentSummary: 'Iniciando respaldo en la nube...'
      });
      setShowNotificationCard(true);
    };

    const handleSyncProgress = (e: CustomEvent<SyncQueueProgressEvent>) => {
      const detail = e.detail;
      if (!detail) return;
      setIsSyncing(true);
      setProgress({
        processed: detail.processed,
        total: detail.total,
        percent: detail.percent,
        currentSummary: detail.currentOp?.summary || `Operación ${detail.currentOp?.entity || 'local'}`
      });
    };

    const handleSyncCompletedAll = (e: CustomEvent<SyncQueueCompletedEvent>) => {
      const detail = e.detail;
      setIsSyncing(false);
      refreshQueueState();

      if (detail && detail.processed > 0) {
        setLastSyncResult({
          processed: detail.processed,
          failed: detail.failed,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        setProgress({
          processed: detail.processed,
          total: detail.total,
          percent: 100,
          currentSummary: '¡Todos los datos están respaldados!'
        });

        // Keep success notice visible for 5 seconds before closing
        const timer = setTimeout(() => {
          setShowNotificationCard(false);
        }, 5500);
        return () => clearTimeout(timer);
      }
    };

    window.addEventListener('t_control_sync_queue_changed', handleQueueChanged);
    window.addEventListener('t_control_pos_sync', handleQueueChanged);
    window.addEventListener('t_control_sync_network_recovered', handleNetworkRecovered as EventListener);
    window.addEventListener('t_control_sync_started', handleSyncStarted as EventListener);
    window.addEventListener('t_control_sync_progress', handleSyncProgress as EventListener);
    window.addEventListener('t_control_sync_completed_all', handleSyncCompletedAll as EventListener);

    return () => {
      window.removeEventListener('t_control_sync_queue_changed', handleQueueChanged);
      window.removeEventListener('t_control_pos_sync', handleQueueChanged);
      window.removeEventListener('t_control_sync_network_recovered', handleNetworkRecovered as EventListener);
      window.removeEventListener('t_control_sync_started', handleSyncStarted as EventListener);
      window.removeEventListener('t_control_sync_progress', handleSyncProgress as EventListener);
      window.removeEventListener('t_control_sync_completed_all', handleSyncCompletedAll as EventListener);
    };
  }, [queue.length, refreshQueueState]);

  // Breakdown of pending items
  const breakdown = useMemo(() => {
    return syncQueue.getPendingBreakdown();
  }, [queue]);

  const totalPending = queue.length;

  const getEntityIcon = (entity: string) => {
    switch (entity) {
      case 'pos_venta':
        return <ShoppingCart className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case 'reparto':
        return <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      case 'produccion':
        return <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      case 'compra':
        return <ShoppingBag className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
      case 'nomina':
        return <Wallet className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />;
      case 'tienda':
        return <Store className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />;
      default:
        return <CloudUpload className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  const getEntityLabel = (entity: string) => {
    switch (entity) {
      case 'pos_venta':
        return 'Venta';
      case 'reparto':
        return 'Reparto';
      case 'produccion':
        return 'Producción';
      case 'compra':
        return 'Gasto / Compra';
      case 'nomina':
        return 'Nómina';
      case 'tienda':
        return 'Cliente / Tienda';
      default:
        return 'Registro';
    }
  };

  return (
    <>
      {/* 1. FLOATING NOTIFICATION CARD (Appears when internet recovers or when syncing) */}
      <AnimatePresence>
        {showNotificationCard && (
          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            className="fixed top-16 right-4 sm:right-6 z-50 max-w-sm sm:max-w-md w-[calc(100vw-2rem)] print:hidden"
          >
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-emerald-500/30 dark:border-emerald-500/40 shadow-xl shadow-emerald-950/10 p-4 overflow-hidden relative">
              {/* Background ambient glow */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none -mr-10 -mt-10" />

              {/* Header row */}
              <div className="flex items-start justify-between gap-3 relative z-10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      {isSyncing ? (
                        <RefreshCw className="w-5 h-5 animate-spin" />
                      ) : totalPending > 0 ? (
                        <CloudUpload className="w-5 h-5" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      )}
                    </div>
                    {/* Pulsing indicator for active internet recovery */}
                    <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                        {isSyncing
                          ? 'Sincronizando con la nube...'
                          : totalPending > 0
                          ? '¡Conexión a Internet Restaurada!'
                          : '¡Sincronización Completada!'}
                      </h4>
                      {totalPending > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                          {totalPending} {totalPending === 1 ? 'pendiente' : 'pendientes'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug truncate">
                      {isSyncing
                        ? progress.currentSummary || 'Respaldando transacciones locales...'
                        : totalPending > 0
                        ? 'Se detectaron datos creados sin conexión. Respaldando...'
                        : lastSyncResult
                        ? `Se respaldaron ${lastSyncResult.processed} operaciones locales.`
                        : 'Todos tus registros están al día en la nube.'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowNotificationCard(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  title="Cerrar notificación"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Progress bar */}
              {(isSyncing || progress.percent > 0) && (
                <div className="mt-3 relative z-10">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    <span>Progreso de respaldo</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {progress.percent}% ({progress.processed}/{progress.total || totalPending || 1})
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-emerald-500 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.max(5, progress.percent))}%` }}
                      transition={{ ease: 'easeOut', duration: 0.3 }}
                    />
                  </div>
                </div>
              )}

              {/* Categorized badges for quick glance */}
              {totalPending > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-1.5 flex-wrap text-[10px] relative z-10">
                  {breakdown.ventas > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium">
                      <ShoppingCart className="w-3 h-3" /> {breakdown.ventas} {breakdown.ventas === 1 ? 'Venta' : 'Ventas'}
                    </span>
                  )}
                  {breakdown.repartos > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-medium">
                      <Truck className="w-3 h-3" /> {breakdown.repartos} {breakdown.repartos === 1 ? 'Reparto' : 'Repartos'}
                    </span>
                  )}
                  {breakdown.produccion > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-medium">
                      <Layers className="w-3 h-3" /> {breakdown.produccion} {breakdown.produccion === 1 ? 'Producción' : 'Producciones'}
                    </span>
                  )}
                  {breakdown.compras > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-medium">
                      <ShoppingBag className="w-3 h-3" /> {breakdown.compras} {breakdown.compras === 1 ? 'Gasto' : 'Gastos'}
                    </span>
                  )}
                  {breakdown.nominas > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 font-medium">
                      <Wallet className="w-3 h-3" /> {breakdown.nominas} {breakdown.nominas === 1 ? 'Nómina' : 'Nóminas'}
                    </span>
                  )}
                </div>
              )}

              {/* Action buttons */}
              <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 relative z-10">
                <button
                  onClick={() => setShowDetailsModal(true)}
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <span>Ver detalle ({totalPending})</span>
                  <ArrowRight className="w-3 h-3" />
                </button>

                {totalPending > 0 && (
                  <button
                    onClick={triggerSync}
                    disabled={isSyncing || !isOnline}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar ahora'}</span>
                  </button>
                )}
                {totalPending === 0 && (
                  <button
                    onClick={() => setShowNotificationCard(false)}
                    className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Entendido
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. DETAIL MODAL (Opens when clicking "Ver detalle" or Header status badge) */}
      <AnimatePresence>
        {showDetailsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden"
            >
              {/* Modal header */}
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <CloudUpload className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Cola de Sincronización (SyncQueue)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {isOnline ? '🟢 En línea' : '🔴 Sin conexión (Modo local seguro)'} · {totalPending} {totalPending === 1 ? 'operación pendiente' : 'operaciones pendientes'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal body */}
              <div className="p-4 overflow-y-auto space-y-3 flex-1">
                {/* Status card */}
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 border border-slate-200/60 dark:border-slate-700/60 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      Garantía de Persistencia Local-First
                    </span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      ID: {tenantId || 'tenant_default'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    TControl almacena todas las ventas, repartos, gastos y nóminas de forma segura en tu dispositivo. Al detectar conexión a internet, se envían automáticamente a Firestore respetando el orden cronológico.
                  </p>
                </div>

                {/* Queue list */}
                {queue.length === 0 ? (
                  <div className="py-10 text-center text-slate-400 dark:text-slate-500 space-y-2">
                    <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      ¡La cola está vacía!
                    </p>
                    <p className="text-[11px] max-w-xs mx-auto">
                      Todos los registros locales están 100% sincronizados con la base de datos central.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                      Operaciones en espera ({queue.length})
                    </span>
                    {queue.map((op, index) => (
                      <div
                        key={op.id || index}
                        className="bg-white dark:bg-slate-800/80 rounded-xl p-3 border border-slate-200/80 dark:border-slate-700/70 flex items-start justify-between gap-3 text-xs shadow-2xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                            {getEntityIcon(op.entity)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800 dark:text-slate-100 text-xs truncate">
                                {op.summary || `${getEntityLabel(op.entity)} (${op.entityId})`}
                              </span>
                              <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                {op.operation}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(op.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                              </span>
                              <span>•</span>
                              <span>Colección: {op.collectionName || op.entity}</span>
                              {op.attempts && op.attempts > 0 ? (
                                <>
                                  <span>•</span>
                                  <span className="text-amber-500 font-semibold">{op.attempts} intentos</span>
                                </>
                              ) : null}
                            </div>
                            {op.lastError && (
                              <p className="text-[10px] text-rose-500 mt-1 font-mono line-clamp-1">
                                Error: {op.lastError}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                          op.status === 'ERROR'
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border border-rose-200 dark:border-rose-900'
                            : isSyncing && index === 0
                            ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 animate-pulse'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200/60 dark:border-amber-900/40'
                        }`}>
                          {op.status === 'ERROR' ? 'Reintentando' : isSyncing && index === 0 ? 'Enviando...' : 'Pendiente'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Modal footer */}
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between gap-3">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  Cerrar
                </button>

                <button
                  onClick={triggerSync}
                  disabled={isSyncing || !isOnline || totalPending === 0}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Sincronizando lote...' : 'Forzar Sincronización Ahora'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
