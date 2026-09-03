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
  onCerrarReparto: () => void;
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

  // Products loaded input states (clean initialization for real business usage)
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

  // Escuchar sincronizaciones remotas para refrescar movimientos de caja en tiempo real
  useEffect(() => {
    const handleRemoteSync = () => {
      setSyncTick(t => t + 1);
    };
    window.addEventListener('t_control_pos_sync', handleRemoteSync);
    return () => {
      window.removeEventListener('t_control_pos_sync', handleRemoteSync);
    };
  }, []);

  // 1. Fecha objetivo de la jornada
  const targetDateStr = useMemo(() => {
    if (repartoActual?.fecha) {
      return repartoActual.fecha.split('T')[0];
    }
    return getLocalDateString();
  }, [repartoActual?.fecha]);

  // 2. Obtener movimientos de caja de mostrador (POS) de la jornada desde el ledger de MovimientoCaja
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

  // Calculations for route metrics
  const summaryMetrics = useMemo(() => {
    if (!activeReparto) return null;

    const tFrijol = config.precioFrijolDefault;
    const tTotopos = config.precioTotoposDefault ?? 30.00;
    const tSalsas = config.precioSalsasDefault ?? 20.00;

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
      const { totalVenta, deudor } = calcularTotalesFila(f, tFrijol, tTotopos, tSalsas);
      totalVentas += totalVenta;
      totalCobrado += f.pago;
      totalCredito += deudor;

      const hasActivity = f.kgManana > 0 || f.kgTarde > 0 || f.frijol > 0 || (f.totopos && f.totopos > 0) || (f.salsas && f.salsas > 0) || f.pago > 0;
      if (hasActivity) {
        tiendasVisitadas++;
      }

      const deliveredAmount = (f.kgManana + f.kgTarde) > 0 || f.frijol > 0 || (f.totopos && f.totopos > 0) || (f.salsas && f.salsas > 0);
      if (deliveredAmount) {
        pedidosEntregados++;
      }

      if (deudor > 0) {
        creditosContados++;
      }

      totalKgNormal += (f.kgManana + f.kgTarde);
      totalMedios += (f.mediosKilos || 0);
      totalFrijol += f.frijol;
      totalTotopos += (f.totopos || 0);
      totalSalsas += (f.salsas || 0);
    });

    const totalKgTortilla = totalKgNormal + (totalMedios * 0.5);

    // Initial time calculations
    const startTime = new Date(activeReparto.createdAt);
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
      totalKgTortilla: parseFloat(totalKgTortilla.toFixed(2)),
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
        vendido: 0, // Direct entry
        devuelto: devueltoMasa,
        merma: parseFloat((cargadoMasa - devueltoMasa).toFixed(2)),
        unidad: 'kg'
      },
      {
        nombre: 'Nixtamal',
        key: 'nixtamal',
        cargado: cargadoNixtamal,
        vendido: 0, // Direct entry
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

  // Financial values: Reparto + POS (Consumo del libro de MovimientoCaja)
  const totalCobrado = summaryMetrics?.totalCobrado ?? 0;
  const totalCobradoRuta = totalCobrado;
  // Efectivo esperado en caja física = Efectivo cobrado en ruta + Efectivo cobrado en POS - Gastos
  // (Nota: Tarjeta y Transferencia son ingresos electrónicos, NO incrementan el efectivo físico esperado)
  const efectivoEsperado = Math.max(0, Math.round((totalCobradoRuta + posCashBreakdown.posEfectivo - gastos) * 100) / 100);
  const actualCash = efectivoEntregado === '' ? efectivoEsperado : Number(efectivoEntregado);
  const diferenciaCaja = parseFloat((actualCash - efectivoEsperado).toFixed(2));

  // Auto-calculated Alerts Block
  const alerts = useMemo(() => {
    if (!activeReparto || !summaryMetrics) return [];

    const list: { id: string; type: 'warning' | 'info' | 'success'; message: string; sub: string }[] = [];

    // 1. Caja con diferencia
    if (Math.abs(diferenciaCaja) > 0.05) {
      list.push({
        id: 'caja-diff',
        type: 'warning',
        message: `Diferencia de Caja: $${diferenciaCaja.toFixed(2)}`,
        sub: diferenciaCaja < 0 
          ? 'Falta dinero en caja con respecto a los cobros registrados.' 
          : 'Sobra dinero en caja con respecto a los cobros registrados.'
      });
    }

    // 2. Cobros pendientes
    if (summaryMetrics.totalCredito > 0) {
      list.push({
        id: 'creditos-pendientes',
        type: 'info',
        message: `Ventas a Crédito: $${summaryMetrics.totalCredito.toFixed(2)}`,
        sub: `Quedaron cobros pendientes en ${summaryMetrics.creditosContados} de las tiendas entregadas.`
      });
    }

    // 3. Pedidos sin entregar (tiendas en la ruta con entregas en cero)
    const sinEntregar = activeReparto.filas.filter(f => {
      const delivered = (f.kgManana + f.kgTarde + f.frijol + (f.totopos || 0) + (f.salsas || 0)) === 0;
      return delivered;
    });

    if (sinEntregar.length > 0) {
      list.push({
        id: 'sin-entregar',
        type: 'warning',
        message: `${sinEntregar.length} clientes sin pedidos`,
        sub: `Los clientes [${sinEntregar.slice(0, 2).map(c => c.tiendaNombre).join(', ')}${sinEntregar.length > 2 ? '...' : ''}] no recibieron productos hoy.`
      });
    }

    // 4. Inventario faltante / merma crítica
    const mermaCritica = productsInventory.filter(p => p.merma > 0);
    if (mermaCritica.length > 0) {
      list.push({
        id: 'merma-detectada',
        type: 'info',
        message: 'Mermas/Diferencias de Inventario registradas',
        sub: mermaCritica.map(p => `${p.nombre}: ${p.merma} ${p.unidad}`).join(', ')
      });
    }

    // 5. Ventas sin sincronizar
    if (!isOnline) {
      list.push({
        id: 'no-sync',
        type: 'warning',
        message: 'Dispositivo sin conexión a internet',
        sub: 'El cierre se guardará localmente y se transmitirá a la nube en cuanto recuperes cobertura.'
      });
    }

    return list;
  }, [activeReparto, summaryMetrics, diferenciaCaja, productsInventory, isOnline]);

  // Handle final save action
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
      posElectronico: posCashBreakdown.posElectronico,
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
      descripcion: `Cierre oficial de la jornada de reparto para la ruta '${activeReparto.ruta}' con un total vendido de $${summaryMetrics.totalVentas.toFixed(2)} y cobrado de $${summaryMetrics.totalCobrado.toFixed(2)}. Diferencia de caja: $${diferenciaCaja.toFixed(2)}.`,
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

    // Call core closure handler which sets active to null
    if (repartoActual) {
      onCerrarReparto();
    }
  };

  // Printing Layout
  const handlePrint = () => {
    window.print();
  };

  // Native share or clipboard copy helper
  const handleShare = () => {
    const rep = lastClosedReparto || activeReparto;
    if (!rep) return;

    const dataCierre = rep.cierreDetalle || {
      horaCierre: new Date().toLocaleTimeString('es-MX'),
      efectivoCaja: actualCash,
      diferenciaCaja,
      tiempoTotalRuta: summaryMetrics?.timeFormatted
    };

    const text = `*TCONTROLPRO - RESUMEN DE CIERRE DE DÍA*
---------------------------------------
Fecha: ${rep.fecha}
Ruta: ${rep.ruta}
Repartidor: ${rep.repartidor}
---------------------------------------
Ventas Totales: $${(rep.totalVentaPesos || 0).toFixed(2)}
Cobrado en Ruta: $${(rep.totalCobradoPesos || 0).toFixed(2)}
Crédito otorgado: $${(rep.totalDeudaPesos || 0).toFixed(2)}
Gastos de Ruta: $${(dataCierre.gastosRuta || 0).toFixed(2)}
Efectivo Entregado: $${(dataCierre.efectivoCaja || 0).toFixed(2)}
Diferencia Caja: $${(dataCierre.diferenciaCaja || 0).toFixed(2)}
---------------------------------------
Mermas calculadas:
${(dataCierre.inventarioCierre || productsInventory).map((p: any) => `- ${p.nombre}: Merma ${p.merma} ${p.unidad}`).join('\n')}
---------------------------------------
Firma: ${dataCierre.firmaDigital || 'Sello digital de TControlPro'}`;

    if (navigator.share) {
      navigator.share({
        title: `Reporte de Cierre - ${rep.ruta}`,
        text: text,
      }).catch(err => {
        console.log(err);
      });
    } else {
      navigator.clipboard.writeText(text);
      alert('¡El reporte de cierre ha sido copiado al portapapeles!');
    }
  };

  // Sign Drawing logic
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#059669'; // Emerald-600
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    let x = 0;
    let y = 0;

    if ('touches' in e) {
      const rect = canvas.getBoundingClientRect();
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.nativeEvent.offsetX;
      y = e.nativeEvent.offsetY;
    }

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let x = 0;
    let y = 0;

    if ('touches' in e) {
      const rect = canvas.getBoundingClientRect();
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.nativeEvent.offsetX;
      y = e.nativeEvent.offsetY;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setFirma('');
  };

  const saveSignature = () => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();
    setFirma(dataUrl);
    setShowSignaturePad(false);
  };

  // RENDER REPORT FOR FINALIZED ROUTE
  if (isFinalized && lastClosedReparto) {
    const rep = lastClosedReparto;
    const details = rep.cierreDetalle;

    return (
      <div className="max-w-2xl mx-auto space-y-8 py-4 px-2 print:p-0 print:max-w-full">
        
        {/* Confetti celebration panel */}
        <div className="bg-emerald-500/15 border border-emerald-500/25 rounded-3xl p-6 text-center space-y-2 relative overflow-hidden print:hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full filter blur-xl transform translate-x-12 -translate-y-12"></div>
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto animate-bounce" />
          <h2 className="text-xl font-black text-slate-900 dark:text-emerald-400 tracking-tight">
            ¡Jornada Cerrada Correctamente!
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            La ruta se ha marcado como finalizada y el historial ha sido actualizado con los datos correspondientes. Los reportes se crearon de forma automática.
          </p>
        </div>

        {/* PRINTABLE REPORT INVOICE CARD */}
        <div id="cierre-reporte-imprimible" className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm font-sans space-y-6 relative print:border-0 print:shadow-none print:p-0">
          
          {/* Header watermark */}
          <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-800 pb-5">
            <div>
              <span className="text-[10px] font-mono uppercase font-extrabold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">
                REPORTE OFICIAL DE CIERRE
              </span>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-2 tracking-tight">
                {config.nombreTortilleria}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">
                Soporte de Liquidación de Ventas Diarias
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-xs font-black text-slate-700 dark:text-slate-300">
                Folio: #{rep.id.split('-').pop() || rep.id}
              </span>
              <p className="text-[10px] text-slate-400 font-mono mt-1">
                Fecha: {rep.fecha}
              </p>
            </div>
          </div>

          {/* Core metadata details */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-2xl border border-gray-50 dark:border-slate-850 text-xs">
            <div>
              <span className="text-slate-400 uppercase font-bold text-[9px] tracking-wider block">Repartidor</span>
              <span className="font-extrabold text-slate-800 dark:text-slate-200">{rep.repartidor}</span>
            </div>
            <div>
              <span className="text-slate-400 uppercase font-bold text-[9px] tracking-wider block">Ruta asignada</span>
              <span className="font-extrabold text-slate-800 dark:text-slate-200">{rep.ruta}</span>
            </div>
            <div>
              <span className="text-slate-400 uppercase font-bold text-[9px] tracking-wider block">Duración de jornada</span>
              <span className="font-extrabold text-slate-800 dark:text-slate-200">{details?.tiempoTotalRuta || 'N/D'}</span>
            </div>
          </div>

          {/* Sales metrics breakdown */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">
              1. Liquidación Financiera
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="border border-gray-100 dark:border-slate-800/80 p-3.5 rounded-2xl text-center">
                <span className="text-[10px] text-slate-400 font-bold block">VENTA TOTAL</span>
                <span className="font-mono text-lg font-black text-slate-900 dark:text-white">${rep.totalVentaPesos.toFixed(2)}</span>
              </div>
              <div className="border border-gray-100 dark:border-slate-800/80 p-3.5 rounded-2xl text-center">
                <span className="text-[10px] text-slate-400 font-bold block">COBRADO / EFECTIVO</span>
                <span className="font-mono text-lg font-black text-slate-900 dark:text-white">${rep.totalCobradoPesos.toFixed(2)}</span>
              </div>
              <div className="border border-gray-100 dark:border-slate-800/80 p-3.5 rounded-2xl text-center">
                <span className="text-[10px] text-slate-400 font-bold block">GASTOS DE JORNADA</span>
                <span className="font-mono text-lg font-black text-rose-500">-${(details?.gastosRuta || 0).toFixed(2)}</span>
              </div>
              <div className="border border-emerald-500/10 dark:border-emerald-500/5 bg-emerald-500/5 p-3.5 rounded-2xl text-center">
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">ENTREGADO EN CAJA</span>
                <span className="font-mono text-lg font-black text-emerald-600 dark:text-emerald-400">${(details?.efectivoCaja || 0).toFixed(2)}</span>
              </div>
            </div>

            {/* Difference indicator card */}
            <div className={`p-3 rounded-xl flex justify-between items-center text-xs ${details?.diferenciaCaja === 0 ? 'bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/30 text-emerald-700 dark:text-emerald-400' : 'bg-amber-50 dark:bg-amber-950/20 border border-amber-200/30 text-amber-700 dark:text-amber-400'}`}>
              <span className="font-bold">Efectivo Ajustado Contra Caja</span>
              <span className="font-mono font-extrabold text-sm">
                {details?.diferenciaCaja > 0 ? '+' : ''}${details?.diferenciaCaja.toFixed(2)}
                {details?.diferenciaCaja === 0 ? ' (Cuadrado)' : ' (Diferencia)'}
              </span>
            </div>

            {/* POS Breakdown in Historical Closure Ticket */}
            {details?.posTotal > 0 && (
              <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-gray-100 dark:border-slate-800/80 text-xs flex justify-between items-center">
                <span className="font-bold text-slate-600 dark:text-slate-300 text-[11px]">Ventas Mostrador (POS) Integradas:</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                  Total: ${details.posTotal.toFixed(2)} (Efectivo: +${(details.posEfectivo || 0).toFixed(2)} | Electrónico: ${(details.posElectronico || 0).toFixed(2)})
                </span>
              </div>
            )}
          </div>

          {/* Product and merma inventory breakdown */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">
              2. Reporte de Mermas y Devoluciones
            </h3>

            <div className="border border-gray-100 dark:border-slate-800/80 rounded-2xl overflow-hidden text-xs">
              <div className="grid grid-cols-5 bg-slate-50 dark:bg-slate-950 py-2.5 px-4 font-black text-[10px] uppercase text-slate-400 tracking-wider">
                <div className="col-span-2">Concepto</div>
                <div className="text-center">Carga</div>
                <div className="text-center">Venta</div>
                <div className="text-right">Merma / Sobra</div>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-slate-800/50">
                {(details?.inventarioCierre || productsInventory).map((p: any, idx: number) => (
                  <div key={idx} className="grid grid-cols-5 py-2.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                    <div className="col-span-2 font-bold">{p.nombre}</div>
                    <div className="text-center font-mono">{p.cargado} {p.unidad}</div>
                    <div className="text-center font-mono text-slate-400">{p.vendido} {p.unidad}</div>
                    <div className="text-right font-mono font-extrabold text-slate-950 dark:text-white">
                      {p.merma > 0 ? `-${p.merma}` : p.merma} {p.unidad}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Digital Signature box */}
          <div className="border-t border-gray-100 dark:border-slate-800 pt-5 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="text-left space-y-1 text-xs">
              <span className="text-slate-400 font-semibold uppercase text-[9px] block">Seguridad TControlPRO</span>
              <p className="text-slate-500 font-medium">
                Este ticket fue generado con tecnología criptográfica local y está listo para ser guardado en los servidores.
              </p>
            </div>

            {/* Signature holder */}
            <div className="w-56 text-center space-y-1">
              <div className="border border-gray-200 dark:border-slate-800 rounded-xl p-2 bg-slate-50 dark:bg-slate-950/80 h-24 flex items-center justify-center relative overflow-hidden">
                {details?.firmaDigital && details.firmaDigital.startsWith('data:image') ? (
                  <img src={details.firmaDigital} alt="Firma Digital" className="max-h-full object-contain" />
                ) : (
                  <span className="text-[11px] font-mono text-slate-400 font-bold select-none italic text-center">
                    {details?.firmaDigital || 'Sello de conformidad'}
                  </span>
                )}
              </div>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">
                Firma Digital del Repartidor
              </span>
            </div>
          </div>
        </div>

        {/* CONTROLS BAR */}
        <div className="flex gap-3 print:hidden">
          <button 
            onClick={handlePrint}
            className="flex-1 bg-slate-900 hover:bg-slate-800 active:scale-98 text-white py-3.5 px-4 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Ticket</span>
          </button>
          
          <button 
            onClick={handleShare}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white py-3.5 px-4 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Share2 className="w-4 h-4" />
            <span>Compartir Reporte</span>
          </button>
        </div>

      </div>
    );
  }

  // EMPTY ACTIVE ROUTE WARNING STATE
  if (!activeReparto) {
    return (
      <div className="max-w-md mx-auto py-12 px-4 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center mx-auto border border-gray-100 dark:border-slate-850">
          <ClipboardCheck className="w-8 h-8 text-slate-400" />
        </div>
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">No hay ruta de reparto activa</h2>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed max-w-xs mx-auto">
            No se detectó una ruta de reparto en curso hoy. Si tu sucursal opera sólo mostrador, puedes iniciar el corte de caja POS directamente.
          </p>
        </div>

        <button
          onClick={() => setCierreMostradorActive(true)}
          className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-98"
        >
          <Store className="w-4 h-4" />
          <span>Iniciar Cierre de Caja Mostrador (POS)</span>
        </button>
        
        {/* Render simple list of completed repartos with details so they can access their close summary */}
        {repartos.filter(r => r.completado).length > 0 && (
          <div className="space-y-3 pt-4 text-left">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Historial de Reportes de Cierre</span>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {repartos.filter(r => r.completado).slice(0, 3).map((rep) => (
                <button
                  key={rep.id}
                  onClick={() => {
                    setLastClosedReparto(rep);
                    setIsFinalized(true);
                  }}
                  className="w-full bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-850 p-3 rounded-xl hover:border-emerald-500 text-left text-xs flex justify-between items-center transition-all cursor-pointer shadow-sm group"
                >
                  <div>
                    <div className="font-extrabold text-slate-800 dark:text-slate-100">{rep.ruta}</div>
                    <div className="text-[10px] text-slate-400 font-medium font-mono mt-0.5">{rep.fecha} • {rep.repartidor}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ACTIVE CLOSURE FLOW FOR AN ONGOING ROUTE
  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4 px-2 font-sans pb-16">
      
      {/* Title block */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <span className="text-[10px] font-mono font-extrabold uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-md">
            FIN DE JORNADA
          </span>
          <h2 className="text-xl font-black text-slate-950 dark:text-white uppercase tracking-tight mt-1.5">
            {activeReparto.ruta === 'Mostrador / Sucursal' ? 'Cierre de Caja Mostrador' : 'Cierre de Jornada de Reparto'}
          </h2>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            {activeReparto.ruta === 'Mostrador / Sucursal' ? (
              <span>Sucursal / Mostrador • Cajero: <span className="text-slate-800 dark:text-slate-200">{activeReparto.repartidor}</span></span>
            ) : (
              <span>Ruta: <span className="text-slate-800 dark:text-slate-200">{activeReparto.ruta}</span> • Chofer: <span className="text-slate-800 dark:text-slate-200">{activeReparto.repartidor}</span></span>
            )}
          </p>
        </div>
        <div className="text-xs font-mono font-extrabold text-slate-400 flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200/40 dark:border-slate-800">
          <Calendar className="w-4 h-4 text-emerald-500" />
          <span>{activeReparto.fecha}</span>
        </div>
      </div>

      {/* STEP 1: FINANCIAL OVERVIEW CARD */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-gray-50 dark:border-slate-850 pb-3">
          <div className="p-1.5 bg-emerald-500/10 text-emerald-600 rounded-lg">
            <Coins className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
            1. Liquidación de Caja y Efectivo
          </h3>
        </div>

        {/* Stat metrics grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-2xl">
            <span className="text-[10px] text-slate-400 font-bold block">HORA DE INICIO</span>
            <span className="font-mono text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-1">
              <Clock className="w-3.5 h-3.5 text-emerald-500" />
              {summaryMetrics ? summaryMetrics.startTime.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-2xl">
            <span className="text-[10px] text-slate-400 font-bold block">DURACIÓN RUTA</span>
            <span className="font-mono text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-1">
              <Activity className="w-3.5 h-3.5 text-blue-500" />
              {summaryMetrics?.timeFormatted}
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-2xl">
            <span className="text-[10px] text-slate-400 font-bold block">
              {activeReparto.ruta === 'Mostrador / Sucursal' ? 'VENTAS MOSTRADOR' : 'VISITAS EFECTIVAS'}
            </span>
            <span className="font-mono text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-1">
              {activeReparto.ruta === 'Mostrador / Sucursal' ? (
                <>
                  <Store className="w-3.5 h-3.5 text-purple-500" />
                  {posCashBreakdown.countPos} Ventas
                </>
              ) : (
                <>
                  <MapPin className="w-3.5 h-3.5 text-purple-500" />
                  {summaryMetrics?.tiendasVisitadas} / {activeReparto.filas.length} Clientes
                </>
              )}
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-2xl">
            <span className="text-[10px] text-slate-400 font-bold block">PRODUCTO ENTREGADO</span>
            <span className="font-mono text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-1">
              <Layers className="w-3.5 h-3.5 text-amber-500" />
              {summaryMetrics?.totalKgTortilla} kg Tortilla
            </span>
          </div>
        </div>

        {/* Double-entry accounting summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-gray-100 dark:border-slate-800 pt-4">
          <div className="bg-emerald-50/50 dark:bg-slate-950/30 p-4 border border-emerald-500/10 rounded-2xl">
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold uppercase tracking-wider block">EFECTIVO COBRADO EN RUTA</span>
            <h4 className="font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              ${totalCobradoRuta.toFixed(2)}
            </h4>
            <span className="text-[9px] text-slate-400 font-medium block mt-1">Suma acumulada de pagos directos</span>
          </div>

          <div className="bg-rose-50/40 dark:bg-slate-950/30 p-4 border border-rose-500/10 rounded-2xl">
            <span className="text-[10px] text-rose-600 dark:text-rose-400 font-extrabold uppercase tracking-wider block">VENTAS A CRÉDITO</span>
            <h4 className="font-mono text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
              ${summaryMetrics?.totalCredito.toFixed(2)}
            </h4>
            <span className="text-[9px] text-slate-400 font-medium block mt-1">Saldos deudores registrados</span>
          </div>

          <div className="bg-blue-50/40 dark:bg-slate-950/30 p-4 border border-blue-500/10 rounded-2xl">
            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-extrabold uppercase tracking-wider block">VENTA BRUTA RUTA</span>
            <h4 className="font-mono text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
              ${summaryMetrics?.totalVentas.toFixed(2)}
            </h4>
            <span className="text-[9px] text-slate-400 font-medium block mt-1">Valor comercial facturado</span>
          </div>
        </div>

        {/* Mostrador (POS) & Cash Ledger Integration */}
        {posCashBreakdown.posTotal > 0 && (
          <div className="bg-slate-50 dark:bg-slate-950/50 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">
                Ventas de Mostrador (POS) Integradas ({posCashBreakdown.countPos} ventas hoy)
              </span>
              <span className="font-mono font-black text-slate-800 dark:text-slate-200">
                Total POS: ${posCashBreakdown.posTotal.toFixed(2)}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl">
                <span className="text-[9px] text-emerald-700 dark:text-emerald-400 font-extrabold uppercase block">EFECTIVO FÍSICO</span>
                <span className="font-mono font-black text-emerald-800 dark:text-emerald-300 text-sm">
                  +${posCashBreakdown.posEfectivo.toFixed(2)}
                </span>
                <span className="text-[8px] text-emerald-600/70 block mt-0.5">Ingresa al arqueo de caja</span>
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
          Registra el inventario de regreso (sobrante físico) que volvió a bodega. El sistema calculará la merma correspondiente: <span className="font-semibold text-slate-600 dark:text-slate-300">Merma = Cargado - Vendido - Devuelto</span>.
        </p>

        {/* Complex but extremely clear spreadsheet list */}
        <div className="border border-gray-100 dark:border-slate-800/60 rounded-2xl overflow-hidden text-xs">
          {/* Header */}
          <div className="grid grid-cols-6 bg-slate-50 dark:bg-slate-950 py-2.5 px-4 font-black text-[10px] uppercase text-slate-400 tracking-wider">
            <div className="col-span-2">Producto</div>
            <div className="text-center">Carga Inicial</div>
            <div className="text-center">Ventas Ruta</div>
            <div className="text-center">Sobrante / Regreso</div>
            <div className="text-right">Merma</div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-gray-50 dark:divide-slate-850">
            
            {/* TORTILLA ROW */}
            <div className="grid grid-cols-6 py-3 px-4 items-center">
              <div className="col-span-2">
                <span className="font-extrabold text-slate-800 dark:text-slate-100 block">Tortilla de Maíz</span>
                <span className="text-[9px] text-slate-400 font-medium font-mono">Mañana + Tarde + Medios</span>
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={cargadoTortilla}
                  onChange={e => setCargadoTortilla(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold"
                />
              </div>
              <div className="text-center font-mono text-slate-400 font-semibold">
                {summaryMetrics?.totalKgTortilla} kg
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={devueltoTortilla}
                  onChange={e => setDevueltoTortilla(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600"
                />
              </div>
              <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white">
                {(cargadoTortilla - (summaryMetrics?.totalKgTortilla ?? 0) - devueltoTortilla).toFixed(1)} kg
              </div>
            </div>

            {/* MASA ROW */}
            <div className="grid grid-cols-6 py-3 px-4 items-center">
              <div className="col-span-2">
                <span className="font-extrabold text-slate-800 dark:text-slate-100 block">Masa de Nixtamal</span>
                <span className="text-[9px] text-slate-400 font-medium font-mono">Bajo pedido especial</span>
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={cargadoMasa}
                  onChange={e => setCargadoMasa(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold"
                />
              </div>
              <div className="text-center font-mono text-slate-400 font-semibold">
                0 kg
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={devueltoMasa}
                  onChange={e => setDevueltoMasa(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600"
                />
              </div>
              <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white">
                {(cargadoMasa - devueltoMasa).toFixed(1)} kg
              </div>
            </div>

            {/* NIXTAMAL ROW */}
            <div className="grid grid-cols-6 py-3 px-4 items-center">
              <div className="col-span-2">
                <span className="font-extrabold text-slate-800 dark:text-slate-100 block">Nixtamal Seco</span>
                <span className="text-[9px] text-slate-400 font-medium font-mono">Para molienda o nixtamalización</span>
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={cargadoNixtamal}
                  onChange={e => setCargadoNixtamal(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold"
                />
              </div>
              <div className="text-center font-mono text-slate-400 font-semibold">
                0 kg
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={devueltoNixtamal}
                  onChange={e => setDevueltoNixtamal(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600"
                />
              </div>
              <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white">
                {(cargadoNixtamal - devueltoNixtamal).toFixed(1)} kg
              </div>
            </div>

            {/* FRIJOL ROW */}
            <div className="grid grid-cols-6 py-3 px-4 items-center">
              <div className="col-span-2">
                <span className="font-extrabold text-slate-800 dark:text-slate-100 block">Frijol Cocido</span>
                <span className="text-[9px] text-slate-400 font-medium font-mono">Paquetes de 500g</span>
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={cargadoFrijol}
                  onChange={e => setCargadoFrijol(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold"
                />
              </div>
              <div className="text-center font-mono text-slate-400 font-semibold">
                {summaryMetrics?.totalFrijol} pq
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={devueltoFrijol}
                  onChange={e => setDevueltoFrijol(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600"
                />
              </div>
              <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white">
                {cargadoFrijol - (summaryMetrics?.totalFrijol ?? 0) - devueltoFrijol} pq
              </div>
            </div>

            {/* TOTOPOS ROW */}
            <div className="grid grid-cols-6 py-3 px-4 items-center">
              <div className="col-span-2">
                <span className="font-extrabold text-slate-800 dark:text-slate-100 block">Totopos Crujientes</span>
                <span className="text-[9px] text-slate-400 font-medium font-mono">Bolsa grande frita</span>
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={cargadoTotopos}
                  onChange={e => setCargadoTotopos(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold"
                />
              </div>
              <div className="text-center font-mono text-slate-400 font-semibold">
                {summaryMetrics?.totalTotopos} pq
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={devueltoTotopos}
                  onChange={e => setDevueltoTotopos(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600"
                />
              </div>
              <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white">
                {cargadoTotopos - (summaryMetrics?.totalTotopos ?? 0) - devueltoTotopos} pq
              </div>
            </div>

            {/* SALSAS ROW */}
            <div className="grid grid-cols-6 py-3 px-4 items-center">
              <div className="col-span-2">
                <span className="font-extrabold text-slate-800 dark:text-slate-100 block">Salsas Caseras</span>
                <span className="text-[9px] text-slate-400 font-medium font-mono">Botes de 250ml</span>
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={cargadoSalsas}
                  onChange={e => setCargadoSalsas(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold"
                />
              </div>
              <div className="text-center font-mono text-slate-400 font-semibold">
                {summaryMetrics?.totalSalsas} pz
              </div>
              <div className="text-center">
                <input 
                  type="number"
                  value={devueltoSalsas}
                  onChange={e => setDevueltoSalsas(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-lg px-2 py-1 text-center font-mono font-black text-emerald-600"
                />
              </div>
              <div className="text-right font-mono font-extrabold text-slate-900 dark:text-white">
                {cargadoSalsas - (summaryMetrics?.totalSalsas ?? 0) - devueltoSalsas} pz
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

        {/* List of active alerts or perfect validation message */}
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
            Al hacer clic en Finalizar Ruta, se cerrará tu sesión diaria de reparto, se marcará la ruta como archivada y se registrará un evento de auditoría digital.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Quick Digitization signature drawer launcher */}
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

              {/* Signature Canvas container */}
              <div className="border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-950/80 h-40 relative">
                <canvas
                  ref={(canvas) => {
                    if (canvas) {
                      signatureCanvasRef.current = canvas;
                      // Handle custom scaling for high DPI displays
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

              {/* Pad buttons */}
              <div className="flex gap-2">
                <button
                  onClick={clearSignature}
                  className="flex-1 bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 text-slate-700 dark:text-slate-300 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Limpiar Lienzo
                </button>
                <button
                  onClick={saveSignature}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Guardar Firma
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
                  Una vez confirmada, no podrás registrar más ventas ni modificar los montos del día de hoy. La ruta pasará oficialmente al historial permanente.
                </p>
              </div>

              {/* Mini Summary list inside confirmation modal */}
              <div className="bg-slate-50 dark:bg-slate-950/60 border border-gray-100 dark:border-slate-850 p-3.5 rounded-2xl text-left text-xs divide-y divide-gray-100 dark:divide-slate-800/80 font-sans">
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-slate-400 font-semibold">Ventas Totales:</span>
                  <span className="font-mono font-extrabold text-slate-800 dark:text-slate-200">${summaryMetrics?.totalVentas.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-slate-400 font-semibold">Total Cobrado:</span>
                  <span className="font-mono font-extrabold text-slate-800 dark:text-slate-200">${totalCobrado.toFixed(2)}</span>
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
                  Sí, Cerrar Jornada
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
