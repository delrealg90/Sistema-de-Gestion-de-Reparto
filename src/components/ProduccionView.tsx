/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Layers, 
  Plus, 
  Trash2, 
  Zap, 
  TrendingUp, 
  Package, 
  Calculator,
  Smile,
  ShieldCheck,
  Save,
  CheckCircle2,
  Info,
  AlertTriangle,
  AlertOctagon,
  ShoppingBag,
  Sliders,
  ArrowRight,
  TrendingDown
} from 'lucide-react';
import { ConfigGeneral, UserAccount } from '../types';
import { getScopedKey } from '../utils/storage';

interface ProduccionRegistro {
  id: string;
  fecha: string;
  operador: string;
  kgNormal: number;
  kgMedios: number;
  sacosHarina: number;
  gasLiters: number;
  totoposPz: number;
  salsasPz: number;
  observaciones: string;
}

interface ProduccionViewProps {
  user: UserAccount | null;
  config?: ConfigGeneral;
  isOnline: boolean;
  onNavigateToPurchases?: () => void;
}

export default function ProduccionView({ user, config, isOnline, onNavigateToPurchases }: ProduccionViewProps) {
  const [registros, setRegistros] = useState<ProduccionRegistro[]>([]);
  
  // Form state
  const [kgNormal, setKgNormal] = useState('');
  const [kgMedios, setKgMedios] = useState('');
  const [sacosHarina, setSacosHarina] = useState('');
  const [gasLiters, setGasLiters] = useState('');
  const [totoposPz, setTotoposPz] = useState('');
  const [salsasPz, setSalsasPz] = useState('');
  const [observaciones, setObservaciones] = useState('');

  // Initial / Base warehouse stock state (stored in localStorage)
  const [baseStockHarina, setBaseStockHarina] = useState<number>(() => {
    const key = getScopedKey('t_control_stock_base_harina', user?.tenantId);
    const saved = localStorage.getItem(key);
    return saved !== null ? Number(saved) : 25; // Default 25 sacos if not set
  });
  const [baseStockGas, setBaseStockGas] = useState<number>(() => {
    const key = getScopedKey('t_control_stock_base_gas', user?.tenantId);
    const saved = localStorage.getItem(key);
    return saved !== null ? Number(saved) : 400; // Default 400 liters if not set
  });
  const [showAdjustStockModal, setShowAdjustStockModal] = useState(false);
  const [tempStockHarina, setTempStockHarina] = useState(baseStockHarina.toString());
  const [tempStockGas, setTempStockGas] = useState(baseStockGas.toString());

  const [notif, setNotif] = useState<string | null>(null);

  useEffect(() => {
    const key = getScopedKey('t_control_produccion_log', user?.tenantId);
    const saved = localStorage.getItem(key);
    if (saved) {
      setRegistros(JSON.parse(saved));
    } else {
      setRegistros([]);
    }
  }, [user?.tenantId]);

  // Compute purchases of flour and gas from Compras log
  const [comprasHarina, setComprasHarina] = useState(0);
  const [comprasGas, setComprasGas] = useState(0);

  useEffect(() => {
    try {
      const key = getScopedKey('t_control_compras', user?.tenantId);
      const rawCompras = localStorage.getItem(key);
      if (rawCompras) {
        const parsed = JSON.parse(rawCompras);
        let hTotal = 0;
        let gTotal = 0;
        parsed.forEach((c: any) => {
          const prodLower = (c.producto || '').toLowerCase();
          if (prodLower.includes('harina') || prodLower.includes('maiz') || prodLower.includes('maíz')) {
            hTotal += Number(c.cantidad || 0);
          } else if (prodLower.includes('gas') || prodLower.includes('lp') || prodLower.includes('litro')) {
            gTotal += Number(c.cantidad || 0);
          }
        });
        setComprasHarina(hTotal);
        setComprasGas(gTotal);
      }
    } catch (e) {
      console.warn('Error reading purchases for inventory:', e);
    }
  }, [registros]);

  const handleAgregarRegistro = (e: React.FormEvent) => {
    e.preventDefault();
    setNotif(null);

    const kNorm = parseFloat(kgNormal) || 0;
    const kMed = parseFloat(kgMedios) || 0;
    const sacos = parseFloat(sacosHarina) || 0;
    const gas = parseFloat(gasLiters) || 0;
    const toto = parseInt(totoposPz) || 0;
    const sals = parseInt(salsasPz) || 0;

    if (kNorm <= 0 && sacos <= 0) {
      alert('Por favor registra al menos la cantidad de Tortilla producida o Harina utilizada.');
      return;
    }

    const nuevo: ProduccionRegistro = {
      id: Date.now().toString(),
      fecha: new Date().toISOString().split('T')[0],
      operador: user?.nombre || 'Operador Local',
      kgNormal: kNorm,
      kgMedios: kMed,
      sacosHarina: sacos,
      gasLiters: gas,
      totoposPz: toto,
      salsasPz: sals,
      observaciones: observaciones.trim()
    };

    const nuevos = [nuevo, ...registros];
    setRegistros(nuevos);
    const key = getScopedKey('t_control_produccion_log', user?.tenantId);
    localStorage.setItem(key, JSON.stringify(nuevos));

    // Reset form
    setKgNormal('');
    setKgMedios('');
    setSacosHarina('');
    setGasLiters('');
    setTotoposPz('');
    setSalsasPz('');
    setObservaciones('');

    setNotif('¡Registro de producción del día guardado con éxito!');
    setTimeout(() => setNotif(null), 4000);
  };

  const handleEliminarRegistro = (id: string) => {
    if (confirm('¿Eliminar este registro de producción?')) {
      const filtrados = registros.filter(r => r.id !== id);
      setRegistros(filtrados);
      const key = getScopedKey('t_control_produccion_log', user?.tenantId);
      localStorage.setItem(key, JSON.stringify(filtrados));
    }
  };

  const handleSaveAdjustStock = (e: React.FormEvent) => {
    e.preventDefault();
    const h = parseFloat(tempStockHarina) || 0;
    const g = parseFloat(tempStockGas) || 0;
    setBaseStockHarina(h);
    setBaseStockGas(g);
    const keyH = getScopedKey('t_control_stock_base_harina', user?.tenantId);
    const keyG = getScopedKey('t_control_stock_base_gas', user?.tenantId);
    localStorage.setItem(keyH, h.toString());
    localStorage.setItem(keyG, g.toString());
    setShowAdjustStockModal(false);
    setNotif('¡Inventario base actualizado correctamente!');
    setTimeout(() => setNotif(null), 3500);
  };

  // Compute stats of today / latest logs
  const totalKgProd = registros.reduce((acc, curr) => acc + curr.kgNormal + (curr.kgMedios * 0.5), 0);
  const totalSacosConsumidos = registros.reduce((acc, curr) => acc + curr.sacosHarina, 0);
  const totalGasConsumido = registros.reduce((acc, curr) => acc + curr.gasLiters, 0);

  // Yield formula: kilograms of tortillas produced per sack of flour
  const efficiencyYield = totalSacosConsumidos > 0 ? (totalKgProd / totalSacosConsumidos) : 0;

  // Inventory thresholds defined in config (with sensible defaults)
  const umbralHarina = config?.umbralMinimoHarinaSacos ?? 10;
  const umbralGas = config?.umbralMinimoGasLitros ?? 150;

  // Projected remaining inventory: (Base Stock + Purchases) - Consumed in production
  const stockProyectadoHarina = Math.max(0, (baseStockHarina + comprasHarina) - totalSacosConsumidos);
  const stockProyectadoGas = Math.max(0, (baseStockGas + comprasGas) - totalGasConsumido);

  // Average daily consumption to estimate remaining days
  const avgSacosDia = registros.length > 0 ? Math.max(1, totalSacosConsumidos / Math.max(1, registros.length)) : 4;
  const avgGasDia = registros.length > 0 ? Math.max(10, totalGasConsumido / Math.max(1, registros.length)) : 50;

  const diasHarinaRestantes = Math.floor(stockProyectadoHarina / avgSacosDia);
  const diasGasRestantes = Math.floor(stockProyectadoGas / avgGasDia);

  // Alert triggers
  const alertaHarinaBaja = stockProyectadoHarina <= umbralHarina;
  const alertaGasBajo = stockProyectadoGas <= umbralGas;
  const hayAlertasInsumos = alertaHarinaBaja || alertaGasBajo;

  return (
    <div className="space-y-6">
      
      {/* Title Header with Stock Adjustment button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
            🏭 Control de Producción y Fábrica
          </h2>
          <p className="text-xs text-slate-500 font-medium font-mono">
            Bitácora de manufactura, molienda y monitoreo de inventario de insumos
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTempStockHarina(stockProyectadoHarina.toString());
            setTempStockGas(stockProyectadoGas.toString());
            setShowAdjustStockModal(true);
          }}
          className="self-start sm:self-auto py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700 shadow-xs"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Ajustar Stock de Almacén</span>
        </button>
      </div>

      {/* VISUAL CRITICAL INVENTORY ALERTS */}
      {hayAlertasInsumos && (
        <div className="space-y-3">
          {alertaHarinaBaja && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-500/40 dark:border-rose-600/50 rounded-2xl p-4 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-pulse">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 bg-rose-600 text-white rounded-xl shadow-xs shrink-0 mt-0.5 sm:mt-0">
                  <AlertOctagon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider bg-rose-200 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 px-2 py-0.5 rounded-md">
                      ⚠️ Alerta Crítica de Insumo
                    </span>
                    <span className="text-xs font-extrabold text-rose-950 dark:text-rose-100">
                      Inventario Bajo de Harina
                    </span>
                  </div>
                  <p className="text-xs text-rose-800 dark:text-rose-300 mt-1 font-medium leading-relaxed">
                    Stock actual proyectado: <strong>{stockProyectadoHarina.toFixed(1)} sacos</strong> (Por debajo del umbral mínimo de <strong>{umbralHarina} sacos</strong>).
                    {diasHarinaRestantes <= 2 ? ` ¡Quedan aproximadamente ${diasHarinaRestantes} día(s) de producción!` : ''}
                  </p>
                </div>
              </div>

              {onNavigateToPurchases && (
                <button
                  type="button"
                  onClick={onNavigateToPurchases}
                  className="w-full sm:w-auto py-2 px-3.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Pedir Harina / Registrar Compra</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {alertaGasBajo && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-500/40 dark:border-amber-600/50 rounded-2xl p-4 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 bg-amber-600 text-white rounded-xl shadow-xs shrink-0 mt-0.5 sm:mt-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 px-2 py-0.5 rounded-md">
                      🔥 Advertencia de Combustible
                    </span>
                    <span className="text-xs font-extrabold text-amber-950 dark:text-amber-100">
                      Nivel de Gas L.P. Estacionario Bajo
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 font-medium leading-relaxed">
                    Nivel estimado restante: <strong>{stockProyectadoGas.toFixed(0)} Litros</strong> (Umbral de reserva configurado: <strong>{umbralGas} Litros</strong>).
                    {diasGasRestantes <= 3 ? ` Se estima reserva para ${diasGasRestantes} día(s) de encendido de hornos.` : ''}
                  </p>
                </div>
              </div>

              {onNavigateToPurchases && (
                <button
                  type="button"
                  onClick={onNavigateToPurchases}
                  className="w-full sm:w-auto py-2 px-3.5 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Programar Pipa de Gas</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Stats & Projected Inventory Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* INVENTARIO HARINA CARD */}
        <div className={`p-4 rounded-2xl border transition-all shadow-sm ${alertaHarinaBaja ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800' : 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800'}`}>
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">STOCK HARINA</span>
            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase ${alertaHarinaBaja ? 'bg-rose-600 text-white animate-pulse' : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'}`}>
              {alertaHarinaBaja ? 'Bajo Umbral' : 'Óptimo'}
            </span>
          </div>
          <div className="mt-2 flex justify-between items-baseline">
            <h3 className={`text-xl font-black tracking-tight ${alertaHarinaBaja ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-white'}`}>
              {stockProyectadoHarina.toFixed(1)}
            </h3>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Sacos Disp.</span>
          </div>
          <div className="mt-2 w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all ${alertaHarinaBaja ? 'bg-rose-600' : 'bg-emerald-500'}`}
              style={{ width: `${Math.min(100, (stockProyectadoHarina / (umbralHarina * 2)) * 100)}%` }}
            />
          </div>
          <p className="text-[9px] text-slate-400 mt-1.5 flex justify-between">
            <span>Mín: {umbralHarina} sacos</span>
            <span>~{diasHarinaRestantes} d de reserva</span>
          </p>
        </div>

        {/* INVENTARIO GAS CARD */}
        <div className={`p-4 rounded-2xl border transition-all shadow-sm ${alertaGasBajo ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800' : 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800'}`}>
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">RESERVA GAS</span>
            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase ${alertaGasBajo ? 'bg-amber-600 text-white animate-pulse' : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'}`}>
              {alertaGasBajo ? 'Recarga Requerida' : 'Normal'}
            </span>
          </div>
          <div className="mt-2 flex justify-between items-baseline">
            <h3 className={`text-xl font-black tracking-tight ${alertaGasBajo ? 'text-amber-600 dark:text-amber-400' : 'text-slate-800 dark:text-white'}`}>
              {stockProyectadoGas.toFixed(0)} L
            </h3>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Tanque L.P.</span>
          </div>
          <div className="mt-2 w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all ${alertaGasBajo ? 'bg-amber-600' : 'bg-emerald-500'}`}
              style={{ width: `${Math.min(100, (stockProyectadoGas / (umbralGas * 2)) * 100)}%` }}
            />
          </div>
          <p className="text-[9px] text-slate-400 mt-1.5 flex justify-between">
            <span>Mín: {umbralGas} L</span>
            <span>~{diasGasRestantes} d de reserva</span>
          </p>
        </div>

        {/* RENDIMIENTO CLAVE CARD */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">RENDIMIENTO CLAVE</span>
          <div className="mt-2 flex justify-between items-baseline">
            <h3 className="text-xl font-black text-orange-600 dark:text-orange-400 tracking-tight">
              {efficiencyYield > 0 ? `${efficiencyYield.toFixed(1)} kg` : '0 kg'}
            </h3>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Por saco</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-1">Meta estándar: 42.0 kg / saco</p>
        </div>

        {/* TORTILLA PRODUCIDA CARD */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">TORTILLA PRODUCIDA</span>
          <div className="mt-2 flex justify-between items-baseline">
            <h3 className="text-xl font-black text-slate-800 dark:text-white tracking-tight">{totalKgProd.toFixed(1)} kg</h3>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Acumulado</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-1">Consumo: {totalSacosConsumidos} sacos harina</p>
        </div>
      </div>

      {notif && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 flex items-start gap-2.5 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notif}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Column */}
        <form onSubmit={handleAgregarRegistro} className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Flame className="w-5 h-5 text-orange-500 animate-pulse" />
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">Reportar Producción Diaria</h4>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Tortilla Normal (Kg)</label>
              <input 
                type="number" 
                step="any"
                placeholder="Ej. 250" 
                value={kgNormal}
                onChange={e => setKgNormal(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-orange-500 transition-all font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Medios Kilos (Pqts)</label>
              <input 
                type="number" 
                placeholder="Ej. 30" 
                value={kgMedios}
                onChange={e => setKgMedios(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-orange-500 transition-all font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Harina Consumida (Sacos)</label>
              <input 
                type="number" 
                step="any"
                placeholder="Ej. 5" 
                value={sacosHarina}
                onChange={e => setSacosHarina(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-orange-500 transition-all font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Consumo Gas (Ltrs)</label>
              <input 
                type="number" 
                step="any"
                placeholder="Ej. 65" 
                value={gasLiters}
                onChange={e => setGasLiters(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-orange-500 transition-all font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Totopos Bolsas (Pz)</label>
              <input 
                type="number" 
                placeholder="Ej. 15" 
                value={totoposPz}
                onChange={e => setTotoposPz(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-orange-500 transition-all"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Salsas Vasos (Pz)</label>
              <input 
                type="number" 
                placeholder="Ej. 10" 
                value={salsasPz}
                onChange={e => setSalsasPz(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-orange-500 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Notas / Observaciones de Fábrica</label>
            <textarea 
              rows={2}
              placeholder="Estado de maquinaria, calidad de nixtamal, mermas..." 
              value={observaciones}
              onChange={e => setObservaciones(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-orange-500 transition-all font-medium"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white py-3 px-4 rounded-xl text-xs font-bold transition-all shadow-md shadow-orange-950/20 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Registro de Fábrica</span>
          </button>
        </form>

        {/* History Logs Column */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider mb-3">Historial de Turnos de Producción</h4>
            
            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {registros.length > 0 ? (
                registros.map((r, index) => {
                  const yieldVal = r.sacosHarina > 0 ? ((r.kgNormal + (r.kgMedios * 0.5)) / r.sacosHarina) : 0;
                  
                  return (
                    <div key={r.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-850 rounded-2xl text-xs flex flex-col justify-between relative group">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="font-mono text-[10px] font-bold text-slate-400">
                            {new Date(r.fecha + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'short' })}
                          </span>
                          <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mt-0.5">Operador: <strong className="text-slate-900 dark:text-white">{r.operador}</strong></div>
                        </div>

                        <button 
                          onClick={() => handleEliminarRegistro(r.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 p-2.5 rounded-xl text-center font-mono text-[10px]">
                        <div>
                          <span className="text-slate-400 text-[9px] font-bold block uppercase leading-none">Harina</span>
                          <strong className="text-slate-800 dark:text-slate-200 mt-1 block">{r.sacosHarina} sacos</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[9px] font-bold block uppercase leading-none">Tortilla</span>
                          <strong className="text-slate-800 dark:text-slate-200 mt-1 block">{(r.kgNormal + (r.kgMedios * 0.5)).toFixed(1)} kg</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[9px] font-bold block uppercase leading-none">Rendimiento</span>
                          <strong className="text-orange-600 dark:text-orange-400 mt-1 block">{yieldVal > 0 ? `${yieldVal.toFixed(1)} kg` : '—'}</strong>
                        </div>
                      </div>

                      {r.observaciones && (
                        <p className="text-[10px] text-slate-500 italic mt-2 border-t border-gray-100 dark:border-slate-800 pt-2">
                          "{r.observaciones}"
                        </p>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center text-slate-400 font-mono text-xs">
                  Sin registros reportados recientemente
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 p-3 bg-orange-500/5 rounded-xl border border-orange-500/10 text-[10px] text-slate-400 font-medium flex items-start gap-2">
            <Info className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-300 mb-0.5">Control de Eficiencia & Umbrales:</p>
              <span>El sistema monitorea en tiempo real el consumo de harina y gas con respecto a los umbrales de seguridad definidos en la configuración para evitar paros de planta o desabastecimiento.</span>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: AJUSTAR STOCK BASE */}
      {showAdjustStockModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="absolute inset-0" onClick={() => setShowAdjustStockModal(false)} />
          <form 
            onSubmit={handleSaveAdjustStock}
            className="relative z-10 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 rounded-xl shrink-0">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">Ajustar Inventario Físico</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Establece el conteo real en bodega</p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Stock Actual Harina (Sacos)</label>
                <input
                  type="number"
                  step="any"
                  value={tempStockHarina}
                  onChange={e => setTempStockHarina(e.target.value)}
                  className="w-full mt-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Reserva Actual Gas (Litros)</label>
                <input
                  type="number"
                  step="any"
                  value={tempStockGas}
                  onChange={e => setTempStockGas(e.target.value)}
                  className="w-full mt-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setShowAdjustStockModal(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold rounded-xl bg-orange-600 hover:bg-orange-700 text-white shadow-xs cursor-pointer"
              >
                Guardar Stock
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}

