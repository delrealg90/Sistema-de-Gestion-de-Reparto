/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  Coins, 
  DollarSign, 
  Users, 
  Truck, 
  UserPlus, 
  Key, 
  Shield, 
  Building2,
  Calendar,
  Layers,
  ArrowRight,
  UserCheck,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Zap,
  Percent,
  Share2,
  Copy,
  Check,
  QrCode,
  MessageSquare,
  Smartphone,
  Activity,
  Clock,
  ChevronRight,
  Package,
  FileText
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';
import { RepartoDia, Tienda, UserAccount, UserRole, ConfigGeneral, POSVentaDirecta } from '../types';
import { getTiendas, getConfig, getLocalDateString } from '../utils/storage';
import { getAppShareUrl, getWhatsAppShareText } from '../utils/share';

interface DashboardViewProps {
  repartos: RepartoDia[];
  repartoActual?: RepartoDia | null;
  config?: ConfigGeneral | null;
  tiendas: Tienda[];
  onStartRepartoRedirect: () => void;
  onStartExpressRedirect?: () => void;
  onAddStoreRedirect: () => void;
  user: UserAccount | null;
  onResumeReparto: (reparto: RepartoDia) => void;
  onOpenShareModal?: () => void;
  onOpenInstallModal?: () => void;
  posSales: POSVentaDirecta[];
  accounts: UserAccount[];
  onRegistrarUsuario: (user: UserAccount) => void;
  onOpenSuperAdminModal?: () => void;
}

export default function DashboardView({ 
  repartos, 
  repartoActual,
  config,
  tiendas, 
  onStartRepartoRedirect, 
  onStartExpressRedirect,
  onAddStoreRedirect,
  user,
  onResumeReparto,
  onOpenShareModal,
  onOpenInstallModal,
  posSales,
  accounts,
  onRegistrarUsuario,
  onOpenSuperAdminModal
}: DashboardViewProps) {
  const [periodoFiltro, setPeriodoFiltro] = useState<'hoy' | '7dias' | 'total'>('hoy');
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  
  // Create user form state
  const [newUserNombre, setNewUserNombre] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('repartidor');
  const [newUserPin, setNewUserPin] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [userSuccessMessage, setUserSuccessMessage] = useState<string | null>(null);
  const [userErrorMessage, setUserErrorMessage] = useState<string | null>(null);

  const todayStr = useMemo(() => {
    return getLocalDateString(new Date());
  }, []);

  const sevenDaysAgoStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return getLocalDateString(d);
  }, []);

  // Combined deduplicated list of active + historical deliveries
  const allRepartos = useMemo(() => {
    const map = new Map<string, RepartoDia>();
    
    // First insert historical repartos
    repartos.forEach(r => {
      if (r && r.id) map.set(r.id, r);
    });

    // Then overwrite or insert current active delivery with live state
    if (repartoActual && repartoActual.id) {
      map.set(repartoActual.id, repartoActual);
    }

    return Array.from(map.values()).sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [repartos, repartoActual]);

  // ==========================================
  // 1. MÉTRICAS ESPECÍFICAS DEL DÍA (DASHBOARD DEL DUEÑO)
  // ==========================================
  const metricsDelDia = useMemo(() => {
    const repartosHoy = allRepartos.filter(r => r.fecha === todayStr);

    let ventaTotal = 0;
    let cobradoTotal = 0;
    let pendienteTotal = 0;
    let devolucionesKgTotal = 0;
    let mermaFrijolTotal = 0;
    let devolucionesValorTotal = 0;
    let totalKgEntregados = 0;
    let tiendasTotal = 0;
    let tiendasVisitadas = 0;

    const pKgDefault = config?.precioKgDefault ?? 22.0;
    const pFrijolDefault = config?.precioFrijolDefault ?? 18.0;

    const rutasDetalle = repartosHoy.map(r => {
      const isEnCurso = !r.completado;
      let rDevolucionesKg = 0;
      let rDevolucionesFrijol = 0;
      let rDevolucionesValor = 0;
      let rVisitadas = 0;
      const rTotalTiendas = r.filas.length;

      r.filas.forEach(f => {
        const cambios = f.cambios || 0;
        const mermaFrijol = f.mermaFrijol || 0;
        rDevolucionesKg += cambios;
        rDevolucionesFrijol += mermaFrijol;

        const precioTortilla = f.precioBaseHistorico || pKgDefault;
        const precioFrijol = f.precioFrijolHistorico ?? pFrijolDefault;
        rDevolucionesValor += (cambios * precioTortilla) + (mermaFrijol * precioFrijol);

        // Check if store was visited
        const haTenidoMovimiento = 
          (f.kgManana || 0) > 0 || 
          (f.kgTarde || 0) > 0 || 
          (f.mediosKilos || 0) > 0 ||
          (f.frijol || 0) > 0 || 
          (f.totopos || 0) > 0 || 
          (f.salsas || 0) > 0 || 
          (f.pago || 0) > 0 || 
          (f.otros || 0) > 0 ||
          (f.cambios || 0) > 0;

        if (haTenidoMovimiento) {
          rVisitadas++;
        }
      });

      ventaTotal += (r.totalVentaPesos || 0);
      cobradoTotal += (r.totalCobradoPesos || 0);
      pendienteTotal += (r.totalDeudaPesos || 0);
      totalKgEntregados += (r.totalGeneralKg || 0);
      devolucionesKgTotal += rDevolucionesKg;
      mermaFrijolTotal += rDevolucionesFrijol;
      devolucionesValorTotal += rDevolucionesValor;
      tiendasTotal += rTotalTiendas;
      tiendasVisitadas += rVisitadas;

      const pctAvance = rTotalTiendas > 0 ? Math.round((rVisitadas / rTotalTiendas) * 100) : 0;

      return {
        id: r.id,
        reparto: r,
        ruta: r.ruta,
        repartidor: r.repartidor,
        completado: r.completado,
        isEnCurso,
        venta: r.totalVentaPesos || 0,
        cobrado: r.totalCobradoPesos || 0,
        pendiente: r.totalDeudaPesos || 0,
        devolucionesKg: rDevolucionesKg,
        devolucionesFrijol: rDevolucionesFrijol,
        kgTotales: r.totalGeneralKg || 0,
        tiendasVisitadas: rVisitadas,
        totalTiendas: rTotalTiendas,
        pctAvance
      };
    });

    const rutasActivasCount = rutasDetalle.filter(r => r.isEnCurso).length;
    const rutasCompletadasCount = rutasDetalle.filter(r => r.completado).length;
    const totalRutasHoy = rutasDetalle.length;
    const efectividadCobranza = ventaTotal > 0 ? Math.min(100, Math.round((cobradoTotal / ventaTotal) * 100)) : 100;
    const pctAvanceGlobal = tiendasTotal > 0 ? Math.round((tiendasVisitadas / tiendasTotal) * 100) : 0;

    return {
      ventaTotal,
      cobradoTotal,
      pendienteTotal,
      devolucionesKgTotal,
      mermaFrijolTotal,
      devolucionesValorTotal,
      totalKgEntregados,
      rutasActivasCount,
      rutasCompletadasCount,
      totalRutasHoy,
      efectividadCobranza,
      tiendasTotal,
      tiendasVisitadas,
      pctAvanceGlobal,
      rutasDetalle
    };
  }, [allRepartos, todayStr, config]);

  // ==========================================
  // 2. MÉTRICAS DEL FILTRO SELECCIONADO (HOY / 7 DÍAS / TOTAL)
  // ==========================================
  const filteredRepartos = useMemo(() => {
    if (periodoFiltro === 'hoy') {
      return allRepartos.filter(r => r.fecha === todayStr);
    }
    if (periodoFiltro === '7dias') {
      return allRepartos.filter(r => r.fecha >= sevenDaysAgoStr);
    }
    return allRepartos;
  }, [allRepartos, periodoFiltro, todayStr, sevenDaysAgoStr]);

  const statsPeriodo = useMemo(() => {
    let venta = 0;
    let cobrado = 0;
    let pendiente = 0;
    let kg = 0;
    let cambiosKg = 0;
    let frijolMerma = 0;

    filteredRepartos.forEach(r => {
      venta += (r.totalVentaPesos || 0);
      cobrado += (r.totalCobradoPesos || 0);
      pendiente += (r.totalDeudaPesos || 0);
      kg += (r.totalGeneralKg || 0);

      r.filas.forEach(f => {
        cambiosKg += (f.cambios || 0);
        frijolMerma += (f.mermaFrijol || 0);
      });
    });

    const efectividad = venta > 0 ? Math.min(100, Math.round((cobrado / venta) * 100)) : 100;

    return {
      venta,
      cobrado,
      pendiente,
      kg,
      cambiosKg,
      frijolMerma,
      efectividad
    };
  }, [filteredRepartos]);

  // ==========================================
  // 3. DATOS DE GRÁFICA & CLIENTES
  // ==========================================
  const chartData = useMemo(() => {
    return [...allRepartos]
      .filter(r => r.completado || r.totalVentaPesos > 0)
      .slice(0, 7)
      .reverse()
      .map(r => ({
        fecha: new Date(r.fecha + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }),
        ruta: r.ruta,
        venta: r.totalVentaPesos || 0,
        cobrado: r.totalCobradoPesos || 0,
        pendiente: r.totalDeudaPesos || 0,
        kg: r.totalGeneralKg || 0
      }));
  }, [allRepartos]);

  const clientSummary = useMemo(() => {
    const map: Record<string, { nombre: string; totalKg: number; totalVenta: number; totalDeuda: number }> = {};
    const configObj = getConfig(user?.tenantId);
    const pFrijol = configObj?.precioFrijolDefault ?? 18;
    const pTotopos = configObj?.precioTotoposDefault ?? 30;
    const pSalsas = configObj?.precioSalsasDefault ?? 20;

    filteredRepartos.forEach(r => {
      r.filas.forEach(f => {
        const id = f.tiendaId || f.tiendaNombre;
        if (!map[id]) {
          map[id] = { nombre: f.tiendaNombre, totalKg: 0, totalVenta: 0, totalDeuda: 0 };
        }
        const kgNetos = Math.max(0, (f.kgManana || 0) + (f.kgTarde || 0) + ((f.mediosKilos || 0) * 0.5) - (f.cambios || 0));
        map[id].totalKg += kgNetos;
        
        const frijolNeto = Math.max(0, (f.frijol || 0) - (f.mermaFrijol || 0));
        const fVenta = (kgNetos * (f.precioBaseHistorico || 0)) + 
                       (frijolNeto * (f.precioFrijolHistorico ?? pFrijol)) + 
                       (((f.totopos || 0) * pTotopos)) + 
                       (((f.salsas || 0) * pSalsas)) + 
                       (f.otros || 0);

        map[id].totalVenta += fVenta;
        map[id].totalDeuda += Math.max(0, fVenta - (f.pago || 0));
      });
    });

    const debts = Object.values(map)
      .filter(c => c.totalDeuda > 1)
      .sort((a, b) => b.totalDeuda - a.totalDeuda)
      .slice(0, 5);

    const clients = Object.values(map)
      .sort((a, b) => b.totalKg - a.totalKg)
      .slice(0, 5);

    return { topDebts: debts, topClients: clients };
  }, [filteredRepartos]);

  const uncompletedPreviousRepartos = useMemo(() => {
    return repartos.filter(r => !r.completado && r.fecha < todayStr);
  }, [repartos, todayStr]);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserSuccessMessage(null);
    setUserErrorMessage(null);

    if (!newUserNombre || !newUserEmail || !newUserPin || !newUserPassword) {
      setUserErrorMessage('Por favor completa todos los campos.');
      return;
    }

    if (newUserPin.length !== 4) {
      setUserErrorMessage('El PIN debe ser exactamente de 4 dígitos.');
      return;
    }

    const emailExist = accounts.some(acc => acc.email.toLowerCase() === newUserEmail.toLowerCase());
    const pinExist = accounts.some(acc => acc.pin === newUserPin);

    if (emailExist) {
      setUserErrorMessage('El correo electrónico ya está registrado.');
      return;
    }

    if (pinExist) {
      setUserErrorMessage('Este PIN ya está asignado a otro usuario. Elige otro PIN.');
      return;
    }

    const newAcc: UserAccount = {
      uid: 'u-' + Date.now(),
      tenantId: user?.tenantId || '',
      nombre: newUserNombre,
      email: newUserEmail,
      role: newUserRole,
      status: 'activo',
      pin: newUserPin,
      tortilleria: user?.tortilleria || config?.nombreTortilleria || 'Tortillería',
      createdAt: new Date().toISOString()
    };

    onRegistrarUsuario(newAcc);

    setUserSuccessMessage(`¡Usuario creado! PIN de ${newUserNombre}: ${newUserPin}. Inicia sesión con PIN.`);
    
    // Clear form
    setNewUserNombre('');
    setNewUserEmail('');
    setNewUserPin('');
    setNewUserPassword('');
  };

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      
      {/* HEADER: DASHBOARD DEL DUEÑO */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-colors">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-black tracking-wider uppercase mb-1.5 border border-emerald-200/50 dark:border-emerald-900/40">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Dashboard del Dueño</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Control Financiero y Operativo Diario
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Supervisión integral de ventas, cobranza, saldos pendientes y estado de rutas de hoy ({todayStr})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {onStartExpressRedirect && (
            <button 
              type="button"
              onClick={onStartExpressRedirect}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95 min-h-[44px]"
              title="Abrir reparto en modo táctil"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>Modo Express</span>
            </button>
          )}

          {onOpenSuperAdminModal && (
            <button 
              type="button"
              onClick={onOpenSuperAdminModal}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95 min-h-[44px]"
              title="Panel SuperAdmin: Métricas globales de usuarios y tortillerías"
            >
              <Shield className="w-4 h-4 text-indigo-200" />
              <span>Red Global</span>
            </button>
          )}

          <button 
            type="button"
            onClick={onStartRepartoRedirect}
            className="bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95 min-h-[44px]"
          >
            <Truck className="w-4 h-4" />
            <span>Nueva Hoja de Reparto</span>
          </button>

          <button 
            type="button"
            onClick={onAddStoreRedirect}
            className="bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95 min-h-[44px]"
          >
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>Catálogo Clientes</span>
          </button>
        </div>
      </div>

      {/* PERIOD SELECTOR TABS */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-2xl border border-slate-200/60 dark:border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider pl-1">
            Vista Temporal:
          </span>
          <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 text-xs font-bold shadow-xs">
            <button
              type="button"
              onClick={() => setPeriodoFiltro('hoy')}
              className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer select-none ${
                periodoFiltro === 'hoy'
                  ? 'bg-emerald-600 text-white shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              📅 Hoy en Vivo
            </button>
            <button
              type="button"
              onClick={() => setPeriodoFiltro('7dias')}
              className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer select-none ${
                periodoFiltro === '7dias'
                  ? 'bg-emerald-600 text-white shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Últimos 7 Días
            </button>
            <button
              type="button"
              onClick={() => setPeriodoFiltro('total')}
              className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer select-none ${
                periodoFiltro === 'total'
                  ? 'bg-emerald-600 text-white shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Histórico Total
            </button>
          </div>
        </div>

        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pr-1">
          {periodoFiltro === 'hoy' ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {metricsDelDia.totalRutasHoy} ruta{metricsDelDia.totalRutasHoy !== 1 ? 's' : ''} hoy ({metricsDelDia.rutasActivasCount} activas, {metricsDelDia.rutasCompletadasCount} cerradas)
            </span>
          ) : (
            <span>Analizando {filteredRepartos.length} reparto{filteredRepartos.length !== 1 ? 's' : ''} en el rango</span>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* 5 EXECUTIVE OWNER METRICS (VENTA, COBRADO, PENDIENTE, DEVOLUCIONES, RUTAS ACTIVAS) */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        
        {/* KPI 1: VENTA TOTAL */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              VENTA TOTAL {periodoFiltro === 'hoy' ? 'DEL DÍA' : ''}
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              ${(periodoFiltro === 'hoy' ? metricsDelDia.ventaTotal : statsPeriodo.venta).toFixed(2)}
            </h3>
            <p className="text-[11px] text-blue-600 dark:text-blue-400 font-bold flex items-center gap-1">
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span>{(periodoFiltro === 'hoy' ? metricsDelDia.totalKgEntregados : statsPeriodo.kg).toFixed(1)} kg tortilla</span>
            </p>
          </div>
        </div>

        {/* KPI 2: COBRADO */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              COBRADO {periodoFiltro === 'hoy' ? 'DEL DÍA' : ''}
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
              ${(periodoFiltro === 'hoy' ? metricsDelDia.cobradoTotal : statsPeriodo.cobrado).toFixed(2)}
            </h3>
            <div className="flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-300 font-bold">
              <Percent className="w-3.5 h-3.5 shrink-0" />
              <span>
                {(periodoFiltro === 'hoy' ? metricsDelDia.efectividadCobranza : statsPeriodo.efectividad)}% efectividad
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: PENDIENTE */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              PENDIENTE {periodoFiltro === 'hoy' ? 'DEL DÍA' : ''}
            </span>
            <div className="p-2 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 tracking-tight">
              ${(periodoFiltro === 'hoy' ? metricsDelDia.pendienteTotal : statsPeriodo.pendiente).toFixed(2)}
            </h3>
            <p className="text-[11px] text-rose-600 dark:text-rose-400 font-bold">
              {(periodoFiltro === 'hoy' ? metricsDelDia.pendienteTotal : statsPeriodo.pendiente) > 0 ? 'Saldo por cobrar' : '¡Sin adeudos hoy!'}
            </p>
          </div>
        </div>

        {/* KPI 4: DEVOLUCIONES */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              DEVOLUCIONES {periodoFiltro === 'hoy' ? 'DEL DÍA' : ''}
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl shrink-0">
              <RotateCcw className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight">
              {(periodoFiltro === 'hoy' ? metricsDelDia.devolucionesKgTotal : statsPeriodo.cambiosKg).toFixed(1)} kg
            </h3>
            <p className="text-[11px] text-amber-700 dark:text-amber-300 font-bold">
              +{(periodoFiltro === 'hoy' ? metricsDelDia.mermaFrijolTotal : statsPeriodo.frijolMerma)} bolsas de frijol
            </p>
          </div>
        </div>

        {/* KPI 5: RUTAS ACTIVAS */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors sm:col-span-2 lg:col-span-1">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              RUTAS ACTIVAS {periodoFiltro === 'hoy' ? 'DEL DÍA' : ''}
            </span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl shrink-0">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {metricsDelDia.rutasActivasCount}
              </h3>
              <span className="text-xs font-bold text-slate-400">
                de {metricsDelDia.totalRutasHoy} hoy
              </span>
            </div>
            <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold">
              {metricsDelDia.rutasCompletadasCount} cerradas / {metricsDelDia.pctAvanceGlobal}% avance
            </p>
          </div>
        </div>

      </div>

      {/* TODAY'S ACTIVE ROUTES BREAKDOWN (ESTADO DE RUTAS EN OPERACIÓN HOY) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Rutas y Repartidores en Operación Hoy
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Supervisión en vivo de avances, entregas y cobranzas de cada unidad
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full text-slate-700 dark:text-slate-300">
              {metricsDelDia.tiendasVisitadas} de {metricsDelDia.tiendasTotal} tiendas atendidas ({metricsDelDia.pctAvanceGlobal}%)
            </span>
          </div>
        </div>

        {metricsDelDia.rutasDetalle.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {metricsDelDia.rutasDetalle.map((r, index) => (
              <div 
                key={r.id || index}
                className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 transition-all ${
                  r.isEnCurso
                    ? 'bg-emerald-50/30 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200/60 dark:border-slate-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        {r.ruta}
                      </span>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                        r.isEnCurso
                          ? 'bg-emerald-500 text-white animate-pulse'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}>
                        {r.isEnCurso ? '⚡ En Ruta' : '✓ Cerrada'}
                      </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-400">
                      {r.repartidor}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      <span>Avance: {r.tiendasVisitadas}/{r.totalTiendas} clientes</span>
                      <span className="font-mono">{r.pctAvance}%</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          r.isEnCurso ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                        style={{ width: `${r.pctAvance}%` }}
                      />
                    </div>
                  </div>

                  {/* Quick stats */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1 text-center font-mono">
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="text-[9px] text-slate-400 uppercase block font-bold">Venta</span>
                      <span className="text-xs font-black text-slate-900 dark:text-white">${r.venta.toFixed(0)}</span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="text-[9px] text-slate-400 uppercase block font-bold">Cobrado</span>
                      <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">${r.cobrado.toFixed(0)}</span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="text-[9px] text-slate-400 uppercase block font-bold">Deuda</span>
                      <span className="text-xs font-black text-rose-600 dark:text-rose-400">${r.pendiente.toFixed(0)}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onResumeReparto(r.reparto)}
                    className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 min-h-[38px]"
                  >
                    <span>{r.isEnCurso ? 'Supervisar / Continuar' : 'Revisar Cierre'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 px-4 text-center rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
            <Truck className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Aún no hay rutas iniciadas para hoy ({todayStr})
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Inicia una nueva hoja de reparto o abre el modo express para comenzar el registro de ventas del día.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartRepartoRedirect}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-xs cursor-pointer active:scale-95 transition-all min-h-[44px]"
            >
              <Truck className="w-4 h-4" />
              <span>Comenzar Primer Reparto del Día</span>
            </button>
          </div>
        )}
      </div>

      {/* UNCOMPLETED PREVIOUS CLOSING WARNING */}
      {uncompletedPreviousRepartos.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-2xl p-4.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs font-extrabold text-amber-950 dark:text-amber-300 uppercase tracking-wider">
                Cierres de caja pendientes de días anteriores
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-relaxed max-w-xl">
                Se detectaron {uncompletedPreviousRepartos.length} reparto{uncompletedPreviousRepartos.length > 1 ? 's' : ''} anterior{uncompletedPreviousRepartos.length > 1 ? 'es' : ''} sin finalizar el corte de caja.
              </p>
              
              <div className="flex flex-wrap gap-2 pt-1">
                {uncompletedPreviousRepartos.map(r => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onResumeReparto(r)}
                    className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold text-amber-700 dark:text-amber-400 transition-colors shadow-xs cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-500" />
                    <span>{r.fecha} ({r.ruta})</span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-500 ml-0.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TREND CHART (VENTAS VS COBRADOS) */}
      <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
              Flujo de Ventas vs Cobranza Reciente
            </h4>
            <p className="text-[11px] text-slate-400 font-medium">
              Comparativa de facturación e ingresos cobrados por fecha
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold font-mono">
            <span className="flex items-center gap-1.5 text-blue-600">
              <span className="w-3 h-3 rounded-full bg-blue-500"></span> Venta
            </span>
            <span className="flex items-center gap-1.5 text-emerald-600">
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span> Cobrado
            </span>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="fecha" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderRadius: '12px', 
                    border: '1px solid #334155', 
                    color: '#fff',
                    fontSize: '11px' 
                  }} 
                />
                <Area type="monotone" dataKey="venta" stroke="#3b82f6" fillOpacity={0.12} fill="url(#colorVentaOwner)" name="Venta ($)" strokeWidth={2.5} />
                <Area type="monotone" dataKey="cobrado" stroke="#10b981" fillOpacity={0.12} fill="url(#colorCobradoOwner)" name="Cobrado ($)" strokeWidth={2.5} />
                <defs>
                  <linearGradient id="colorVentaOwner" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCobradoOwner" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 font-mono text-xs gap-1">
              <span>Sin registros para graficar</span>
              <span className="text-[10px] text-slate-500">Inicia y guarda repartos para visualizar las tendencias.</span>
            </div>
          )}
        </div>
      </div>

      {/* TOP DEUDORES & TOP MAYORISTAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* TOP DEUDORES */}
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                  Cuentas por Cobrar Críticas
                </h4>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold uppercase">Saldo acumulado</span>
            </div>
            
            <div className="divide-y divide-gray-100 dark:divide-slate-800 pt-1">
              {clientSummary.topDebts.length > 0 ? (
                clientSummary.topDebts.map((c, idx) => (
                  <div key={idx} className="py-3 flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[10px] text-rose-600 bg-rose-500/10 w-5 h-5 rounded-lg flex items-center justify-center font-bold">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{c.nombre}</span>
                    </div>
                    <span className="font-mono font-black text-rose-600 dark:text-rose-400 text-sm">
                      ${c.totalDeuda.toFixed(2)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center font-mono text-xs text-slate-400">
                  ¡Excelente! No hay adeudos pendientes
                </div>
              )}
            </div>
          </div>
        </div>

        {/* TOP MAYORISTAS */}
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                  Top 5 Clientes Mayoristas
                </h4>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold uppercase">Volumen en kg</span>
            </div>
            
            <div className="divide-y divide-gray-100 dark:divide-slate-800 pt-1">
              {clientSummary.topClients.length > 0 ? (
                clientSummary.topClients.map((c, idx) => (
                  <div key={idx} className="py-3 flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[10px] text-emerald-600 bg-emerald-500/10 w-5 h-5 rounded-lg flex items-center justify-center font-bold">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{c.nombre}</span>
                    </div>
                    <span className="font-mono font-black text-slate-900 dark:text-white text-sm">
                      {c.totalKg.toFixed(1)} kg
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center font-mono text-xs text-slate-400">
                  Registra entregas para ver el ranking mayorista
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* REGISTRO DE PERSONAL Y CHOFERES */}
      <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-5 transition-colors">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">Personal y Choferes de la Tortillería</span>
            </h4>
            <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium">
              Cuentas, roles y códigos PIN de acceso rápido
            </p>
          </div>
          
          <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-xl text-[10px] sm:text-xs font-bold shrink-0">
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>Módulo de Personal</span>
          </div>
        </div>

        {/* FEEDBACK STATUS */}
        {userSuccessMessage && (
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-3.5 flex items-start gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
            <UserCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <div>{userSuccessMessage}</div>
          </div>
        )}

        {userErrorMessage && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl p-3.5 flex items-start gap-2 text-rose-800 dark:text-rose-300 text-xs font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>{userErrorMessage}</div>
          </div>
        )}

        {/* SHARE URL QUICK BAR */}
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h5 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Share2 className="w-4 h-4 text-emerald-600" />
              <span>URL para Compartir con Choferes</span>
            </h5>
            <div className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-lg select-all max-w-lg break-all">
              {getAppShareUrl()}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const url = getAppShareUrl();
                try {
                  if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(url);
                  } else {
                    const ta = document.createElement('textarea');
                    ta.value = url;
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                  }
                  setCopiedShareLink(true);
                  setTimeout(() => setCopiedShareLink(false), 2500);
                } catch (e) {
                  prompt('Copia esta URL oficial para compartir:', url);
                }
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 min-h-[40px] ${
                copiedShareLink
                  ? 'bg-emerald-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {copiedShareLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedShareLink ? '¡Copiado!' : 'Copiar Enlace'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const text = getWhatsAppShareText(config?.nombreTortilleria);
                window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
              }}
              className="bg-[#25D366] hover:bg-[#20bd5a] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 min-h-[40px]"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>

        {/* REGISTRATION FORM & EMPLOYEE LIST GRID */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 pt-1">
          {/* USER FORM */}
          <form onSubmit={handleCreateUser} className="xl:col-span-5 space-y-3.5 bg-slate-50 dark:bg-slate-950/60 p-4.5 rounded-2xl border border-slate-200/70 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">
              Registrar Nuevo Chofer o Empleado
            </span>
            
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Nombre</label>
              <input 
                type="text" 
                placeholder="Ej. Gabriel del Real" 
                value={newUserNombre}
                onChange={e => setNewUserNombre(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-medium min-h-[40px]"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Correo Electrónico</label>
              <input 
                type="email" 
                placeholder="chofer@tortilleria.com" 
                value={newUserEmail}
                onChange={e => setNewUserEmail(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-medium min-h-[40px]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Rol</label>
                <select
                  value={newUserRole}
                  onChange={e => setNewUserRole(e.target.value as UserRole)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-bold min-h-[40px]"
                >
                  <option value="repartidor">Repartidor 🛒</option>
                  <option value="produccion">Producción 🏭</option>
                  <option value="cajero">Cajero POS 💰</option>
                  <option value="administrador">Administrador 📊</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">PIN (4 dígitos)</label>
                <input 
                  type="text" 
                  maxLength={4} 
                  pattern="[0-9]*" 
                  placeholder="Ej. 1234" 
                  value={newUserPin}
                  onChange={e => {
                    const clean = e.target.value.replace(/[^0-9]/g, '');
                    setNewUserPin(clean);
                  }}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-center text-emerald-600 dark:text-emerald-400 font-extrabold tracking-widest focus:outline-none focus:border-emerald-500 min-h-[40px]"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Contraseña Inicial</label>
              <input 
                type="password" 
                placeholder="Contraseña temporal" 
                value={newUserPassword}
                onChange={e => setNewUserPassword(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 min-h-[40px]"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white py-2.5 px-3 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5 mt-2 min-h-[44px]"
            >
              <UserPlus className="w-4 h-4" />
              <span>Registrar y Asignar PIN</span>
            </button>
          </form>

          {/* ACTIVE STAFF LIST */}
          <div className="xl:col-span-7 flex flex-col justify-between">
            <div className="space-y-2 flex-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">
                Personal Registrado
              </span>
              
              <div className="max-h-64 overflow-y-auto space-y-2 pr-1 divide-y divide-gray-100 dark:divide-slate-800">
                {accounts.map((acc, idx) => {
                  const roleBadge = acc.role === 'administrador' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400' :
                                    acc.role === 'repartidor' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' :
                                    acc.role === 'produccion' ? 'bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-400' :
                                    'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-400';

                  return (
                    <div key={idx} className="flex justify-between items-center py-2.5 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-800 dark:text-slate-100">{acc.nombre}</span>
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${roleBadge}`}>
                            {acc.role}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{acc.email}</div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1 rounded-lg text-center font-mono">
                          <div className="text-[8px] text-slate-400 font-extrabold uppercase leading-none">PIN</div>
                          <div className="text-xs font-black text-emerald-600 dark:text-emerald-400 tracking-wider mt-0.5">{acc.pin}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950/30 rounded-xl border border-blue-200/50 dark:border-blue-900/40 text-[11px] text-slate-600 dark:text-slate-400 font-medium flex items-start gap-2">
              <Key className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-200 mb-0.5">Acceso Instantáneo con PIN:</p>
                <span>Tus choferes y personal pueden abrir la aplicación y acceder rápidamente mediante su código PIN de 4 dígitos.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
