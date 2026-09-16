/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell
} from 'recharts';
import { 
  BarChart3, 
  TrendingUp, 
  Layers, 
  Award, 
  Sparkles, 
  Calendar,
  ChevronRight,
  Info,
  DollarSign,
  Package
} from 'lucide-react';
import { RepartoDia, POSVentaDirecta, ProduccionRegistro } from '../types';
import { getLocalDateString } from '../utils/storage';

interface SalesProductionTrendsChartProps {
  repartos: RepartoDia[];
  posSales: POSVentaDirecta[];
  produccionLogs?: ProduccionRegistro[];
  onNavigateToProduccion?: () => void;
  onNavigateToPOS?: () => void;
}

interface DayStats {
  fechaKey: string; // YYYY-MM-DD
  diaSemana: string; // Lun, Mar, etc.
  etiquetaFecha: string; // 14 Sep
  etiquetaCorta: string; // Lun 14
  fechaCompleta: string; // Lunes 14 de Septiembre
  ventasMostrador: number;
  ventasReparto: number;
  ventaTotal: number;
  cobradoTotal: number;
  produccionKg: number; // Molienda registrada en ProduccionRegistro
  sacosHarina: number;
  kgVendidos: number; // Tortillas despachadas (POS + Repartos)
  isPeakProduccion: boolean;
  isPeakVenta: boolean;
}

export default function SalesProductionTrendsChart({
  repartos,
  posSales,
  produccionLogs = [],
  onNavigateToProduccion,
  onNavigateToPOS
}: SalesProductionTrendsChartProps) {
  const [activeView, setActiveView] = useState<'ambos' | 'ventas' | 'produccion'>('ambos');
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  // Generate continuous list of the last 7 calendar days up to today
  const daysData = useMemo<DayStats[]>(() => {
    const diasNombres = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const mesesNombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const diasCompletos = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

    const datesList: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      datesList.push(getLocalDateString(d));
    }

    // Map through each of the 7 days and compute totals
    const rawStats = datesList.map(fechaKey => {
      const [year, monthStr, dayStr] = fechaKey.split('-');
      const dateObj = new Date(Number(year), Number(monthStr) - 1, Number(dayStr));
      const diaSemana = diasNombres[dateObj.getDay()];
      const mesNombre = mesesNombres[dateObj.getMonth()];
      const etiquetaFecha = `${parseInt(dayStr, 10)} ${mesNombre}`;
      const etiquetaCorta = `${diaSemana} ${parseInt(dayStr, 10)}`;
      const fechaCompleta = `${diasCompletos[dateObj.getDay()]} ${parseInt(dayStr, 10)} de ${mesNombre}`;

      // POS sales on this day
      const posDelDia = posSales.filter(v => v.fecha === fechaKey || v.fechaCompleta?.startsWith(fechaKey));
      const ventasMostrador = posDelDia.reduce((acc, v) => acc + (Number(v.total) || 0), 0);
      const posKg = posDelDia.reduce((acc, v) => acc + (Number(v.totalKgTortilla) || 0), 0);
      const posCobrado = posDelDia.filter(v => v.metodoPago !== 'CREDITO').reduce((acc, v) => acc + (Number(v.total) || 0), 0);

      // Reparto sales on this day
      const repartosDelDia = repartos.filter(r => r.fecha === fechaKey);
      const ventasReparto = repartosDelDia.reduce((acc, r) => acc + (Number(r.totalVentaPesos) || 0), 0);
      const repartoKg = repartosDelDia.reduce((acc, r) => acc + (Number(r.totalGeneralKg) || 0), 0);
      const repartoCobrado = repartosDelDia.reduce((acc, r) => acc + (Number(r.totalCobradoPesos) || 0), 0);

      const ventaTotal = ventasMostrador + ventasReparto;
      const cobradoTotal = posCobrado + repartoCobrado;
      const kgVendidos = posKg + repartoKg;

      // Produccion logs for this day
      const logsDelDia = produccionLogs.filter(p => p.fecha === fechaKey);
      let prodKg = 0;
      let sacos = 0;

      logsDelDia.forEach(p => {
        const kg = (Number(p.kgNormal) || 0) + (Number(p.kgMedios) || 0) + (Number(p.kilosTotales) || 0);
        prodKg += kg;
        sacos += (Number(p.sacosHarina) || 0);
      });

      // If no explicit production log was created on this date, we consider tortillas dispatched/produced
      const effectiveProduccionKg = prodKg > 0 ? prodKg : kgVendidos;

      return {
        fechaKey,
        diaSemana,
        etiquetaFecha,
        etiquetaCorta,
        fechaCompleta,
        ventasMostrador,
        ventasReparto,
        ventaTotal,
        cobradoTotal,
        produccionKg: effectiveProduccionKg,
        sacosHarina: sacos,
        kgVendidos,
        isPeakProduccion: false,
        isPeakVenta: false
      };
    });

    // Find peak production and peak sales
    let maxProd = 0;
    let maxVenta = 0;
    rawStats.forEach(s => {
      if (s.produccionKg > maxProd) maxProd = s.produccionKg;
      if (s.ventaTotal > maxVenta) maxVenta = s.ventaTotal;
    });

    return rawStats.map(s => ({
      ...s,
      isPeakProduccion: maxProd > 0 && s.produccionKg === maxProd,
      isPeakVenta: maxVenta > 0 && s.ventaTotal === maxVenta
    }));
  }, [repartos, posSales, produccionLogs]);

  // Aggregate highlights
  const summary = useMemo(() => {
    const totalVentaSemana = daysData.reduce((acc, d) => acc + d.ventaTotal, 0);
    const totalProdSemana = daysData.reduce((acc, d) => acc + d.produccionKg, 0);
    const promVentaDiaria = totalVentaSemana / 7;
    const promProdDiaria = totalProdSemana / 7;

    const peakProdDay = [...daysData].sort((a, b) => b.produccionKg - a.produccionKg)[0];
    const peakVentaDay = [...daysData].sort((a, b) => b.ventaTotal - a.ventaTotal)[0];

    return {
      totalVentaSemana,
      totalProdSemana,
      promVentaDiaria,
      promProdDiaria,
      peakProdDay,
      peakVentaDay
    };
  }, [daysData]);

  const selectedDay = useMemo(() => {
    if (!selectedDayKey) return null;
    return daysData.find(d => d.fechaKey === selectedDayKey) || null;
  }, [selectedDayKey, daysData]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
      
      {/* Header section with title and quick controls */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Ventas vs Producción (Últimos 7 días)
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                Semanal
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Comparativa de ingresos totales y detección de días con mayor producción
            </p>
          </div>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveView('ambos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeView === 'ambos'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Completo
          </button>
          <button
            type="button"
            onClick={() => setActiveView('ventas')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeView === 'ventas'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Ventas ($)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('produccion')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeView === 'produccion'
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Producción (Kg)
          </button>
        </div>
      </div>

      {/* KPI Cards: Peak Production Day & Peak Sales Day */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 sm:p-5 bg-slate-50/60 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800/80">
        
        {/* 1. DÍA DE MAYOR PRODUCCIÓN (Highlighted as requested) */}
        <div 
          onClick={() => summary.peakProdDay && setSelectedDayKey(summary.peakProdDay.fechaKey)}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
            summary.peakProdDay?.fechaKey === selectedDayKey
              ? 'bg-amber-100/70 dark:bg-amber-950/60 border-amber-400 dark:border-amber-700'
              : 'bg-white dark:bg-slate-900 border-amber-200/80 dark:border-amber-900/40 hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5 uppercase tracking-wide">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              Mayor Producción
            </span>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
              Récord 7d
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
                {summary.peakProdDay?.produccionKg.toFixed(1) || '0'} <span className="text-xs font-semibold text-slate-500">kg</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5">
                {summary.peakProdDay?.fechaCompleta || 'Sin datos'}
              </p>
            </div>
            {summary.peakProdDay && summary.peakProdDay.sacosHarina > 0 && (
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                {summary.peakProdDay.sacosHarina} sacos
              </span>
            )}
          </div>
        </div>

        {/* 2. DÍA DE MAYOR VENTA */}
        <div 
          onClick={() => summary.peakVentaDay && setSelectedDayKey(summary.peakVentaDay.fechaKey)}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
            summary.peakVentaDay?.fechaKey === selectedDayKey
              ? 'bg-blue-100/70 dark:bg-blue-950/60 border-blue-400 dark:border-blue-700'
              : 'bg-white dark:bg-slate-900 border-blue-200/80 dark:border-blue-900/40 hover:border-blue-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1.5 uppercase tracking-wide">
              <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
              Mayor Venta
            </span>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300">
              Pico $
            </span>
          </div>
          <div className="text-xl font-black text-blue-600 dark:text-blue-400 font-mono">
            ${summary.peakVentaDay?.ventaTotal.toFixed(2) || '0.00'}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5">
            {summary.peakVentaDay?.fechaCompleta || 'Sin datos'}
          </p>
        </div>

        {/* 3. TOTALES DE LA SEMANA */}
        <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
            Ventas Totales (7 Días)
          </span>
          <div className="text-xl font-black text-slate-900 dark:text-white font-mono mt-1.5">
            ${summary.totalVentaSemana.toFixed(2)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Promedio: <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">${summary.promVentaDiaria.toFixed(0)}/día</span>
          </p>
        </div>

        {/* 4. TOTAL PRODUCCIÓN SEMANAL */}
        <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
            Producción Total (7 Días)
          </span>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1.5">
            {summary.totalProdSemana.toFixed(1)} <span className="text-xs font-semibold text-slate-500">kg</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Promedio: <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">{summary.promProdDiaria.toFixed(1)} kg/día</span>
          </p>
        </div>
      </div>

      {/* Main interactive Recharts chart */}
      <div className="p-4 sm:p-5">
        <div className="h-64 sm:h-72 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={daysData}
              margin={{ top: 15, right: 15, left: -10, bottom: 0 }}
              onClick={(e: any) => {
                if (e && e.activePayload && e.activePayload.length > 0) {
                  const dayObj = e.activePayload[0].payload as DayStats;
                  setSelectedDayKey(dayObj.fechaKey);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} vertical={false} />
              
              <XAxis 
                dataKey="etiquetaCorta" 
                stroke="#64748b" 
                fontSize={11} 
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
              />

              {/* Left Y Axis for Sales in Currency ($) */}
              <YAxis 
                yAxisId="ventas" 
                orientation="left" 
                stroke="#3b82f6" 
                fontSize={11} 
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `$${val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}`}
                hide={activeView === 'produccion'}
              />

              {/* Right Y Axis for Production in Kilograms (Kg) */}
              <YAxis 
                yAxisId="produccion" 
                orientation="right" 
                stroke="#d97706" 
                fontSize={11} 
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `${val}kg`}
                hide={activeView === 'ventas'}
              />

              {/* Custom Tooltip */}
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as DayStats;
                    return (
                      <div className="bg-slate-900 text-white p-3.5 rounded-xl shadow-xl border border-slate-700 text-xs min-w-[210px] space-y-2">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <span className="font-bold text-slate-200">{data.fechaCompleta}</span>
                          {data.isPeakProduccion && (
                            <span className="bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded text-[10px] font-black flex items-center gap-1 border border-amber-500/40">
                              🏆 Mayor Prod
                            </span>
                          )}
                          {data.isPeakVenta && !data.isPeakProduccion && (
                            <span className="bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded text-[10px] font-black flex items-center gap-1 border border-blue-500/40">
                              💰 Mayor Venta
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between items-center text-blue-400 font-semibold">
                            <span>Venta Total:</span>
                            <span className="font-mono text-white font-bold">${data.ventaTotal.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between items-center text-slate-400 text-[11px] pl-2">
                            <span>· Mostrador POS:</span>
                            <span className="font-mono">${data.ventasMostrador.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between items-center text-slate-400 text-[11px] pl-2">
                            <span>· Rutas Reparto:</span>
                            <span className="font-mono">${data.ventasReparto.toFixed(2)}</span>
                          </div>
                        </div>

                        <div className="border-t border-slate-800 pt-1.5 space-y-1">
                          <div className="flex justify-between items-center text-amber-400 font-semibold">
                            <span>Producción:</span>
                            <span className="font-mono text-white font-bold">{data.produccionKg.toFixed(1)} kg</span>
                          </div>
                          {data.sacosHarina > 0 && (
                            <div className="flex justify-between items-center text-slate-400 text-[11px] pl-2">
                              <span>· Harina usada:</span>
                              <span className="font-mono">{data.sacosHarina} sacos</span>
                            </div>
                          )}
                          <div className="flex justify-between items-center text-slate-400 text-[11px] pl-2">
                            <span>· Despachado:</span>
                            <span className="font-mono">{data.kgVendidos.toFixed(1)} kg</span>
                          </div>
                        </div>

                        {data.produccionKg > 0 && data.ventaTotal > 0 && (
                          <div className="border-t border-slate-800 pt-1.5 text-[10px] text-slate-400 flex justify-between">
                            <span>Rendimiento venta:</span>
                            <span className="font-bold text-emerald-400 font-mono">
                              ${(data.ventaTotal / data.produccionKg).toFixed(2)} / kg
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />

              <Legend 
                verticalAlign="top" 
                align="right" 
                wrapperStyle={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 600 }} 
              />

              {/* Bar series for Total Sales ($) */}
              {(activeView === 'ambos' || activeView === 'ventas') && (
                <Bar
                  yAxisId="ventas"
                  dataKey="ventaTotal"
                  name="Ventas Totales ($)"
                  fill="#3b82f6"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                >
                  {daysData.map((entry) => (
                    <Cell
                      key={`bar-${entry.fechaKey}`}
                      fill={
                        entry.fechaKey === selectedDayKey
                          ? '#1d4ed8'
                          : entry.isPeakVenta
                          ? '#2563eb'
                          : '#60a5fa'
                      }
                    />
                  ))}
                </Bar>
              )}

              {/* Line series for Production (Kg) with glowing dots */}
              {(activeView === 'ambos' || activeView === 'produccion') && (
                <Line
                  yAxisId="produccion"
                  type="monotone"
                  dataKey="produccionKg"
                  name="Producción (Kg)"
                  stroke="#d97706"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#f59e0b', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 7, fill: '#b45309' }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Legend notes */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 px-1">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" /> Ventas ($ MXN)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Producción (Kg)
            </span>
          </div>
          <span className="hidden sm:inline italic text-[10px]">
            *Haz clic en un día o barra para inspeccionar el desglose
          </span>
        </div>
      </div>

      {/* Selected Day Detailed Breakdown (if clicked or peak selected) */}
      {selectedDay && (
        <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-500" />
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Detalle del {selectedDay.fechaCompleta}
              </h4>
              {selectedDay.isPeakProduccion && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                  🏆 Día de Mayor Producción
                </span>
              )}
              {selectedDay.isPeakVenta && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-700">
                  💰 Día de Mayor Venta
                </span>
              )}
            </div>
            <button
              onClick={() => setSelectedDayKey(null)}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              Cerrar detalle
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <span className="text-slate-400 text-[11px]">Venta Mostrador (POS)</span>
              <p className="font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                ${selectedDay.ventasMostrador.toFixed(2)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <span className="text-slate-400 text-[11px]">Venta Reparto</span>
              <p className="font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                ${selectedDay.ventasReparto.toFixed(2)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <span className="text-slate-400 text-[11px]">Producción Registrada</span>
              <p className="font-bold text-amber-600 dark:text-amber-400 font-mono mt-0.5">
                {selectedDay.produccionKg.toFixed(1)} kg
                {selectedDay.sacosHarina > 0 && <span className="text-[10px] font-normal text-slate-500 ml-1">({selectedDay.sacosHarina} sacos)</span>}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <span className="text-slate-400 text-[11px]">Cobrado en Efectivo</span>
              <p className="font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                ${selectedDay.cobradoTotal.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 7-day chronological mini-table cards */}
      <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Comparativa Diaria (Cronológica)
          </h4>
          <span className="text-[11px] text-slate-400">
            Días con corona 🏆 señalan el pico de producción
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
          {daysData.map(day => {
            const isSelected = day.fechaKey === selectedDayKey;
            return (
              <button
                key={day.fechaKey}
                type="button"
                onClick={() => setSelectedDayKey(isSelected ? null : day.fechaKey)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  day.isPeakProduccion
                    ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/60 shadow-xs'
                    : isSelected
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-400 dark:border-blue-700'
                    : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {day.diaSemana}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {day.etiquetaFecha.split(' ')[0]}
                  </span>
                </div>

                <div className="my-2 space-y-1 w-full">
                  <div>
                    <span className="text-[9px] text-slate-400 block leading-tight">Venta:</span>
                    <span className="text-xs font-black text-slate-900 dark:text-white font-mono leading-tight">
                      ${day.ventaTotal >= 1000 ? `${(day.ventaTotal / 1000).toFixed(1)}k` : day.ventaTotal.toFixed(0)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[9px] text-amber-600/80 dark:text-amber-400/80 block leading-tight">Prod:</span>
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400 font-mono leading-tight">
                      {day.produccionKg.toFixed(0)} kg
                    </span>
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between w-full">
                  {day.isPeakProduccion ? (
                    <span className="text-[9px] font-black text-amber-700 dark:text-amber-300 flex items-center gap-0.5">
                      🏆 Pico
                    </span>
                  ) : day.isPeakVenta ? (
                    <span className="text-[9px] font-black text-blue-600 dark:text-blue-400 flex items-center gap-0.5">
                      💰 Récord
                    </span>
                  ) : (
                    <span className="text-[9px] text-slate-400">Normal</span>
                  )}
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Quick jump buttons */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Los datos combinan automáticamente las ventas del mostrador (POS) y las rutas de reparto.</span>
          </div>

          <div className="flex items-center gap-2">
            {onNavigateToProduccion && (
              <button
                type="button"
                onClick={onNavigateToProduccion}
                className="text-xs font-bold text-amber-600 hover:text-amber-700 dark:text-amber-400 flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                Registrar Producción
              </button>
            )}
            {onNavigateToPOS && (
              <button
                type="button"
                onClick={onNavigateToPOS}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1 hover:underline cursor-pointer ml-3"
              >
                <DollarSign className="w-3.5 h-3.5" />
                Ver Ventas Mostrador
              </button>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
