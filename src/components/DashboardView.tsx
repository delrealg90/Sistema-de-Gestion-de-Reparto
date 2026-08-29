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
  Smartphone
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
import { RepartoDia, Tienda, UserAccount, UserRole, ConfigGeneral } from '../types';
import { getTiendas, getConfig } from '../utils/storage';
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
  onOpenInstallModal
}: DashboardViewProps) {
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [periodoFiltro, setPeriodoFiltro] = useState<'total' | '7dias' | 'hoy'>('total');
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  
  // Create user form state
  const [newUserNombre, setNewUserNombre] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('repartidor');
  const [newUserPin, setNewUserPin] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [userSuccessMessage, setUserSuccessMessage] = useState<string | null>(null);
  const [userErrorMessage, setUserErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('t_control_accounts');
    if (saved) {
      setAccounts(JSON.parse(saved));
    }
  }, []);

  const todayStr = useMemo(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  const sevenDaysAgoStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  // Compute stats according to periodoFiltro
  const activeAndHistoricalRepartos = useMemo(() => {
    const list = [...repartos];
    if (repartoActual && !list.some(r => r.id === repartoActual.id)) {
      list.unshift(repartoActual);
    }
    return list;
  }, [repartos, repartoActual]);

  const filteredRepartos = useMemo(() => {
    if (periodoFiltro === 'hoy') {
      return activeAndHistoricalRepartos.filter(r => r.fecha === todayStr);
    }
    if (periodoFiltro === '7dias') {
      return activeAndHistoricalRepartos.filter(r => r.fecha >= sevenDaysAgoStr);
    }
    return activeAndHistoricalRepartos;
  }, [activeAndHistoricalRepartos, periodoFiltro, todayStr, sevenDaysAgoStr]);

  const totalGeneralKg = filteredRepartos.reduce((acc, curr) => acc + (curr.totalGeneralKg || 0), 0);
  const totalVenta = filteredRepartos.reduce((acc, curr) => acc + (curr.totalVentaPesos || 0), 0);
  const totalCobrado = filteredRepartos.reduce((acc, curr) => acc + (curr.totalCobradoPesos || 0), 0);
  const totalDeuda = filteredRepartos.reduce((acc, curr) => acc + (curr.totalDeudaPesos || 0), 0);

  // Mermas & returns stats
  const totalCambiosTortillaKg = filteredRepartos.reduce((acc, curr) => {
    const sumFilaCambios = curr.filas.reduce((s, f) => s + (f.cambios || 0), 0);
    return acc + sumFilaCambios;
  }, 0);

  const totalMermaFrijolPz = filteredRepartos.reduce((acc, curr) => {
    const sumFrijolMerma = curr.filas.reduce((s, f) => s + (f.mermaFrijol || 0), 0);
    return acc + sumFrijolMerma;
  }, 0);

  const efectividadCobranza = totalVenta > 0 
    ? Math.min(100, Math.round((totalCobrado / totalVenta) * 100))
    : 100;

  // Active reparto in progress live pulse metrics
  const activeRepartoStats = useMemo(() => {
    if (!repartoActual || repartoActual.completado) return null;
    const total = repartoActual.filas.length;
    const visitadas = repartoActual.filas.filter(f => 
      f.kgManana > 0 || f.kgTarde > 0 || f.frijol > 0 || (f.totopos || 0) > 0 || (f.salsas || 0) > 0 || f.pago > 0 || (f.otros || 0) > 0
    ).length;
    const pct = total > 0 ? Math.round((visitadas / total) * 100) : 0;
    const cambiosKg = repartoActual.filas.reduce((sum, f) => sum + (f.cambios || 0), 0);
    const frijolDevuelto = repartoActual.filas.reduce((sum, f) => sum + (f.mermaFrijol || 0), 0);

    return {
      total,
      visitadas,
      pct,
      cambiosKg,
      frijolDevuelto
    };
  }, [repartoActual]);

  // Chart data: Daily sales (last 7 completed repartos)
  const chartData = [...repartos]
    .filter(r => r.completado)
    .slice(0, 7)
    .reverse()
    .map(r => ({
      fecha: new Date(r.fecha + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }),
      venta: r.totalVentaPesos,
      cobrado: r.totalCobradoPesos,
      kg: r.totalGeneralKg
    }));

  // Debts and top clients
  const clientSummary: Record<string, { nombre: string; totalKg: number; totalVenta: number; totalDeuda: number }> = {};
  
  filteredRepartos.forEach(r => {
    r.filas.forEach(f => {
      const id = f.tiendaId || f.tiendaNombre;
      if (!clientSummary[id]) {
        clientSummary[id] = { nombre: f.tiendaNombre, totalKg: 0, totalVenta: 0, totalDeuda: 0 };
      }
      const kgNetos = Math.max(0, (f.kgManana || 0) + (f.kgTarde || 0) + ((f.mediosKilos || 0) * 0.5) - (f.cambios || 0));
      clientSummary[id].totalKg += kgNetos;
      
      const configObj = getConfig();
      const pFrijol = configObj?.precioFrijolDefault ?? 18;
      const pTotopos = configObj?.precioTotoposDefault ?? 30;
      const pSalsas = configObj?.precioSalsasDefault ?? 20;

      const frijolNeto = Math.max(0, (f.frijol || 0) - (f.mermaFrijol || 0));
      const fVenta = (kgNetos * (f.precioBaseHistorico || 0)) + 
                     (frijolNeto * (f.precioFrijolHistorico ?? pFrijol)) + 
                     (((f.totopos || 0) * pTotopos)) + 
                     (((f.salsas || 0) * pSalsas)) + 
                     (f.otros || 0);

      clientSummary[id].totalVenta += fVenta;
      clientSummary[id].totalDeuda += Math.max(0, fVenta - (f.pago || 0));
    });
  });

  const topDebts = Object.values(clientSummary)
    .filter(c => c.totalDeuda > 1)
    .sort((a, b) => b.totalDeuda - a.totalDeuda)
    .slice(0, 5);

  const topClients = Object.values(clientSummary)
    .sort((a, b) => b.totalKg - a.totalKg)
    .slice(0, 5);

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
      nombre: newUserNombre,
      email: newUserEmail,
      role: newUserRole,
      pin: newUserPin,
      passwordHash: newUserPassword,
      tortilleria: user?.tortilleria || 'Tortillería TControlPro'
    };

    const updated = [...accounts, newAcc];
    setAccounts(updated);
    localStorage.setItem('t_control_accounts', JSON.stringify(updated));

    setUserSuccessMessage(`¡Usuario creado! PIN de ${newUserNombre}: ${newUserPin}. Inicia sesión con PIN.`);
    
    // Clear form
    setNewUserNombre('');
    setNewUserEmail('');
    setNewUserPin('');
    setNewUserPassword('');
  };

  const uncompletedPreviousRepartos = useMemo(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    const todayStr = `${y}-${m}-${d}`;
    
    return repartos.filter(r => !r.completado && r.fecha < todayStr);
  }, [repartos]);

  return (
    <div className="space-y-6">
      
      {/* Title Header with Action Buttons and Period Filters */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold tracking-wider uppercase mb-1">
            📊 Centro de Control Pro
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white tracking-tight">
            Dashboard Ejecutivo de Distribución
          </h2>
          <p className="text-xs text-slate-500 font-medium font-mono">
            Ventas, cobranza, cartera pendiente y mermas en tiempo real
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onStartExpressRedirect && (
            <button 
              onClick={onStartExpressRedirect}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-950/20 active:scale-95"
              title="Abrir reparto en modo móvil táctil"
            >
              <Zap className="w-3.5 h-3.5 fill-white" />
              <span>Modo Express</span>
            </button>
          )}

          <button 
            onClick={onStartRepartoRedirect}
            className="bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Hoja de Reparto</span>
          </button>

          <button 
            onClick={onAddStoreRedirect}
            className="bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Nuevo Cliente</span>
          </button>
        </div>
      </div>

      {/* Period Filter Buttons */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Período:</span>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 text-xs font-bold">
            <button
              onClick={() => setPeriodoFiltro('total')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                periodoFiltro === 'total'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-xs font-black'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Histórico Total
            </button>
            <button
              onClick={() => setPeriodoFiltro('7dias')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                periodoFiltro === '7dias'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-xs font-black'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Últimos 7 Días
            </button>
            <button
              onClick={() => setPeriodoFiltro('hoy')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                periodoFiltro === 'hoy'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-xs font-black'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Solo Hoy
            </button>
          </div>
        </div>

        <div className="text-[11px] font-mono text-slate-400">
          Mostrando {filteredRepartos.length} reparto{filteredRepartos.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* TODAY'S LIVE ROUTE PULSE BANNER (IF ACTIVE REPARTO) */}
      {repartoActual && !repartoActual.completado && activeRepartoStats && (
        <div className="bg-gradient-to-r from-emerald-900 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-emerald-800/40 relative overflow-hidden space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-400/30">
                    ⚡ Operación de Hoy en Curso
                  </span>
                  <span className="text-xs font-mono text-slate-300">{repartoActual.fecha}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white mt-0.5">
                  {repartoActual.ruta} — <span className="text-emerald-400">{repartoActual.repartidor}</span>
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onStartExpressRedirect && (
                <button
                  onClick={onStartExpressRedirect}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer transition-transform"
                >
                  <Zap className="w-3.5 h-3.5 fill-slate-950" />
                  <span>Abrir Modo Express</span>
                </button>
              )}
              <button
                onClick={onStartRepartoRedirect}
                className="bg-white/10 hover:bg-white/20 text-white font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1 active:scale-95 cursor-pointer transition-colors"
              >
                <span>Ver Hoja</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="space-y-1.5 bg-black/25 p-3 rounded-2xl border border-white/10">
            <div className="flex justify-between text-xs font-bold text-slate-300">
              <span>Progreso de Entregas: <strong>{activeRepartoStats.visitadas} de {activeRepartoStats.total} tiendas visitadas</strong></span>
              <span className="font-mono text-emerald-400 font-black">{activeRepartoStats.pct}%</span>
            </div>
            <div className="w-full bg-white/10 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-400 h-full rounded-full transition-all duration-500" 
                style={{ width: `${activeRepartoStats.pct}%` }} 
              />
            </div>
          </div>

          {/* Live numbers today */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Venta de Hoy</span>
              <span className="font-mono text-base sm:text-lg font-black text-white">
                ${repartoActual.totalVentaPesos.toFixed(2)}
              </span>
            </div>
            <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Cobrado Hoy</span>
              <span className="font-mono text-base sm:text-lg font-black text-emerald-400">
                ${repartoActual.totalCobradoPesos.toFixed(2)}
              </span>
            </div>
            <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Por Cobrar Hoy</span>
              <span className="font-mono text-base sm:text-lg font-black text-rose-400">
                ${repartoActual.totalDeudaPesos.toFixed(2)}
              </span>
            </div>
            <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Devoluciones Hoy</span>
              <span className="font-mono text-base sm:text-lg font-black text-amber-300">
                {activeRepartoStats.cambiosKg.toFixed(1)} kg
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Uncompleted Previous Cash Closing Reminder Banner */}
      {uncompletedPreviousRepartos.length > 0 && (
        <div className="bg-amber-500/10 dark:bg-amber-950/20 border border-amber-500/20 dark:border-amber-500/30 rounded-2xl p-4.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs font-extrabold text-amber-950 dark:text-amber-300 uppercase tracking-wider">
                Cierre de caja pendiente de reparto anterior
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-relaxed max-w-xl">
                Se detectaron {uncompletedPreviousRepartos.length} reparto{uncompletedPreviousRepartos.length > 1 ? 's' : ''} anterior{uncompletedPreviousRepartos.length > 1 ? 'es' : ''} sin finalizar. Para evitar inconsistencias o duplicidad en los reportes financieros diarios de caja, te recomendamos completar el cierre de jornada de cada uno.
              </p>
              
              {/* List of pending repartos with quick actions to resume closing */}
              <div className="flex flex-wrap gap-2 pt-1.5">
                {uncompletedPreviousRepartos.map(r => (
                  <button
                    key={r.id}
                    onClick={() => onResumeReparto(r)}
                    className="inline-flex items-center gap-1 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-amber-200 dark:border-slate-800 px-2.5 py-1 rounded-lg text-[10px] font-bold text-amber-700 dark:text-amber-400 transition-colors shadow-xs cursor-pointer"
                  >
                    <Calendar className="w-3 h-3 text-amber-500" />
                    <span>{r.fecha} ({r.ruta})</span>
                    <ArrowRight className="w-3 h-3 text-amber-500 ml-0.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Corporate Dashboard Grid Cards (5 Metrics) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        
        {/* Card 1: Ventas totales */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">INGRESOS VENTAS</span>
            <div className="p-1.5 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-lg shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">${totalVenta.toFixed(2)}</h3>
            <p className="text-[10px] text-blue-600 dark:text-blue-400 font-bold mt-1 uppercase tracking-wide">
              {periodoFiltro === 'total' ? 'Facturación histórica' : periodoFiltro === '7dias' ? 'Últimos 7 días' : 'Venta de hoy'}
            </p>
          </div>
        </div>

        {/* Card 2: Cobrado + Efectividad */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">EFECTIVO COBRADO</span>
            <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-lg shrink-0">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">${totalCobrado.toFixed(2)}</h3>
            <div className="flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-400 font-bold mt-1 uppercase tracking-wide">
              <Percent className="w-3 h-3" />
              <span>{efectividadCobranza}% Cobranza</span>
            </div>
          </div>
        </div>

        {/* Card 3: Deuda pendiente */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">DEUDA / SALDO</span>
            <div className="p-1.5 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 rounded-lg shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 tracking-tight">${totalDeuda.toFixed(2)}</h3>
            <p className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-1 uppercase tracking-wide">Cartera por cobrar</p>
          </div>
        </div>

        {/* Card 4: Devoluciones / Mermas */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">DEVOLUCIONES</span>
            <div className="p-1.5 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 rounded-lg shrink-0">
              <RotateCcw className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 tracking-tight">{totalCambiosTortillaKg.toFixed(1)} kg</h3>
            <p className="text-[10px] text-amber-700 dark:text-amber-300 font-bold mt-1 uppercase tracking-wide">
              +{totalMermaFrijolPz} bolsas frijol
            </p>
          </div>
        </div>

        {/* Card 5: Total general KG */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">VOLUMEN KILOS</span>
            <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-lg shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">{totalGeneralKg.toFixed(1)} kg</h3>
            <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold mt-1 uppercase tracking-wide">Tortilla neta entregada</p>
          </div>
        </div>

      </div>

      {/* Recharts Area Chart Block */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs">
        <div className="mb-4">
          <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">Flujo de Ventas vs Cobros Recientes</h4>
          <p className="text-[10px] text-slate-400 font-medium">Comparativa de montos vendidos y cobrados por ruta cerrada</p>
        </div>
        <div className="h-64 w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="fecha" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    borderRadius: '12px', 
                    border: '1px solid #334155', 
                    color: '#fff',
                    fontSize: '11px' 
                  }} 
                />
                <Area type="monotone" dataKey="venta" stroke="#3b82f6" fillOpacity={0.08} fill="url(#colorVenta)" name="Venta ($)" strokeWidth={2.5} />
                <Area type="monotone" dataKey="cobrado" stroke="#10b981" fillOpacity={0.08} fill="url(#colorCobrado)" name="Cobrado ($)" strokeWidth={2.5} />
                <defs>
                  <linearGradient id="colorVenta" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCobrado" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 font-mono text-xs gap-1">
              <span>Sin rutas cerradas registradas</span>
              <span className="text-[10px] text-slate-500">Completa y archiva un reparto para visualizar gráficas.</span>
            </div>
          )}
        </div>
      </div>

      {/* Double column block for Rankings and collections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Column: Top Debts (Cuentas por Cobrar) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col">
          <div className="mb-3.5">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Pendientes de Cobro Críticos</span>
            </h4>
            <p className="text-[10px] text-slate-400 font-medium">Clientes con mayor adeudo registrado en reparto</p>
          </div>
          
          <div className="flex-1 divide-y divide-gray-100 dark:divide-slate-800 font-sans">
            {topDebts.length > 0 ? (
              topDebts.map((c, idx) => (
                <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-rose-500 bg-rose-500/10 w-5 h-5 rounded-lg flex items-center justify-center font-bold">
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{c.nombre}</span>
                  </div>
                  <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400">${c.totalDeuda.toFixed(2)}</span>
                </div>
              ))
            ) : (
              <div className="py-8 text-center font-mono text-[11px] text-slate-400">
                ¡Excelente! No hay adeudos registrados
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Top Volume Clients */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col">
          <div className="mb-3.5">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Top 5 Clientes Mayoristas</span>
            </h4>
            <p className="text-[10px] text-slate-400 font-medium">Clientes con mayor volumen acumulado en kg</p>
          </div>
          
          <div className="flex-1 divide-y divide-gray-100 dark:divide-slate-800">
            {topClients.length > 0 ? (
              topClients.map((c, idx) => (
                <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-emerald-600 bg-emerald-500/10 w-5 h-5 rounded-lg flex items-center justify-center font-bold">
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{c.nombre}</span>
                  </div>
                  <span className="font-mono font-extrabold text-slate-900 dark:text-white">{c.totalKg.toFixed(1)} kg</span>
                </div>
              ))
            ) : (
              <div className="py-8 text-center font-mono text-[11px] text-slate-400">
                Registra ventas en reparto para ver el Top
              </div>
            )}
          </div>
        </div>
      </div>

      {/* USER REGISTRATION FORM & EMPLOYEE LIST (EL PROCESO "PRIMER USO") */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs">
        <div className="mb-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-emerald-600" />
              <span>Registro de Personal y Choferes</span>
            </h4>
            <p className="text-[10px] text-slate-400 font-medium">Define cuentas, roles y códigos PIN de acceso instantáneo</p>
          </div>
          
          <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>Módulo Administrativo</span>
          </div>
        </div>

        {/* Display feedback status messages */}
        {userSuccessMessage && (
          <div className="mb-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 flex items-start gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
            <UserCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <div>{userSuccessMessage}</div>
          </div>
        )}

        {userErrorMessage && (
          <div className="mb-4 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 flex items-start gap-2 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>{userErrorMessage}</div>
          </div>
        )}

        {/* Share App link banner with staff */}
        <div className="mb-6 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Share2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h5 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                URL para Enviar a Choferes y Personal
              </h5>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Copia este enlace o envíalo por WhatsApp para que los repartidores abran la aplicación en sus celulares:
            </p>
            <div className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-white dark:bg-slate-900 border border-emerald-200/60 dark:border-emerald-800/60 px-3 py-1.5 rounded-lg select-all max-w-lg break-all">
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
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 ${
                copiedShareLink
                  ? 'bg-emerald-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {copiedShareLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedShareLink ? '¡Copiado!' : 'Copiar URL'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const text = getWhatsAppShareText(config?.nombreTortilleria);
                window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
              }}
              className="bg-[#25D366] hover:bg-[#20bd5a] text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>

            {onOpenShareModal && (
              <button
                type="button"
                onClick={onOpenShareModal}
                className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Código QR</span>
              </button>
            )}

            {onOpenInstallModal && (
              <button
                type="button"
                onClick={onOpenInstallModal}
                className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Instalar</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* User addition Form */}
          <form onSubmit={handleCreateUser} className="lg:col-span-5 space-y-3.5 bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-gray-100 dark:border-slate-850">
            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Registrar Nuevo Usuario</span>
            
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Nombre Completo</label>
              <input 
                type="text" 
                placeholder="Ej. Gabriel del Real" 
                value={newUserNombre}
                onChange={e => setNewUserNombre(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 transition-all font-medium"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Correo Electrónico</label>
              <input 
                type="email" 
                placeholder="repartidor@tcontrolpro.com" 
                value={newUserEmail}
                onChange={e => setNewUserEmail(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 transition-all font-medium"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Rol / Cargo</label>
                <select
                  value={newUserRole}
                  onChange={e => setNewUserRole(e.target.value as UserRole)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 transition-all font-bold"
                >
                  <option value="repartidor">Repartidor 🛒</option>
                  <option value="produccion">Producción 🏭</option>
                  <option value="cajero">Cajero POS 💰</option>
                  <option value="administrador">Administrador 📊</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">PIN de Acceso (4 dígitos)</label>
                <input 
                  type="text" 
                  maxLength={4} 
                  pattern="[0-9]*" 
                  placeholder="Ej. 5678" 
                  value={newUserPin}
                  onChange={e => {
                    const clean = e.target.value.replace(/[^0-9]/g, '');
                    setNewUserPin(clean);
                  }}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-center text-emerald-600 dark:text-emerald-400 font-extrabold tracking-widest focus:outline-none focus:border-emerald-500 transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Contraseña Temporal</label>
              <input 
                type="password" 
                placeholder="Contraseña para primer acceso" 
                value={newUserPassword}
                onChange={e => setNewUserPassword(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 transition-all"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white py-2 px-3 rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-950/20 cursor-pointer flex items-center justify-center gap-1.5 mt-2"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Registrar y Asignar PIN</span>
            </button>
          </form>

          {/* List of accounts registered */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div className="space-y-2 flex-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Lista de Personal Activo</span>
              
              <div className="max-h-64 overflow-y-auto space-y-2 pr-1 divide-y divide-gray-50 dark:divide-slate-850">
                {accounts.map((acc, idx) => {
                  const roleBadge = acc.role === 'administrador' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/30 dark:text-blue-400' :
                                    acc.role === 'repartidor' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400' :
                                    acc.role === 'produccion' ? 'bg-orange-100 text-orange-800 dark:bg-orange-950/30 dark:text-orange-400' :
                                    'bg-purple-100 text-purple-800 dark:bg-purple-950/30 dark:text-purple-400';

                  return (
                    <div key={idx} className="flex justify-between items-center py-2.5 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-800 dark:text-slate-100">{acc.nombre}</span>
                          <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md ${roleBadge}`}>
                            {acc.role}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{acc.email}</div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="bg-slate-100 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 px-2 py-1 rounded-lg text-center font-mono">
                          <div className="text-[8px] text-slate-400 font-extrabold uppercase leading-none">PIN</div>
                          <div className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 tracking-wider mt-0.5">{acc.pin}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 p-3 bg-blue-500/5 rounded-xl border border-blue-500/10 text-[10px] text-slate-400 font-medium flex items-start gap-2">
              <Key className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-300 mb-0.5">Política de "Entrada Rápida" (Estilo WhatsApp):</p>
                <span>Los empleados registrados aquí solo ingresarán su correo y contraseña en su primer acceso. A partir de entonces, TControlPro recordará la sesión y solo les solicitará su PIN numérico de 4 dígitos (o huella digital simulada) al iniciar el día.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
