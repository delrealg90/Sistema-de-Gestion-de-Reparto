/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { RepartoDia, ConfigGeneral } from '../types';
import { calcularTotalesFila } from '../utils/storage';
import { 
  Calendar, 
  ChevronRight, 
  Printer, 
  Search, 
  ArrowLeft,
  User, 
  Map, 
  MessageSquare,
  TrendingUp,
  FileSpreadsheet,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface HistoryViewerProps {
  repartos: RepartoDia[];
  config: ConfigGeneral;
  onEliminarReparto?: (id: string) => void;
}

export default function HistoryViewer({ repartos, config, onEliminarReparto }: HistoryViewerProps) {
  const [repartoSeleccionado, setRepartoSeleccionado] = useState<RepartoDia | null>(null);
  const [filtroFecha, setFiltroFecha] = useState('');
  const [filtroRepartidor, setFiltroRepartidor] = useState('');
  const [verEstadisticas, setVerEstadisticas] = useState(false);
  const [repartoAEliminar, setRepartoAEliminar] = useState<RepartoDia | null>(null);

  // Calcular estadísticas de consumo por tienda
  const estadisticasTiendas = useMemo(() => {
    const tiendaMap: Record<string, { name: string; totalKg: number; totalVenta: number; visitas: number }> = {};
    
    repartos.forEach(reparto => {
      reparto.filas.forEach(fila => {
        const id = fila.tiendaId || fila.tiendaNombre;
        if (!tiendaMap[id]) {
          tiendaMap[id] = {
            name: fila.tiendaNombre,
            totalKg: 0,
            totalVenta: 0,
            visitas: 0
          };
        }
        
        const { kgNetos, totalVenta } = calcularTotalesFila(
          fila, 
          config?.precioFrijolDefault ?? 0, 
          config?.precioTotoposDefault ?? 30, 
          config?.precioSalsasDefault ?? 20
        );

        tiendaMap[id].totalKg += kgNetos;
        tiendaMap[id].totalVenta += totalVenta;
        tiendaMap[id].visitas += 1;
      });
    });

    return Object.values(tiendaMap)
      .sort((a, b) => b.totalKg - a.totalKg);
  }, [repartos, config]);

  // Tomar las top 8 tiendas para el gráfico de barras
  const topTiendasChart = useMemo(() => {
    return estadisticasTiendas.slice(0, 8);
  }, [estadisticasTiendas]);

  // Otras métricas rápidas calculadas
  const metricasGenerales = useMemo(() => {
    let totalKgGlobal = 0;
    let totalVentasGlobal = 0;
    
    repartos.forEach(r => {
      totalKgGlobal += r.totalGeneralKg ?? 0;
      totalVentasGlobal += r.totalVentaPesos ?? 0;
    });

    const promedioKgPorReparto = repartos.length > 0 ? (totalKgGlobal / repartos.length) : 0;
    const clienteEstrella = estadisticasTiendas[0] ?? null;

    return {
      totalKgGlobal,
      totalVentasGlobal,
      promedioKgPorReparto,
      clienteEstrella
    };
  }, [repartos, estadisticasTiendas]);

  // Handle Export to CSV (Excel compatible)
  const exportarAExcel = (reparto: RepartoDia) => {
    let csvContent = `\uFEFF`; // UTF-8 BOM for Excel Spanish compatibility
    csvContent += `SISTEMA DE REPARTO DE TORTILLAS\n`;
    csvContent += `Hoja de Reparto: ${reparto.fecha}\n`;
    csvContent += `Ruta: ${reparto.ruta}\n`;
    csvContent += `Repartidor: ${reparto.repartidor}\n\n`;
    
    csvContent += `Cliente,Kg Mañana,Kg Tarde,½ Kg (Pqts),Cambios (Kg),Frijol (Pz),Totopos (Pz),Salsa (Pz),Otros (Pesos),Total Kg,Venta ($),Cobrado ($),Deuda ($),Estado\n`;
    
    reparto.filas.forEach(f => {
      const { kgNetos, totalVenta, deudor, estado } = calcularTotalesFila(
        f, 
        config.precioFrijolDefault,
        config.precioTotoposDefault,
        config.precioSalsasDefault
      );

      const nombreEscapado = f.tiendaNombre.replace(/"/g, '""');
      csvContent += `"${nombreEscapado}",${f.kgManana},${f.kgTarde},${f.mediosKilos || 0},${f.cambios},${f.frijol},${f.totopos || 0},${f.salsas || 0},${f.otros},${kgNetos},${totalVenta.toFixed(2)},${f.pago.toFixed(2)},${deudor.toFixed(2)},${estado}\n`;
    });

    csvContent += `\n`;
    csvContent += `TOTALES,,,,,,,,,${reparto.totalGeneralKg},${reparto.totalVentaPesos.toFixed(2)},${reparto.totalCobradoPesos.toFixed(2)},${reparto.totalDeudaPesos.toFixed(2)},\n`;
    csvContent += `Observaciones: "${reparto.observaciones.replace(/"/g, '""')}"\n`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `reparto_${reparto.fecha}_${reparto.ruta.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const imprimirReparto = () => {
    window.print();
  };

  const sortedRepartos = [...repartos].sort((a, b) => b.fecha.localeCompare(a.fecha));

  const filteredRepartos = sortedRepartos.filter(r => {
    const matchFecha = r.fecha.includes(filtroFecha);
    const matchRepartidor = r.repartidor.toLowerCase().includes(filtroRepartidor.toLowerCase());
    return matchFecha && matchRepartidor;
  });

  return (
    <div className="space-y-6 pb-24">
      
      {/* 1. LIST VIEW OF ALL REPARTOS */}
      {!repartoSeleccionado ? (
        <div className="space-y-4">
          
          {/* HEADER AND QUICK METRICS */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 shadow-xs space-y-4 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Historial de Repartos</h2>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">Consulta e imprime las hojas de reparto cerradas de días anteriores</p>
              </div>
              {repartos.length > 0 && (
                <button
                  onClick={() => setVerEstadisticas(!verEstadisticas)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    verEstadisticas 
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50' 
                      : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  {verEstadisticas ? 'Ocultar Estadísticas' : 'Ver Estadísticas Rápidas'}
                </button>
              )}
            </div>

            {/* FILTERS SECTION */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-gray-400 dark:text-slate-500">
                  <Calendar className="w-4 h-4" />
                </span>
                <input 
                  type="text"
                  placeholder="Filtrar por fecha (AAAA-MM-DD)..."
                  value={filtroFecha}
                  onChange={(e) => setFiltroFecha(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-slate-800/80 border border-gray-200/80 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-3 text-gray-400 dark:text-slate-500">
                  <User className="w-4 h-4" />
                </span>
                <input 
                  type="text"
                  placeholder="Filtrar por repartidor..."
                  value={filtroRepartidor}
                  onChange={(e) => setFiltroRepartidor(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-slate-800/80 border border-gray-200/80 dark:border-slate-700 text-gray-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
          </div>

          {/* QUICK STATS PANEL (COLLAPSIBLE) */}
          <AnimatePresence>
            {verEstadisticas && repartos.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0, scale: 0.98 }}
                animate={{ opacity: 1, height: 'auto', scale: 1 }}
                exit={{ opacity: 0, height: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 shadow-sm space-y-5 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-lg">
                      <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">Estadísticas Rápidas de Consumo</h3>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400">Métricas acumuladas e historial de consumo por cliente</p>
                    </div>
                  </div>

                  {/* METRIC MINI-CARDS */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    
                    {/* CARD 1: CLIENTE ESTRELLA */}
                    <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100/70 dark:border-slate-700/60 rounded-xl p-3.5 flex flex-col justify-between">
                      <span className="text-[10px] font-extrabold text-gray-400 dark:text-slate-500 uppercase tracking-wider">Cliente de Mayor Consumo</span>
                      <div className="mt-2">
                        <div className="text-sm font-bold text-gray-900 dark:text-white truncate">
                          {metricasGenerales.clienteEstrella ? metricasGenerales.clienteEstrella.name : '—'}
                        </div>
                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {metricasGenerales.clienteEstrella ? `${metricasGenerales.clienteEstrella.totalKg.toFixed(1)} kg totales` : '0 kg'}
                        </div>
                      </div>
                    </div>

                    {/* CARD 2: CONSUMO PROMEDIO */}
                    <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100/70 dark:border-slate-700/60 rounded-xl p-3.5 flex flex-col justify-between">
                      <span className="text-[10px] font-extrabold text-gray-400 dark:text-slate-500 uppercase tracking-wider">Promedio Diario de Reparto</span>
                      <div className="mt-2">
                        <div className="text-sm font-black text-gray-950 dark:text-white font-mono">
                          {metricasGenerales.promedioKgPorReparto.toFixed(1)} kg
                        </div>
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                          Por jornada de entrega
                        </div>
                      </div>
                    </div>

                    {/* CARD 3: TOTAL ACUMULADO */}
                    <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100/70 dark:border-slate-700/60 rounded-xl p-3.5 flex flex-col justify-between">
                      <span className="text-[10px] font-extrabold text-gray-400 dark:text-slate-500 uppercase tracking-wider">Volumen Total Surtido</span>
                      <div className="mt-2">
                        <div className="text-sm font-black text-gray-950 dark:text-white font-mono">
                          {metricasGenerales.totalKgGlobal.toFixed(1)} kg
                        </div>
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                          En {repartos.length} repartos cerrados
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* BAR CHART GRAPHIC CONTAINER */}
                  <div className="pt-2">
                    <h4 className="text-xs font-extrabold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-3">Ranking de Consumo Histórico (Top Tiendas)</h4>
                    {topTiendasChart.length > 0 ? (
                      <div className="h-[280px] w-full bg-slate-50/50 dark:bg-slate-800/40 border border-slate-100/50 dark:border-slate-700/50 rounded-xl p-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={topTiendasChart}
                            layout="vertical"
                            margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#cbd5e1" opacity={0.3} />
                            <XAxis 
                              type="number" 
                              stroke="#94a3b8" 
                              fontSize={10} 
                              fontWeight={500} 
                              tickLine={false}
                              axisLine={false}
                              tickFormatter={(val) => `${val} kg`}
                            />
                            <YAxis 
                              dataKey="name" 
                              type="category" 
                              stroke="#94a3b8" 
                              fontSize={10} 
                              fontWeight={600}
                              tickLine={false}
                              axisLine={false}
                              width={120}
                              tickFormatter={(name) => name.length > 18 ? `${name.substring(0, 16)}...` : name}
                            />
                            <Tooltip
                              formatter={(value) => [`${Number(value).toFixed(1)} kg`, 'Consumo Acumulado']}
                              contentStyle={{ 
                                backgroundColor: '#0f172a', 
                                borderRadius: '12px', 
                                border: '1px solid #334155', 
                                padding: '10px',
                                color: '#ffffff'
                              }}
                              labelStyle={{ fontWeight: 700, color: '#f8fafc', fontSize: '11px', marginBottom: '4px' }}
                              itemStyle={{ fontSize: '11px', color: '#34d399', fontWeight: 600 }}
                            />
                            <Bar 
                              dataKey="totalKg" 
                              fill="#10b981" 
                              radius={[0, 6, 6, 0]}
                              barSize={18}
                            >
                              {topTiendasChart.map((entry, index) => (
                                <Cell 
                                  key={`cell-${index}`} 
                                  fill={index === 0 ? '#059669' : index === 1 ? '#10b981' : index === 2 ? '#34d399' : '#6ee7b7'} 
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="h-[200px] flex items-center justify-center bg-slate-50 dark:bg-slate-800 rounded-xl text-center text-xs text-slate-400 font-medium border border-slate-100 dark:border-slate-700">
                        No hay suficiente información registrada para generar el ranking de consumo.
                      </div>
                    )}
                  </div>

                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* HISTORICAL DAY CARDS */}
          <div className="space-y-3" id="lista-historial">
            {filteredRepartos.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-8 text-center text-gray-400 dark:text-slate-500 text-xs font-medium">
                No se encontraron repartos archivados con los filtros ingresados.
              </div>
            ) : (
              filteredRepartos.map((reparto) => (
                <motion.div
                  key={reparto.id}
                  onClick={() => setRepartoSeleccionado(reparto)}
                  className="bg-white dark:bg-slate-900 hover:border-gray-300 dark:hover:border-slate-700 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs cursor-pointer transition-all duration-150 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 group"
                  whileHover={{ y: -2 }}
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        {reparto.fecha}
                      </span>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-0.5 rounded-full font-bold">
                        {reparto.ruta}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-slate-400 font-medium">
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" />
                        Repartidor: <strong className="text-gray-700 dark:text-slate-300">{reparto.repartidor}</strong>
                      </span>
                      <span>|</span>
                      <span>{reparto.filas.length} tiendas</span>
                    </div>
                  </div>

                  {/* SUMMARY COLUMNS IN HISTORY BLOCK */}
                  <div className="flex gap-4 self-end md:self-auto shrink-0 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-gray-50 dark:border-slate-800 items-center">
                    <div className="text-right">
                      <div className="text-sm font-black text-gray-900 dark:text-white font-mono">${reparto.totalVentaPesos.toFixed(2)}</div>
                      <div className="text-[9px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">Total Venta</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">${reparto.totalCobradoPesos.toFixed(2)}</div>
                      <div className="text-[9px] font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-wider">Cobrado</div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-black font-mono ${reparto.totalDeudaPesos > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-gray-400 dark:text-slate-500'}`}>
                        ${reparto.totalDeudaPesos.toFixed(2)}
                      </div>
                      <div className="text-[9px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">Pendiente</div>
                    </div>
                    
                    {onEliminarReparto && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRepartoAEliminar(reparto);
                        }}
                        title="Eliminar este reparto"
                        className="p-2 text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}

                    <div className="flex items-center pl-1 text-gray-300 dark:text-slate-600 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors hidden md:block">
                      <ChevronRight className="w-5 h-5" />
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* 2. DETAILED SHEET VIEW OF PREVIOUS DAY (PRINT PREPARED) */
        <div className="space-y-4">
          
          {/* BACK BUTTON AND EXPORTS */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs print:hidden">
            <button
              onClick={() => setRepartoSeleccionado(null)}
              className="bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Regresar al Historial
            </button>

            <div className="flex gap-2 items-center">
              {onEliminarReparto && (
                <button
                  type="button"
                  onClick={() => setRepartoAEliminar(repartoSeleccionado)}
                  className="bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-bold py-2.5 px-3.5 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-rose-200/50 dark:border-rose-900/50"
                >
                  <Trash2 className="w-4 h-4" /> Eliminar Reparto
                </button>
              )}

              <button
                onClick={() => exportarAExcel(repartoSeleccionado)}
                className="bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-blue-200/50 dark:border-blue-900/50"
              >
                <FileSpreadsheet className="w-4 h-4" /> Exportar Excel
              </button>
              
              <button
                onClick={imprimirReparto}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Imprimir / PDF
              </button>
            </div>
          </div>

          {/* THE DELICATE WORK SHEET LEDGER (PRINT OPTIMIZED) */}
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-5 sm:p-8 shadow-xs space-y-6 print:shadow-none print:border-none print:p-0 transition-colors" id="hoja-reparto-impresion">
            
            {/* Header of print */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-6 border-b border-gray-100 dark:border-slate-800">
              <div>
                <span className="text-[10px] sm:text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest leading-none">{config.nombreTortilleria}</span>
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight mt-1">Hoja de Reparto Cerrada</h1>
                
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] sm:text-xs text-gray-500 dark:text-slate-400 font-medium mt-2">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" /> {repartoSeleccionado.fecha}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Map className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" /> {repartoSeleccionado.ruta}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" /> {repartoSeleccionado.repartidor}
                  </span>
                </div>
              </div>

              {/* Day total overview right */}
              <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl p-4 grid grid-cols-2 gap-4 divide-x divide-gray-200 dark:divide-slate-700 w-full sm:w-auto min-w-[240px] print:bg-white print:border print:border-gray-200">
                <div className="text-right pr-4">
                  <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono leading-none">${repartoSeleccionado.totalVentaPesos.toFixed(2)}</div>
                  <div className="text-[9px] font-extrabold text-gray-400 dark:text-slate-400 uppercase tracking-wider mt-1.5">Venta Total</div>
                </div>
                <div className="text-right pl-4">
                  <div className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-400 font-mono leading-none">${repartoSeleccionado.totalCobradoPesos.toFixed(2)}</div>
                  <div className="text-[9px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mt-1.5">Monto Cobrado</div>
                </div>
              </div>
            </div>

            {/* Main Ledger Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/50 print:bg-white text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 px-3">Cliente</th>
                    <th className="py-2.5 px-2 text-center">Mañana</th>
                    <th className="py-2.5 px-2 text-center">Tarde</th>
                    <th className="py-2.5 px-2 text-center text-emerald-600 dark:text-emerald-400">½ Kg</th>
                    <th className="py-2.5 px-2 text-center text-rose-600 dark:text-rose-400">Cambios</th>
                    <th className="py-2.5 px-2 text-center">Frijol</th>
                    <th className="py-2.5 px-2 text-center text-orange-600 dark:text-orange-400">Totop.</th>
                    <th className="py-2.5 px-2 text-center text-red-600 dark:text-red-400">Salsa</th>
                    <th className="py-2.5 px-2 text-center">Otros</th>
                    <th className="py-2.5 px-2 text-center">Kg Neto</th>
                    <th className="py-2.5 px-2 text-right">Venta ($)</th>
                    <th className="py-2.5 px-2 text-right text-emerald-700 dark:text-emerald-400">Cobrado ($)</th>
                    <th className="py-2.5 px-3 text-right">Deuda ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {repartoSeleccionado.filas.map((fila) => {
                    const { kgNetos, totalVenta, deudor } = calcularTotalesFila(
                      fila, 
                      config.precioFrijolDefault,
                      config.precioTotoposDefault,
                      config.precioSalsasDefault
                    );
                    
                    return (
                      <tr key={fila.tiendaId} className="hover:bg-gray-50/30 dark:hover:bg-slate-800/30">
                        <td className="py-3 px-3 font-semibold text-gray-900 dark:text-white">{fila.tiendaNombre}</td>
                        <td className="py-3 px-2 text-center font-mono">{fila.kgManana > 0 ? `${fila.kgManana} kg` : '—'}</td>
                        <td className="py-3 px-2 text-center font-mono">{fila.kgTarde > 0 ? `${fila.kgTarde} kg` : '—'}</td>
                        <td className="py-3 px-2 text-center font-mono text-emerald-600 dark:text-emerald-400">{fila.mediosKilos && fila.mediosKilos > 0 ? `${fila.mediosKilos} pq` : '—'}</td>
                        <td className="py-3 px-2 text-center font-mono text-rose-600 dark:text-rose-400">{fila.cambios > 0 ? `${fila.cambios} kg` : '—'}</td>
                        <td className="py-3 px-2 text-center font-mono">
                          {fila.frijol > 0 || (fila.mermaFrijol && fila.mermaFrijol > 0) ? (
                            <div className="flex flex-col items-center justify-center">
                              {fila.frijol > 0 && <span className="text-amber-800 dark:text-amber-300 font-bold">{fila.frijol} pz</span>}
                              {fila.mermaFrijol && fila.mermaFrijol > 0 ? (
                                <span className="text-[9px] text-rose-600 dark:text-rose-400 font-bold bg-rose-50 dark:bg-rose-950/40 px-1 rounded mt-0.5">
                                  -{fila.mermaFrijol} dev
                                </span>
                              ) : null}
                            </div>
                          ) : '—'}
                        </td>
                        <td className="py-3 px-2 text-center font-mono text-orange-600 dark:text-orange-400">{fila.totopos && fila.totopos > 0 ? `${fila.totopos} pz` : '—'}</td>
                        <td className="py-3 px-2 text-center font-mono text-red-600 dark:text-red-400">{fila.salsas && fila.salsas > 0 ? `${fila.salsas} pz` : '—'}</td>
                        <td className="py-3 px-2 text-center font-mono">{fila.otros > 0 ? `$${fila.otros}` : '—'}</td>
                        <td className="py-3 px-2 text-center font-mono font-bold text-gray-900 dark:text-white bg-gray-50/20 dark:bg-slate-800/20">{kgNetos > 0 ? `${kgNetos} kg` : '0 kg'}</td>
                        <td className="py-3 px-2 text-right font-mono font-bold">${totalVenta.toFixed(2)}</td>
                        <td className="py-3 px-2 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">${fila.pago.toFixed(2)}</td>
                        <td className={`py-3 px-3 text-right font-mono font-bold ${deudor > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-gray-400 dark:text-slate-500'}`}>
                          ${deudor.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-bold text-gray-900 dark:text-white font-mono">
                    <td className="py-3 px-3 text-left uppercase text-[10px]">TOTALES</td>
                    <td colSpan={8}></td>
                    <td className="py-3 px-2 text-center">{repartoSeleccionado.totalGeneralKg} kg</td>
                    <td className="py-3 px-2 text-right">${repartoSeleccionado.totalVentaPesos.toFixed(2)}</td>
                    <td className="py-3 px-2 text-right text-emerald-700 dark:text-emerald-400">${repartoSeleccionado.totalCobradoPesos.toFixed(2)}</td>
                    <td className={`py-3 px-3 text-right ${repartoSeleccionado.totalDeudaPesos > 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                      ${repartoSeleccionado.totalDeudaPesos.toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Observations footer block */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-2 mt-6 print:bg-white print:border print:border-gray-100">
              <h3 className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                Bitácora de Observaciones del Reparto
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed italic">
                {repartoSeleccionado.observaciones ? `"${repartoSeleccionado.observaciones}"` : "Sin observaciones registradas para esta jornada."}
              </p>
            </div>

            {/* Official signature block for print */}
            <div className="hidden print:flex justify-between items-center pt-16 text-center text-xs text-gray-500">
              <div className="w-48 border-t border-gray-400 pt-1.5 mx-auto">
                Firma Repartidor
              </div>
              <div className="w-48 border-t border-gray-400 pt-1.5 mx-auto">
                Firma Administrador
              </div>
            </div>

          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: DELETE REPARTO */}
      <AnimatePresence>
        {repartoAEliminar && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setRepartoAEliminar(null)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/50 p-6 max-w-md w-full space-y-4 shadow-xl"
            >
              <div className="flex items-start gap-3">
                <div className="p-3 bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 rounded-2xl shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-rose-900 dark:text-rose-300 text-base">
                    ¿Eliminar esta Hoja de Reparto?
                  </h3>
                  <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">
                    Se borrará el registro del <strong>{repartoAEliminar.fecha}</strong> ({repartoAEliminar.ruta} - {repartoAEliminar.repartidor}) de forma permanente.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl text-xs space-y-1 text-slate-600 dark:text-slate-300">
                <div>Total Venta: <strong className="text-slate-900 dark:text-white font-mono">${repartoAEliminar.totalVentaPesos.toFixed(2)}</strong></div>
                <div>Monto Cobrado: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">${repartoAEliminar.totalCobradoPesos.toFixed(2)}</strong></div>
                <div>Tiendas incluidas: <strong>{repartoAEliminar.filas.length}</strong></div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRepartoAEliminar(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = repartoAEliminar.id;
                    if (onEliminarReparto) {
                      onEliminarReparto(id);
                    }
                    if (repartoSeleccionado && repartoSeleccionado.id === id) {
                      setRepartoSeleccionado(null);
                    }
                    setRepartoAEliminar(null);
                  }}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Sí, Eliminar Reparto
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
