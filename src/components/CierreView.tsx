/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Clock, 
  Calendar, 
  TrendingUp, 
  Coins, 
  DollarSign, 
  MapPin, 
  AlertCircle, 
  CheckCircle, 
  CheckCircle2, 
  Printer, 
  Share2, 
  FileText, 
  Check, 
  RotateCcw, 
  Info, 
  Lock, 
  User, 
  Map, 
  Layers, 
  Activity, 
  FileCheck, 
  PenTool, 
  ChevronRight,
  Sparkles,
  ClipboardCheck,
  AlertTriangle,
  Flame,
  ArrowRight,
  Store
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RepartoDia, ConfigGeneral, UserAccount, FilaReparto } from '../types';
import { 
  calcularTotalesFila, 
  calcularTotalesDia, 
  getScopedKey, 
  getCashTransactions, 
  getLocalDateString 
} from '../utils/storage';

interface CierreViewProps {
  repartoActual: RepartoDia | null;
  repartos: RepartoDia[];
  config: ConfigGeneral;
  onActualizarReparto: (updatedReparto: RepartoDia) => void;
  onCerrarReparto: (finalRepartoObj?: RepartoDia, options?: { keepInCierreView?: boolean }) => void;
  isOnline: boolean;
  user: UserAccount | null;
}

interface ProductInventory {
  nombre: string;
  key: string;
  cargado: number;
  vendido: number;
  devuelto: number;
  merma: number;
  unidad: string;
}

export default function CierreView({
  repartoActual,
  repartos,
  config,
  onActualizarReparto,
  onCerrarReparto,
  isOnline,
  user
}: CierreViewProps) {
  // Local screen states
  const [gastos, setGastos] = useState<number>(0);
  const [efectivoEntregado, setEfectivoEntregado] = useState<string>('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [firma, setFirma] = useState('');
  const [isFinalized, setIsFinalized] = useState(false);
  const [lastClosedReparto, setLastClosedReparto] = useState<any | null>(null);

  // Digital Signature Pad simulator state
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const signatureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Products loaded input states
  const [cargadoTortilla, setCargadoTortilla] = useState<number>(0);
  const [cargadoMasa, setCargadoMasa] = useState<number>(0);
  const [cargadoNixtamal, setCargadoNixtamal] = useState<number>(0);
  const [cargadoFrijol, setCargadoFrijol] = useState<number>(0);
  const [cargadoTotopos, setCargadoTotopos] = useState<number>(0);
  const [cargadoSalsas, setCargadoSalsas] = useState<number>(0);

  // Devuelto (Returned) input states
  const [devueltoTortilla, setDevueltoTortilla] = useState<number>(0);
  const [devueltoMasa, setDevueltoMasa] = useState<number>(0);
  const [devueltoNixtamal, setDevueltoNixtamal] = useState<number>(0);
  const [devueltoFrijol, setDevueltoFrijol] = useState<number>(0);
  const [devueltoTotopos, setDevueltoTotopos] = useState<number>(0);
  const [devueltoSalsas, setDevueltoSalsas] = useState<number>(0);

  const [cierreMostradorActive, setCierreMostradorActive] = useState<boolean>(false);
  const [syncTick, setSyncTick] = useState<number>(0);

  useEffect(() => {
    const handleRemoteSync = () => {
      setSyncTick(t => t + 1);
    };
    window.addEventListener('t_control_pos_sync', handleRemoteSync);
    return () => {
      window.removeEventListener('t_control_pos_sync', handleRemoteSync);
    };
  }, []);

  const targetDateStr = useMemo(() => {
    if (repartoActual?.fecha) {
      return repartoActual.fecha.split('T')[0];
    }
    return getLocalDateString();
  }, [repartoActual?.fecha]);

  const posCashBreakdown = useMemo(() => {
    const allTx = getCashTransactions(user?.tenantId);
    let posEfectivo = 0;
    let posTarjeta = 0;
    let posTransferencia = 0;
    let posTotal = 0;
    let countPos = 0;

    allTx.forEach(tx => {
      if (tx.tipo === 'VENTA_POS') {
        const txDate = tx.fecha ? tx.fecha.split('T')[0] : '';
        if (txDate === targetDateStr || tx.fecha?.startsWith(targetDateStr)) {
          const imp = Number(tx.importe) || 0;
          posTotal += imp;
          countPos++;
          if (tx.metodoPago === 'TARJETA') {
            posTarjeta += imp;
          } else if (tx.metodoPago === 'TRANSFERENCIA') {
            posTransferencia += imp;
          } else {
            posEfectivo += imp;
          }
        }
      }
    });

    return {
      posEfectivo: Math.round(posEfectivo * 100) / 100,
      posTarjeta: Math.round(posTarjeta * 100) / 100,
      posTransferencia: Math.round(posTransferencia * 100) / 100,
      posElectronico: Math.round((posTarjeta + posTransferencia) * 100) / 100,
      posTotal: Math.round(posTotal * 100) / 100,
      countPos
    };
  }, [user?.tenantId, targetDateStr, syncTick]);

  // Fallback virtual de sesión de mostrador cuando no existe ruta activa de reparto
  const virtualMostradorReparto = useMemo<RepartoDia | null>(() => {
    if (repartoActual) return null;
    return {
      id: `cierre_pos_${targetDateStr}_${user?.tenantId || 'general'}`,
      tenantId: user?.tenantId || 'general',
      ruta: 'Mostrador / Sucursal',
      repartidor: user?.nombre || 'Cajero de Mostrador',
      fecha: targetDateStr,
      filas: [],
      gastos: 0,
      completado: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }, [repartoActual, targetDateStr, user?.tenantId, user?.nombre]);

  // Si hay reparto actual se usa; si la sucursal opera sólo con POS o se solicita cierre de mostrador:
  const activeReparto = repartoActual || ((posCashBreakdown.posTotal > 0 || cierreMostradorActive) ? virtualMostradorReparto : null);

  // Auto-fill devuelto with route changes and default cargo to match delivered + returned if initial is 0
  useEffect(() => {
    if (activeReparto) {
      const totalCambios = activeReparto.filas.reduce((acc, curr) => acc + (curr.cambios || 0), 0);
      setDevueltoTortilla(totalCambios);

      const totalMermaFrijol = activeReparto.filas.reduce((acc, curr) => acc + (curr.mermaFrijol || 0), 0);
      setDevueltoFrijol(totalMermaFrijol);

      // Sum sold products in route
      const totalKgTortilla = activeReparto.filas.reduce((acc, curr) => acc + (curr.kgManana || 0) + (curr.kgTarde || 0) + ((curr.mediosKilos || 0) * 0.5), 0);
      const totalFrijol = activeReparto.filas.reduce((acc, curr) => acc + (curr.frijol || 0), 0);
      const totalTotopos = activeReparto.filas.reduce((acc, curr) => acc + (curr.totopos || 0), 0);
      const totalSalsas = activeReparto.filas.reduce((acc, curr) => acc + (curr.salsas || 0), 0);

      setCargadoTortilla(prev => prev === 0 ? parseFloat((totalKgTortilla + totalCambios).toFixed(2)) : prev);
      setCargadoFrijol(prev => prev === 0 ? totalFrijol + totalMermaFrijol : prev);
      setCargadoTotopos(prev => prev === 0 ? totalTotopos : prev);
      setCargadoSalsas(prev => prev === 0 ? totalSalsas : prev);
    }
  }, [activeReparto]);

  const summaryMetrics = useMemo(() => {
    if (!activeReparto) return null;

    let totalVentas = 0;
    let totalCobrado = 0;
    let totalCredito = 0;
    let totalKgNormal = 0;
    let totalMedios = 0;
    let totalFrijol = 0;
    let totalTotopos = 0;
    let totalSalsas = 0;
    let tiendasVisitadas = 0;
    let pedidosEntregados = 0;
    let creditosContados = 0;

    activeReparto.filas.forEach(f => {
      const { totalVenta, deudor } = calcularTotalesFila(
        f,
        config.precioFrijolDefault,
        config.precioTotoposDefault,
        config.precioSalsasDefault
      );
      totalVentas += totalVenta;
      totalCobrado += (f.pago || 0);
      totalCredito += deudor;

      const hasActivity = (f.kgManana || 0) > 0 || (f.kgTarde || 0) > 0 || (f.frijol || 0) > 0 || (f.totopos && f.totopos > 0) || (f.salsas && f.salsas > 0) || (f.pago || 0) > 0;
      if (hasActivity) {
        tiendasVisitadas++;
      }

      const deliveredAmount = ((f.kgManana || 0) + (f.kgTarde || 0)) > 0 || (f.frijol || 0) > 0 || (f.totopos && f.totopos > 0) || (f.salsas && f.salsas > 0);
      if (deliveredAmount) {
        pedidosEntregados++;
      }

      if (deudor > 0) {
        creditosContados++;
      }

      totalKgNormal += (f.kgManana || 0) + (f.kgTarde || 0);
      totalMedios += (f.mediosKilos || 0);
      totalFrijol += (f.frijol || 0);
      totalTotopos += (f.totopos || 0);
      totalSalsas += (f.salsas || 0);
    });

    const totalKgTortillaTotal = totalKgNormal + (totalMedios * 0.5);

    // Initial time calculations
    const startTime = new Date(activeReparto.createdAt || new Date());
    const endTime = new Date();
    const diffMs = Math.max(0, endTime.getTime() - startTime.getTime());
    const diffMins = Math.floor(diffMs / 60000);
    const hrs = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    const timeFormatted = `${hrs}h ${mins}m`;

    return {
      startTime,
      endTime,
      timeFormatted,
      tiendasVisitadas,
      pedidosEntregados,
      totalVentas: parseFloat(totalVentas.toFixed(2)),
      totalCobrado: parseFloat(totalCobrado.toFixed(2)),
      totalCredito: parseFloat(totalCredito.toFixed(2)),
      creditosContados,
      totalKgTortilla: parseFloat(totalKgTortillaTotal.toFixed(2)),
      totalFrijol,
      totalTotopos,
      totalSalsas,
    };
  }, [activeReparto, config]);

  // Product inventory details
  const productsInventory: ProductInventory[] = useMemo(() => {
    if (!summaryMetrics) return [];

    return [
      {
        nombre: 'Tortilla',
        key: 'tortilla',
        cargado: cargadoTortilla,
        vendido: summaryMetrics.totalKgTortilla,
        devuelto: devueltoTortilla,
        merma: parseFloat((cargadoTortilla - summaryMetrics.totalKgTortilla - devueltoTortilla).toFixed(2)),
        unidad: 'kg'
      },
      {
        nombre: 'Masa',
        key: 'masa',
        cargado: cargadoMasa,
        vendido: 0,
        devuelto: devueltoMasa,
        merma: parseFloat((cargadoMasa - devueltoMasa).toFixed(2)),
        unidad: 'kg'
      },
      {
        nombre: 'Nixtamal',
        key: 'nixtamal',
        cargado: cargadoNixtamal,
        vendido: 0,
        devuelto: devueltoNixtamal,
        merma: parseFloat((cargadoNixtamal - devueltoNixtamal).toFixed(2)),
        unidad: 'kg'
      },
      {
        nombre: 'Frijol',
        key: 'frijol',
        cargado: cargadoFrijol,
        vendido: summaryMetrics.totalFrijol,
        devuelto: devueltoFrijol,
        merma: cargadoFrijol - summaryMetrics.totalFrijol - devueltoFrijol,
        unidad: 'paquetes'
      },
      {
        nombre: 'Totopos',
        key: 'totopos',
        cargado: cargadoTotopos,
        vendido: summaryMetrics.totalTotopos,
        devuelto: devueltoTotopos,
        merma: cargadoTotopos - summaryMetrics.totalTotopos - devueltoTotopos,
        unidad: 'paquetes'
      },
      {
        nombre: 'Salsas',
        key: 'salsas',
        cargado: cargadoSalsas,
        vendido: summaryMetrics.totalSalsas,
        devuelto: devueltoSalsas,
        merma: cargadoSalsas - summaryMetrics.totalSalsas - devueltoSalsas,
        unidad: 'piezas'
      }
    ];
  }, [
    summaryMetrics,
    cargadoTortilla, devueltoTortilla,
    cargadoMasa, devueltoMasa,
    cargadoNixtamal, devueltoNixtamal,
    cargadoFrijol, devueltoFrijol,
    cargadoTotopos, devueltoTotopos,
    cargadoSalsas, devueltoSalsas
  ]);

  const totalCobradoRuta = summaryMetrics?.totalCobrado ?? 0;
  const efectivoEsperado = Math.round((totalCobradoRuta + (cierreMostradorActive ? posCashBreakdown.posEfectivo : 0) - gastos) * 100) / 100;
  const actualCash = parseFloat(efectivoEntregado) || (efectivoEntregado === '' ? efectivoEsperado : 0);
  const diferenciaCaja = Math.round((actualCash - efectivoEsperado) * 100) / 100;

  const alerts = useMemo(() => {
    if (!activeReparto || !summaryMetrics) return [];
    const list = [];
    if (Math.abs(diferenciaCaja) > 1) {
      list.push({
        id: 'caja-diff',
        type: 'warning',
        message: 'Diferencia de Efectivo Detectada',
        sub: `Existe un faltante/sobrante de $${diferenciaCaja.toFixed(2)} en comparación con lo reportado.`
      });
    }

    const mermaTortilla = cargadoTortilla - (summaryMetrics?.totalKgTortilla ?? 0) - devueltoTortilla;
    if (mermaTortilla > 5) {
      list.push({
        id: 'merma-alta',
        type: 'warning',
        message: 'Merma de Tortilla Elevada',
        sub: `Se reportan ${mermaTortilla.toFixed(1)} kg de merma en el regreso.`
      });
    }

    if (!firma) {
      list.push({
        id: 'no-firma',
        type: 'info',
        message: 'Firma de Conformidad Pendiente',
        sub: 'Es necesario capturar la firma digital del repartidor para formalizar el cierre.'
      });
    }

    return list;
  }, [activeReparto, diferenciaCaja, summaryMetrics, cargadoTortilla, devueltoTortilla, firma]);

  const startDrawing = (e: any) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    if (signatureCanvasRef.current) {
      const ctx = signatureCanvasRef.current.getContext('2d');
      ctx?.beginPath();
    }
  };

  const draw = (e: any) => {
    if (!isDrawing || !signatureCanvasRef.current) return;
    const canvas = signatureCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || (e.touches && e.touches[0].clientX)) - rect.left;
    const y = (e.clientY || (e.touches && e.touches[0].clientY)) - rect.top;

    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const clearSignature = () => {
    if (signatureCanvasRef.current) {
      const ctx = signatureCanvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, signatureCanvasRef.current.width, signatureCanvasRef.current.height);
      setFirma('');
    }
  };

  const saveSignature = () => {
    if (signatureCanvasRef.current) {
      setFirma(signatureCanvasRef.current.toDataURL());
      setShowSignaturePad(false);
    }
  };

  const handleFinalizeRoute = () => {
    if (!activeReparto || !summaryMetrics) return;

    // Build the final close data structure
    const closureData = {
      horaCierre: new Date().toISOString(),
      gastosRuta: gastos,
      cobradoRuta: totalCobradoRuta,
      posEfectivo: posCashBreakdown.posEfectivo,
      posTarjeta: posCashBreakdown.posTarjeta,
      posTransferencia: posCashBreakdown.posTransferencia,
      posElectronico: (posCashBreakdown as any).posElectronico || 0,
      posTotal: posCashBreakdown.posTotal,
      efectivoCaja: actualCash,
      efectivoEsperado,
      diferenciaCaja,
      inventarioCierre: productsInventory,
      firmaDigital: firma || 'Firmado Digitalmente por ' + (user?.nombre || activeReparto.repartidor),
      alertasCierre: alerts,
      tiempoTotalRuta: summaryMetrics.timeFormatted,
      tiendasVisitadas: summaryMetrics.tiendasVisitadas,
      totalVentaPesos: summaryMetrics.totalVentas,
      totalCobradoPesos: summaryMetrics.totalCobrado,
      totalDeudaPesos: summaryMetrics.totalCredito,
    };

    // Update the local storage of audit logs and timeline events
    const auditKey = getScopedKey('t_control_audit_logs', user?.tenantId);
    const timelineKey = getScopedKey('t_control_timeline_events', user?.tenantId);

    const auditLogs = JSON.parse(localStorage.getItem(auditKey) || '[]');
    const timeline = JSON.parse(localStorage.getItem(timelineKey) || '[]');

    const newAuditLog = {
      id: 'audit-' + Date.now(),
      fecha: new Date().toISOString(),
      usuario: user?.nombre || activeReparto.repartidor,
      rol: user?.role || 'repartidor',
      evento: 'CIERRE_JORNADA',
      descripcion: `Cierre oficial de la jornada para '${activeReparto.ruta}' con un total vendido de $${summaryMetrics.totalVentas.toFixed(2)} y cobrado de $${summaryMetrics.totalCobrado.toFixed(2)}. Diferencia de caja: $${diferenciaCaja.toFixed(2)}.`,
      metadata: closureData
    };

    const newTimelineEvent = {
      id: 'time-' + Date.now(),
      fecha: new Date().toISOString(),
      tipo: 'CIERRE',
      titulo: `Jornada Finalizada: ${activeReparto.ruta}`,
      subtitulo: `Repartidor: ${activeReparto.repartidor}`,
      detalles: `Entregado $${actualCash.toFixed(2)} en efectivo. Ventas: $${summaryMetrics.totalVentas.toFixed(2)}. Kgs: ${summaryMetrics.totalKgTortilla} kg.`
    };

    localStorage.setItem(auditKey, JSON.stringify([newAuditLog, ...auditLogs]));
    localStorage.setItem(timelineKey, JSON.stringify([newTimelineEvent, ...timeline]));

    // Construct final updated object
    const finalUpdatedReparto: RepartoDia = {
      ...activeReparto,
      completado: true,
      observaciones: activeReparto.observaciones
        ? `${activeReparto.observaciones}\n[Cierre: Gastos $${gastos}, Firma: ${closureData.firmaDigital}]`
        : `[Cierre: Gastos $${gastos}, Firma: ${closureData.firmaDigital}]`,
      updatedAt: new Date().toISOString(),
      // Attach details dynamically for the closure reports
      ...({
        cierreDetalle: closureData
      } as any)
    };

    // Trigger state saves
    onActualizarReparto(finalUpdatedReparto);

    // Cache the closing info for displaying the report immediately
    setLastClosedReparto(finalUpdatedReparto);
    setIsFinalized(true);
    setShowConfirmModal(false);

    // Call core closure handler passing the explicit finalized object
    if (activeReparto) {
      onCerrarReparto(finalUpdatedReparto, { keepInCierreView: true });
    }
  };

  if (!activeReparto && !isFinalized) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 text-center space-y-4">
        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-900 rounded-full flex items-center justify-center mx-auto text-slate-400">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">No hay Reparto en Curso</h2>
          <p className="text-sm text-slate-500 max-w-xs mx-auto">
            Inicia una nueva jornada de reparto o activa el cierre de mostrador para realizar el corte de caja.
          </p>
        </div>

        <button
          onClick={() => setCierreMostradorActive(true)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-6 rounded-2xl text-xs active:scale-95 transition-all shadow-md cursor-pointer"
        >
          Iniciar Corte de Mostrador (POS)
        </button>
      </div>
    );
  }

  if (isFinalized) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-[2.5rem] border border-emerald-100 dark:border-emerald-900/30 p-8 sm:p-10 shadow-xl text-center space-y-6"
      >
        <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 className="w-12 h-12" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">¡Corte Finalizado!</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium">La jornada ha sido cerrada y guardada en el historial.</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Efectivo Total</span>
            <span className="text-xl font-mono font-black text-slate-900 dark:text-white">${actualCash.toFixed(2)}</span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Diferencia</span>
            <span className={`text-xl font-mono font-black ${diferenciaCaja === 0 ? 'text-emerald-600' : 'text-amber-500'}`}>
              ${diferenciaCaja.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <button
            onClick={() => window.print()}
            className="flex-1 bg-slate-900 hover:bg-slate-800 text-white py-4 px-6 rounded-2xl text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-slate-900/20"
          >
            <Printer className="w-5 h-5" />
            <span>Imprimir Reporte</span>
          </button>
          <button
            onClick={() => window.location.reload()}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-4 px-6 rounded-2xl text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/20"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Nueva Jornada</span>
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      {/* HEADER SECTION: JORNADA STATUS */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-5 shadow-xs transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-2xl text-emerald-600 dark:text-emerald-400">
            <ClipboardCheck className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight leading-none uppercase">
              {activeReparto.ruta === 'Mostrador / Sucursal' ? 'Cierre de Caja Mostrador' : 'Cierre de Jornada'}
            </h2>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{activeReparto.ruta}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              <span className="text-xs font-mono font-bold text-emerald-600">{activeReparto.fecha}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 px-4 py-2 rounded-2xl border border-slate-100 dark:border-slate-800">
          <User className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{activeReparto.repartidor}</span>
        </div>
      </div>

      {/* STEP 1: CASH RECONCILIATION CARD */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-5">
        <div className="flex justify-between items-center border-b border-gray-50 dark:border-slate-850 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-500/10 text-emerald-600 rounded-lg">
              <Coins className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
              1. Liquidación de Efectivo y Caja
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Incluir Mostrador (POS)</label>
            <button
              onClick={() => setCierreMostradorActive(!cierreMostradorActive)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${cierreMostradorActive ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-700'}`}
            >
              <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${cierreMostradorActive ? 'translate-x-4' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>

        {/* POS Real-time status badge if active */}
        {cierreMostradorActive && (
          <div className="bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/40 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 rounded-xl">
                <Store className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h4 className="text-xs font-black text-blue-900 dark:text-blue-200 uppercase">Ventas de Mostrador (Hoy)</h4>
                <p className="text-[10px] text-blue-700/70 dark:text-blue-400 font-medium">Sincronizado desde el ledger de MovimientoCaja</p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl">
                <span className="text-[9px] text-emerald-700 dark:text-emerald-400 font-extrabold uppercase block">EFECTIVO</span>
                <span className="font-mono font-black text-emerald-800 dark:text-emerald-300 text-sm">
                  ${posCashBreakdown.posEfectivo.toFixed(2)}
                </span>
                <span className="text-[8px] text-emerald-600/70 block mt-0.5">{posCashBreakdown.countPos} ventas hoy</span>
              </div>
              <div className="bg-blue-500/10 border border-blue-500/20 p-2.5 rounded-xl">
                <span className="text-[9px] text-blue-700 dark:text-blue-400 font-extrabold uppercase block">TARJETA</span>
                <span className="font-mono font-black text-blue-800 dark:text-blue-300 text-sm">
                  ${posCashBreakdown.posTarjeta.toFixed(2)}
                </span>
                <span className="text-[8px] text-blue-600/70 block mt-0.5">Ingreso banco (no efectivo)</span>
              </div>
              <div className="bg-purple-500/10 border border-purple-500/20 p-2.5 rounded-xl">
                <span className="text-[9px] text-purple-700 dark:text-purple-400 font-extrabold uppercase block">TRANSFERENCIA</span>
                <span className="font-mono font-black text-purple-800 dark:text-purple-300 text-sm">
                  ${posCashBreakdown.posTransferencia.toFixed(2)}
                </span>
                <span className="text-[8px] text-purple-600/70 block mt-0.5">Ingreso banco (no efectivo)</span>
              </div>
            </div>
          </div>
        )}

        {/* Cash out flow: Expenses & Actual Hand-in */}
        <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-gray-100 dark:border-slate-850/80 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          
          {/* Gastos during route */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
              Monto de Gastos Registrados ($)
            </label>
            <input 
              type="number"
              placeholder="0.00"
              value={gastos || ''}
              onChange={(e) => setGastos(Math.max(0, Number(e.target.value)))}
              className="w-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-emerald-500/20"
            />
            <span className="text-[9px] text-slate-400 block">Combustible, peajes, refacciones, etc.</span>
          </div>

          {/* Actual handed in cash */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
              Efectivo Entregado en Caja ($)
            </label>
            <input 
              type="number"
              placeholder={`Efectivo sugerido: $${efectivoEsperado.toFixed(2)}`}
              value={efectivoEntregado}
              onChange={(e) => setEfectivoEntregado(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-emerald-500/20 text-emerald-600 dark:text-emerald-400"
            />
            <span className="text-[9px] text-slate-400 block">Total en efectivo que el chofer entrega físicamente</span>
          </div>

          {/* Computed Expected & Difference */}
          <div className="space-y-1 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-gray-200/50 dark:border-slate-800 text-xs">
            <div className="flex justify-between items-center text-slate-400 font-semibold text-[10px]">
              <span>Efectivo Ruta:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 font-bold">${totalCobradoRuta.toFixed(2)}</span>
            </div>
            {posCashBreakdown.posEfectivo > 0 && (
              <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-semibold text-[10px]">
                <span>+ Efectivo Mostrador POS:</span>
                <span className="font-mono font-bold">+${posCashBreakdown.posEfectivo.toFixed(2)}</span>
              </div>
            )}
            {gastos > 0 && (
              <div className="flex justify-between items-center text-rose-500 font-semibold text-[10px]">
                <span>- Gastos:</span>
                <span className="font-mono font-bold">-${gastos.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 font-bold text-[10px] pt-1 border-t border-dashed border-gray-200 dark:border-slate-800">
              <span>Efectivo Esperado Total:</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">${efectivoEsperado.toFixed(2)}</span>
            </div>
            
            <div className="flex justify-between items-center font-bold text-slate-800 dark:text-slate-200 pt-1 border-t border-dashed border-gray-100 dark:border-slate-800/80">
              <span>Diferencia:</span>
              <span className={`font-mono font-black ${diferenciaCaja === 0 ? 'text-emerald-600' : 'text-amber-500'}`}>
                {diferenciaCaja > 0 ? '+' : ''}${diferenciaCaja.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 2: RETURN INVENTORY AND MERMA CARD */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex justify-between items-center border-b border-gray-50 dark:border-slate-850 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-500/10 text-blue-600 rounded-lg">
              <Layers className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
              2. Inventario de Regreso y Control de Merma
            </h3>
          </div>
          <span className="text-[9px] font-mono text-slate-400 font-bold leading-none uppercase bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
            MÓDULO DE DEVOLUCIÓN
          </span>
        </div>

        <p className="text-xs text-slate-400 font-medium">
          Registra el inventario de regreso (sobrante físico) que volvió a bodega. El sistema calculará la merma correspondiente.
        </p>

        <div className="border border-gray-100 dark:border-slate-800/60 rounded-2xl overflow-x-auto shadow-inner transition-colors no-scrollbar">
          <div className="min-w-[500px]">
            <div className="grid grid-cols-6 bg-slate-50 dark:bg-slate-950 py-3 px-4 font-black text-[10px] uppercase text-slate-400 tracking-wider">
              <div className="col-span-2">Producto</div>
              <div className="text-center">Carga Inicial</div>
              <div className="text-center">Ventas Ruta</div>
              <div className="text-center">Sobrante / Regreso</div>
              <div className="text-right">Merma</div>
            </div>

            <div className="divide-y divide-gray-50 dark:divide-slate-850">
              {/* TORTILLA ROW */}
              <div className="grid grid-cols-6 py-3.5 px-4 items-center transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                <div className="col-span-2 pr-2">
                  <span className="font-extrabold text-slate-800 dark:text-slate-100 block text-xs truncate">Tortilla de Maíz</span>
                  <span className="text-[9px] text-slate-400 font-medium font-mono leading-none">Mañana + Tarde + Medios</span>
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={cargadoTortilla}
                    onChange={e => setCargadoTortilla(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold text-xs"
                  />
                </div>
                <div className="text-center font-mono text-slate-400 font-semibold text-xs">
                  {summaryMetrics?.totalKgTortilla} kg
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={devueltoTortilla}
                    onChange={e => setDevueltoTortilla(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600 text-xs"
                  />
                </div>
                <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white text-xs">
                  {(cargadoTortilla - (summaryMetrics?.totalKgTortilla ?? 0) - devueltoTortilla).toFixed(1)} kg
                </div>
              </div>

              {/* MASA ROW */}
              <div className="grid grid-cols-6 py-3.5 px-4 items-center transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                <div className="col-span-2 pr-2">
                  <span className="font-extrabold text-slate-800 dark:text-slate-100 block text-xs truncate">Masa de Nixtamal</span>
                  <span className="text-[9px] text-slate-400 font-medium font-mono leading-none">Bajo pedido especial</span>
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={cargadoMasa}
                    onChange={e => setCargadoMasa(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold text-xs"
                  />
                </div>
                <div className="text-center font-mono text-slate-400 font-semibold text-xs">
                  0 kg
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={devueltoMasa}
                    onChange={e => setDevueltoMasa(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600 text-xs"
                  />
                </div>
                <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white text-xs">
                  {(cargadoMasa - devueltoMasa).toFixed(1)} kg
                </div>
              </div>

              {/* NIXTAMAL ROW */}
              <div className="grid grid-cols-6 py-3.5 px-4 items-center transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                <div className="col-span-2 pr-2">
                  <span className="font-extrabold text-slate-800 dark:text-slate-100 block text-xs truncate">Nixtamal Seco</span>
                  <span className="text-[9px] text-slate-400 font-medium font-mono leading-none">Para molienda</span>
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={cargadoNixtamal}
                    onChange={e => setCargadoNixtamal(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold text-xs"
                  />
                </div>
                <div className="text-center font-mono text-slate-400 font-semibold text-xs">
                  0 kg
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={devueltoNixtamal}
                    onChange={e => setDevueltoNixtamal(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600 text-xs"
                  />
                </div>
                <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white text-xs">
                  {(cargadoNixtamal - devueltoNixtamal).toFixed(1)} kg
                </div>
              </div>

              {/* FRIJOL ROW */}
              <div className="grid grid-cols-6 py-3.5 px-4 items-center transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                <div className="col-span-2 pr-2">
                  <span className="font-extrabold text-slate-800 dark:text-slate-100 block text-xs truncate">Frijol Cocido</span>
                  <span className="text-[9px] text-slate-400 font-medium font-mono leading-none">Bolsas de 500g</span>
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={cargadoFrijol}
                    onChange={e => setCargadoFrijol(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold text-xs"
                  />
                </div>
                <div className="text-center font-mono text-slate-400 font-semibold text-xs">
                  {summaryMetrics?.totalFrijol} pq
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={devueltoFrijol}
                    onChange={e => setDevueltoFrijol(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600 text-xs"
                  />
                </div>
                <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white text-xs">
                  {cargadoFrijol - (summaryMetrics?.totalFrijol ?? 0) - devueltoFrijol} pq
                </div>
              </div>

              {/* TOTOPOS ROW */}
              <div className="grid grid-cols-6 py-3.5 px-4 items-center transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                <div className="col-span-2 pr-2">
                  <span className="font-extrabold text-slate-800 dark:text-slate-100 block text-xs truncate">Totopos</span>
                  <span className="text-[9px] text-slate-400 font-medium font-mono leading-none">Bolsa grande</span>
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={cargadoTotopos}
                    onChange={e => setCargadoTotopos(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold text-xs"
                  />
                </div>
                <div className="text-center font-mono text-slate-400 font-semibold text-xs">
                  {summaryMetrics?.totalTotopos} pq
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={devueltoTotopos}
                    onChange={e => setDevueltoTotopos(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600 text-xs"
                  />
                </div>
                <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white text-xs">
                  {cargadoTotopos - (summaryMetrics?.totalTotopos ?? 0) - devueltoTotopos} pq
                </div>
              </div>

              {/* SALSAS ROW */}
              <div className="grid grid-cols-6 py-3.5 px-4 items-center transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                <div className="col-span-2 pr-2">
                  <span className="font-extrabold text-slate-800 dark:text-slate-100 block text-xs truncate">Salsas Caseras</span>
                  <span className="text-[9px] text-slate-400 font-medium font-mono leading-none">Botes 250ml</span>
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={cargadoSalsas}
                    onChange={e => setCargadoSalsas(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold text-xs"
                  />
                </div>
                <div className="text-center font-mono text-slate-400 font-semibold text-xs">
                  {summaryMetrics?.totalSalsas} pz
                </div>
                <div className="text-center">
                  <input
                    type="number"
                    value={devueltoSalsas}
                    onChange={e => setDevueltoSalsas(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600 text-xs"
                  />
                </div>
                <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white text-xs">
                  {cargadoSalsas - (summaryMetrics?.totalSalsas ?? 0) - devueltoSalsas} pz
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 3: DYNAMIC ALERTS AND VERDICT BLOCK */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-gray-50 dark:border-slate-850 pb-3">
          <div className="p-1.5 bg-amber-500/10 text-amber-500 rounded-lg">
            <AlertCircle className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
            3. Alertas de Seguridad y Estado de Ruta
          </h3>
        </div>

        {alerts.length > 0 ? (
          <div className="space-y-3">
            {alerts.map((al) => {
              const theme = al.type === 'warning' 
                ? 'bg-rose-500/5 border-rose-500/10 text-rose-600 dark:text-rose-400' 
                : 'bg-blue-500/5 border-blue-500/10 text-blue-600 dark:text-blue-400';
              
              const DotColor = al.type === 'warning' ? 'bg-rose-500' : 'bg-blue-500';

              return (
                <div key={al.id} className={`p-3 rounded-2xl border flex items-start gap-2.5 text-xs font-semibold ${theme}`}>
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${DotColor}`} />
                  <div>
                    <h4 className="font-extrabold text-slate-900 dark:text-white leading-none mb-1">{al.message}</h4>
                    <span className="text-[10px] text-slate-400 font-medium leading-tight block">{al.sub}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-5 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl text-center space-y-1.5">
            <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
            <h4 className="font-black text-slate-900 dark:text-emerald-400 text-sm tracking-tight">
              Ruta finalizada correctamente.
            </h4>
            <p className="text-[10px] text-slate-400 font-medium leading-none">
              Todo cuadra perfectamente: caja exacta, tiendas entregadas e inventario completo.
            </p>
          </div>
        )}
      </div>

      {/* FINAL BUTTON CLOSURE */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-900 dark:bg-slate-900 p-5 rounded-3xl shadow-lg border border-slate-800/80">
        <div className="text-left">
          <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block">Verificación de Identidad</span>
          <p className="text-[11px] text-slate-300 font-medium leading-relaxed max-w-sm mt-0.5">
            Al hacer clic en Finalizar Ruta, se cerrará tu sesión diaria de reparto.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={() => setShowSignaturePad(true)}
            className="bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 border border-slate-700 px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <PenTool className="w-4 h-4 text-emerald-500" />
            <span>{firma ? '✓ Firmado' : 'Firma Digital'}</span>
          </button>

          <button
            onClick={() => setShowConfirmModal(true)}
            className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-8 py-3.5 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-950/25 uppercase tracking-wide"
          >
            <span>Finalizar Ruta</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* MODAL 1: DIGITAL SIGNATURE PAD DRAWER */}
      <AnimatePresence>
        {showSignaturePad && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-100 dark:border-slate-800 shadow-2xl max-w-sm w-full space-y-4"
            >
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">TControlPRO Sign</h4>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">Firma Digital del Repartidor</h3>
                </div>
                <button 
                  onClick={() => setShowSignaturePad(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-950/80 h-40 relative">
                <canvas
                  ref={(canvas) => {
                    if (canvas) {
                      signatureCanvasRef.current = canvas;
                      canvas.width = canvas.parentElement?.clientWidth || 320;
                      canvas.height = 160;
                    }
                  }}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-full cursor-crosshair touch-none"
                />
                <span className="absolute bottom-2 inset-x-0 text-[9px] text-slate-400 font-mono text-center pointer-events-none">
                  Dibuja tu firma sobre el recuadro gris
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={clearSignature}
                  className="flex-1 bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 text-slate-700 dark:text-slate-300 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Limpiar
                </button>
                <button
                  onClick={saveSignature}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: CONFIRM CLOSURE DIALOG */}
      <AnimatePresence>
        {showConfirmModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-100 dark:border-slate-800 shadow-2xl max-w-sm w-full space-y-5 text-center"
            >
              <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
                <AlertTriangle className="w-6 h-6 animate-pulse" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                  ¿Deseas cerrar la jornada?
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                  Una vez confirmada, no podrás registrar más ventas ni modificar los montos del día de hoy.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/60 border border-gray-100 dark:border-slate-850 p-3.5 rounded-2xl text-left text-xs divide-y divide-gray-100 dark:divide-slate-800/80 font-sans">
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-slate-400 font-semibold">Ventas Totales:</span>
                  <span className="font-mono font-extrabold text-slate-800 dark:text-slate-200">${summaryMetrics?.totalVentas.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-slate-400 font-semibold">Total Cobrado:</span>
                  <span className="font-mono font-extrabold text-slate-800 dark:text-slate-200">${totalCobradoRuta.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-slate-400 font-semibold">Efectivo Entregado:</span>
                  <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">${actualCash.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  className="flex-1 bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 text-slate-700 dark:text-slate-300 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleFinalizeRoute}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer uppercase"
                >
                  Sí, Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
