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
  ChevronDown,
  BarChart3,
  ShieldCheck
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
  onNavigateToProduccion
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
      <div className="space-y-6 max-w-lg mx-auto py-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-100 dark:border-slate-800 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
            <Sparkles className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase">¡Hola, {user?.nombre}!</h2>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Acceso {user?.role}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {user?.role === 'repartidor' && (
            <button onClick={onStartRepartoRedirect} className="group bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white p-6 rounded-[2.5rem] shadow-xl flex items-center justify-between transition-all cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center"><Truck className="w-6 h-6" /></div>
                <div className="text-left">
                  <h3 className="text-lg font-black uppercase">Iniciar Reparto</h3>
                  <p className="text-xs text-white/70">Registrar entregas en ruta</p>
                </div>
              </div>
              <ChevronRight className="w-6 h-6" />
            </button>
          )}

          {user?.role === 'cajero' && (
            <button onClick={onNavigateToPOS} className="group bg-blue-600 hover:bg-blue-500 active:scale-95 text-white p-6 rounded-[2.5rem] shadow-xl flex items-center justify-between transition-all cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center"><ShoppingCart className="w-6 h-6" /></div>
                <div className="text-left">
                  <h3 className="text-lg font-black uppercase">Venta Mostrador</h3>
                  <p className="text-xs text-white/70">Caja y Punto de Venta</p>
                </div>
              </div>
              <ChevronRight className="w-6 h-6" />
            </button>
          )}

          {user?.role === 'produccion' && (
            <button onClick={onNavigateToProduccion} className="group bg-orange-600 hover:bg-orange-500 active:scale-95 text-white p-6 rounded-[2.5rem] shadow-xl flex items-center justify-between transition-all cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center"><Layers className="w-6 h-6" /></div>
                <div className="text-left">
                  <h3 className="text-lg font-black uppercase">Producción</h3>
                  <p className="text-xs text-white/70">Registrar molienda y kilos</p>
                </div>
              </div>
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // OWNER DASHBOARD (3-LEVEL HIERARCHY)
  // ==========================================
  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      
      {/* LEVEL 1: SUMMARY KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex justify-between items-start mb-3">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Venta de Hoy</span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-xl"><TrendingUp className="w-4 h-4" /></div>
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white">${metricsHoy.ventaTotal.toFixed(2)}</h3>
          <p className="text-[10px] text-slate-500 font-bold mt-1 uppercase">{metricsHoy.kgTotal.toFixed(1)} kg tortilla entregados</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex justify-between items-start mb-3">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Efectivo Cobrado</span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl"><Coins className="w-4 h-4" /></div>
          </div>
          <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400">${metricsHoy.cobradoTotal.toFixed(2)}</h3>
          <p className="text-[10px] text-slate-500 font-bold mt-1 uppercase">{metricsHoy.ventaTotal > 0 ? Math.round((metricsHoy.cobradoTotal/metricsHoy.ventaTotal)*100) : 100}% efectividad de cobro</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex justify-between items-start mb-3">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pendiente de Cobro</span>
            <div className="p-2 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-xl"><AlertTriangle className="w-4 h-4" /></div>
          </div>
          <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400">${metricsHoy.pendienteTotal.toFixed(2)}</h3>
          <p className="text-[10px] text-slate-500 font-bold mt-1 uppercase">Saldo acumulado histórico</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex justify-between items-start mb-3">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rutas de Hoy</span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-xl"><Truck className="w-4 h-4" /></div>
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white">{metricsHoy.rutasHoy}</h3>
          <p className="text-[10px] text-slate-500 font-bold mt-1 uppercase">{metricsHoy.rutasActivas} rutas en operación ahora</p>
        </div>
      </div>

      {/* LEVEL 2: QUICK ACTIONS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button onClick={onNavigateToPOS} className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm hover:border-emerald-500 transition-all cursor-pointer group">
          <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-2 group-hover:scale-110 transition-transform"><ShoppingCart className="w-5 h-5" /></div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Nueva Venta</span>
        </button>

        <button onClick={onStartRepartoRedirect} className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm hover:border-emerald-500 transition-all cursor-pointer group">
          <div className="w-10 h-10 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center mb-2 group-hover:scale-110 transition-transform"><Truck className="w-5 h-5" /></div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Nuevo Reparto</span>
        </button>

        <button onClick={onNavigateToProduccion} className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm hover:border-emerald-500 transition-all cursor-pointer group">
          <div className="w-10 h-10 bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-400 rounded-xl flex items-center justify-center mb-2 group-hover:scale-110 transition-transform"><Layers className="w-5 h-5" /></div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Producción</span>
        </button>

        <button onClick={() => {/* Navigate to inventory in Mas tab */}} className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm hover:border-emerald-500 transition-all cursor-pointer group">
          <div className="w-10 h-10 bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center mb-2 group-hover:scale-110 transition-transform"><Package className="w-5 h-5" /></div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Inventario</span>
        </button>
      </div>

      {/* LEVEL 3: DETAILED SECTIONS (EXPANDABLE) */}
      <div className="space-y-4">
        
        {/* SECTION: TENDENCIAS DE VENTA */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
          <button
            onClick={() => setExpandedSection(expandedSection === 'ventas' ? null : 'ventas')}
            className="w-full p-5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-850 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-blue-500" />
              <div className="text-left">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight">Tendencias de Venta</h4>
                <p className="text-[10px] text-slate-400 font-medium">Comparativa de los últimos 7 días</p>
              </div>
            </div>
            <ChevronDown className={`w-5 h-5 text-slate-300 transition-transform ${expandedSection === 'ventas' ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {expandedSection === 'ventas' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="px-5 pb-6">
                <div className="h-64 w-full pt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="fecha" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#fff', fontSize: '11px' }} />
                      <Area type="monotone" dataKey="venta" stroke="#3b82f6" fillOpacity={0.1} fill="#3b82f6" name="Venta ($)" strokeWidth={3} />
                      <Area type="monotone" dataKey="cobrado" stroke="#10b981" fillOpacity={0.1} fill="#10b981" name="Cobrado ($)" strokeWidth={3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* SECTION: ESTADO DE RUTAS HOY */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
          <button
            onClick={() => setExpandedSection(expandedSection === 'reparto' ? null : 'reparto')}
            className="w-full p-5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-850 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Activity className="w-5 h-5 text-emerald-500" />
              <div className="text-left">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight">Rutas en Operación</h4>
                <p className="text-[10px] text-slate-400 font-medium">Avance de repartidores hoy</p>
              </div>
            </div>
            <ChevronDown className={`w-5 h-5 text-slate-300 transition-transform ${expandedSection === 'reparto' ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {expandedSection === 'reparto' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="px-5 pb-6 space-y-3">
                {allRepartos.filter(r => r.fecha === todayStr).map(r => (
                  <div key={r.id} className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-black text-slate-900 dark:text-white">{r.ruta}</span>
                      <p className="text-[10px] text-slate-500 font-bold uppercase">{r.repartidor}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black text-emerald-600 font-mono">${r.totalCobradoPesos.toFixed(2)}</span>
                      <button onClick={() => onResumeReparto(r)} className="ml-3 text-[10px] font-black text-blue-600 uppercase hover:underline cursor-pointer">Supervisar</button>
                    </div>
                  </div>
                ))}
                {allRepartos.filter(r => r.fecha === todayStr).length === 0 && (
                  <p className="text-center py-4 text-xs text-slate-400 italic">No hay rutas activas hoy.</p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* FOOTER INFO */}
      <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
        <span>TControl PRO v3.3.0</span>
        <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Sesión Protegida</span>
      </div>

    </div>
  );
}
