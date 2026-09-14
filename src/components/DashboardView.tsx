/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  Coins, 
  DollarSign, 
  Truck,
  Building2,
  Calendar,
  Layers,
  ArrowRight,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Zap,
  Percent,
  Activity,
  Clock,
  ChevronRight,
  Package,
  ShoppingCart,
  ShoppingBag,
  Users,
  History,
  Settings,
  ChevronDown,
  BarChart3,
  ShieldCheck,
  Wallet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  XAxis,
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';
import { RepartoDia, Tienda, UserAccount, ConfigGeneral, POSVentaDirecta } from '../types';
import { getLocalDateString } from '../utils/storage';

interface DashboardViewProps {
  repartos: RepartoDia[];
  repartoActual?: RepartoDia | null;
  config?: ConfigGeneral | null;
  tiendas: Tienda[];
  onStartRepartoRedirect: () => void;
  onAddStoreRedirect: () => void;
  user: UserAccount | null;
  onResumeReparto: (reparto: RepartoDia) => void;
  onOpenShareModal?: () => void;
  onOpenInstallModal?: () => void;
  posSales: POSVentaDirecta[];
  accounts: UserAccount[];
  onRegistrarUsuario: (user: UserAccount) => void;
  onOpenSuperAdminModal?: () => void;
  onNavigateToPOS?: () => void;
  onNavigateToProduccion?: () => void;
  onNavigateToCompras?: () => void;
  onNavigateToCaja?: () => void;
  onNavigateToClientes?: () => void;
  onNavigateToHistorial?: () => void;
  onNavigateToAjustes?: () => void;
  onNavigateToNominas?: () => void;
}

export default function DashboardView({ 
  repartos, 
  repartoActual,
  config,
  tiendas, 
  onStartRepartoRedirect, 
  user,
  onResumeReparto,
  posSales,
  onNavigateToPOS,
  onNavigateToProduccion,
  onNavigateToCompras,
  onNavigateToCaja,
  onNavigateToClientes,
  onNavigateToHistorial,
  onNavigateToAjustes,
  onNavigateToNominas
}: DashboardViewProps) {
  const [expandedSection, setExpandedSection] = useState<'ventas' | 'produccion' | 'reparto' | 'deudas' | null>(null);

  const todayStr = useMemo(() => getLocalDateString(new Date()), []);

  const allRepartos = useMemo(() => {
    const map = new Map<string, RepartoDia>();
    repartos.forEach(r => { if (r && r.id) map.set(r.id, r); });
    if (repartoActual && repartoActual.id) map.set(repartoActual.id, repartoActual);
    return Array.from(map.values()).sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [repartos, repartoActual]);

  const metricsHoy = useMemo(() => {
    const repartosHoy = allRepartos.filter(r => r.fecha === todayStr);
    const posHoy = posSales.filter(v => v.fecha === todayStr || v.fechaCompleta?.startsWith(todayStr));

    let ventaTotal = posHoy.reduce((acc, v) => acc + v.total, 0);
    let cobradoTotal = posHoy.filter(v => v.metodoPago !== 'CREDITO').reduce((acc, v) => acc + v.total, 0);
    let kgTotal = posHoy.reduce((acc, v) => acc + (v.totalKgTortilla || 0), 0);

    repartosHoy.forEach(r => {
      ventaTotal += (r.totalVentaPesos || 0);
      cobradoTotal += (r.totalCobradoPesos || 0);
      kgTotal += (r.totalGeneralKg || 0);
    });

    const pendienteTotal = allRepartos.reduce((acc, r) => acc + (r.totalDeudaPesos || 0), 0);

    return {
      ventaTotal,
      cobradoTotal,
      pendienteTotal,
      kgTotal,
      rutasHoy: repartosHoy.length,
      rutasActivas: repartosHoy.filter(r => !r.completado).length
    };
  }, [allRepartos, posSales, todayStr]);

  const chartData = useMemo(() => {
    return allRepartos.slice(0, 7).reverse().map(r => ({
      fecha: r.fecha.split('-').slice(1).reverse().join('/'),
      venta: r.totalVentaPesos,
      cobrado: r.totalCobradoPesos
    }));
  }, [allRepartos]);

  // ==========================================
  // SIMPLE MODE FOR STAFF
  // ==========================================
  if (user?.role !== 'administrador') {
    return (
      <div className="space-y-4 max-w-md mx-auto py-2">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs text-center space-y-2">
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">¡Hola, {user?.nombre}!</h2>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mt-0.5">Rol: {user?.role}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {user?.role === 'repartidor' && (
            <>
              <button 
                onClick={onStartRepartoRedirect} 
                className="group bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white p-4 rounded-2xl shadow-sm flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Truck className="w-5 h-5" /></div>
                  <div className="text-left">
                    <h3 className="text-sm font-bold">Iniciar Reparto</h3>
                    <p className="text-xs text-white/80">Registrar entregas y cobros</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-white/80 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button 
                onClick={onNavigateToHistorial} 
                className="group bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl flex items-center justify-center"><History className="w-5 h-5" /></div>
                  <div className="text-left">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Historial de Repartos</h3>
                    <p className="text-xs text-slate-500">Consultar rutas cerradas</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </>
          )}

          {user?.role === 'cajero' && (
            <>
              <button 
                onClick={onNavigateToPOS} 
                className="group bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white p-4 rounded-2xl shadow-sm flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><ShoppingCart className="w-5 h-5" /></div>
                  <div className="text-left">
                    <h3 className="text-sm font-bold">Venta en Mostrador</h3>
                    <p className="text-xs text-white/80">Caja y Punto de Venta</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-white/80 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button 
                onClick={onNavigateToCaja} 
                className="group bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center"><Coins className="w-5 h-5" /></div>
                  <div className="text-left">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Corte de Caja</h3>
                    <p className="text-xs text-slate-500">Arqueo y cierre del turno</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </>
          )}

          {user?.role === 'produccion' && (
            <>
              <button 
                onClick={onNavigateToProduccion} 
                className="group bg-amber-600 hover:bg-amber-700 active:scale-[0.99] text-white p-4 rounded-2xl shadow-sm flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Layers className="w-5 h-5" /></div>
                  <div className="text-left">
                    <h3 className="text-sm font-bold">Producción Diaria</h3>
                    <p className="text-xs text-white/80">Registrar molienda e insumos</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-white/80 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button 
                onClick={onNavigateToCompras} 
                className="group bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center"><ShoppingBag className="w-5 h-5" /></div>
                  <div className="text-left">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Compras de Insumos</h3>
                    <p className="text-xs text-slate-500">Maíz, harina y aditivos</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // OWNER DASHBOARD (CLEAN & PROFESSIONAL)
  // ==========================================
  return (
    <div className="space-y-5 pb-8 max-w-7xl mx-auto">
      
      {/* LEVEL 1: SUMMARY KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Venta Hoy</span>
            <div className="p-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg"><TrendingUp className="w-3.5 h-3.5" /></div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-mono">${metricsHoy.ventaTotal.toFixed(2)}</h3>
          <p className="text-[11px] text-slate-500 mt-1">{metricsHoy.kgTotal.toFixed(1)} kg entregados</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Cobrado</span>
            <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg"><Coins className="w-3.5 h-3.5" /></div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">${metricsHoy.cobradoTotal.toFixed(2)}</h3>
          <p className="text-[11px] text-slate-500 mt-1">{metricsHoy.ventaTotal > 0 ? Math.round((metricsHoy.cobradoTotal/metricsHoy.ventaTotal)*100) : 100}% cobrado hoy</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Por Cobrar</span>
            <div className="p-1.5 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-lg"><AlertTriangle className="w-3.5 h-3.5" /></div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-400 font-mono">${metricsHoy.pendienteTotal.toFixed(2)}</h3>
          <p className="text-[11px] text-slate-500 mt-1">Saldo pendiente acumulado</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Rutas Hoy</span>
            <div className="p-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-lg"><Truck className="w-3.5 h-3.5" /></div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-mono">{metricsHoy.rutasHoy}</h3>
          <p className="text-[11px] text-slate-500 mt-1">{metricsHoy.rutasActivas} rutas activas</p>
        </div>
      </div>

      {/* LEVEL 2: MODULAR GRID LAYOUT (CRITICAL MODULES DIRECT ACCESS) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Módulos del Sistema</h3>
          <span className="text-[11px] text-slate-400">Acceso directo en 1 clic</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {/* 1. PRODUCCIÓN (CRÍTICO) */}
          <button 
            onClick={onNavigateToProduccion} 
            className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-amber-500/60 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 text-left transition-all active:scale-[0.98] cursor-pointer shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/40">
                Crítico
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">Producción</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Molienda, masa e insumos</p>
            </div>
          </button>

          {/* 2. COMPRAS (CRÍTICO) */}
          <button 
            onClick={onNavigateToCompras} 
            className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/60 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 text-left transition-all active:scale-[0.98] cursor-pointer shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
                Crítico
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">Compras</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Materia prima y gastos</p>
            </div>
          </button>

          {/* 3. CAJA (CRÍTICO) */}
          <button 
            onClick={onNavigateToCaja} 
            className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-blue-500/60 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 text-left transition-all active:scale-[0.98] cursor-pointer shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Coins className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/40 font-mono">
                ${metricsHoy.cobradoTotal.toFixed(0)}
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">Caja</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Corte de turno y arqueo</p>
            </div>
          </button>

          {/* 4. VENTA MOSTRADOR (POS) */}
          <button 
            onClick={onNavigateToPOS} 
            className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/60 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 text-left transition-all active:scale-[0.98] cursor-pointer shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700/50">
                Mostrador
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">Venta POS</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Ticket rápido en mostrador</p>
            </div>
          </button>

          {/* 5. REPARTO (RUTAS) */}
          <button 
            onClick={onStartRepartoRedirect} 
            className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-500/60 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 text-left transition-all active:scale-[0.98] cursor-pointer shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Truck className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/40">
                {metricsHoy.rutasActivas} activas
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">Reparto</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Rutas diarias y entregas</p>
            </div>
          </button>

          {/* 6. CLIENTES / TIENDAS */}
          <button 
            onClick={onNavigateToClientes} 
            className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-sky-500/60 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 text-left transition-all active:scale-[0.98] cursor-pointer shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/40">
                {tiendas.length} tiendas
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">Clientes</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Directorio, precios y saldos</p>
            </div>
          </button>

          {/* 7. HISTORIAL */}
          <button 
            onClick={onNavigateToHistorial} 
            className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-slate-400 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 text-left transition-all active:scale-[0.98] cursor-pointer shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <History className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200/60 dark:border-slate-700/50">
                Registros
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">Historial</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Repartos y ventas pasadas</p>
            </div>
          </button>

          {/* 8. NÓMINAS Y SUELDOS */}
          <button 
            onClick={onNavigateToNominas} 
            className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/60 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 text-left transition-all active:scale-[0.98] cursor-pointer shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Wallet className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
                Sueldos
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">Nóminas</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Pagos salariales y bonos</p>
            </div>
          </button>

          {/* 9. AJUSTES */}
          <button 
            onClick={onNavigateToAjustes} 
            className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-slate-400 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 text-left transition-all active:scale-[0.98] cursor-pointer shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Settings className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200/60 dark:border-slate-700/50">
                Sistema
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">Configuración</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Precios, usuarios y respaldo</p>
            </div>
          </button>
        </div>
      </div>

      {/* LEVEL 3: DETAILED SECTIONS */}
      <div className="space-y-3">
        {/* SECTION: TENDENCIAS DE VENTA */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <button
            onClick={() => setExpandedSection(expandedSection === 'ventas' ? null : 'ventas')}
            className="w-full p-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <BarChart3 className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">Tendencias de Venta (Últimos 7 días)</h4>
                <p className="text-[11px] text-slate-500">Comparativa de venta total vs efectivo cobrado</p>
              </div>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${expandedSection === 'ventas' ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {expandedSection === 'ventas' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="px-4 pb-4">
                <div className="h-56 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="fecha" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', border: '1px solid #334155', color: '#fff', fontSize: '11px' }} />
                      <Area type="monotone" dataKey="venta" stroke="#3b82f6" fillOpacity={0.08} fill="#3b82f6" name="Venta ($)" strokeWidth={2} />
                      <Area type="monotone" dataKey="cobrado" stroke="#10b981" fillOpacity={0.08} fill="#10b981" name="Cobrado ($)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* SECTION: ESTADO DE RUTAS HOY */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <button
            onClick={() => setExpandedSection(expandedSection === 'reparto' ? null : 'reparto')}
            className="w-full p-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">Rutas de Reparto de Hoy</h4>
                <p className="text-[11px] text-slate-500">Avance y cobros por repartidor</p>
              </div>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${expandedSection === 'reparto' ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {expandedSection === 'reparto' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="px-4 pb-4 space-y-2">
                {allRepartos.filter(r => r.fecha === todayStr).map(r => (
                  <div key={r.id} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{r.ruta}</span>
                      <p className="text-[11px] text-slate-500 font-medium">{r.repartidor}</p>
                    </div>
                    <div className="text-right flex items-center gap-3">
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">${r.totalCobradoPesos.toFixed(2)}</span>
                      <button onClick={() => onResumeReparto(r)} className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer">Ver</button>
                    </div>
                  </div>
                ))}
                {allRepartos.filter(r => r.fecha === todayStr).length === 0 && (
                  <p className="text-center py-4 text-xs text-slate-400 italic">No hay rutas activas registradas hoy.</p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* FOOTER INFO */}
      <div className="pt-2 flex justify-between items-center text-[11px] text-slate-400">
        <span>TControl PRO</span>
        <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Sistema Seguro</span>
      </div>

    </div>
  );
}
