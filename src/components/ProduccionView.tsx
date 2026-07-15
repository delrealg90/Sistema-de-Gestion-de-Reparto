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
  Info
} from 'lucide-react';
import { UserAccount } from '../types';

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
  isOnline: boolean;
}

export default function ProduccionView({ user, isOnline }: ProduccionViewProps) {
  const [registros, setRegistros] = useState<ProduccionRegistro[]>([]);
  
  // Form state
  const [kgNormal, setKgNormal] = useState('');
  const [kgMedios, setKgMedios] = useState('');
  const [sacosHarina, setSacosHarina] = useState('');
  const [gasLiters, setGasLiters] = useState('');
  const [totoposPz, setTotoposPz] = useState('');
  const [salsasPz, setSalsasPz] = useState('');
  const [observaciones, setObservaciones] = useState('');

  const [notif, setNotif] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('t_control_produccion_log');
    if (saved) {
      setRegistros(JSON.parse(saved));
    } else {
      // Seed initial dummy data for realistic layout
      const seed: ProduccionRegistro[] = [
        {
          id: '1',
          fecha: new Date(Date.now() - 86400000).toISOString().split('T')[0],
          operador: 'José Manuel',
          kgNormal: 320,
          kgMedios: 45,
          sacosHarina: 8,
          gasLiters: 110,
          totoposPz: 35,
          salsasPz: 20,
          observaciones: 'Producción matutina estable. Temperatura de hornos correcta.'
        },
        {
          id: '2',
          fecha: new Date(Date.now() - 172800000).toISOString().split('T')[0],
          operador: 'José Manuel',
          kgNormal: 280,
          kgMedios: 30,
          sacosHarina: 7,
          gasLiters: 95,
          totoposPz: 40,
          salsasPz: 15,
          observaciones: 'Se realizó limpieza preventiva en cortadoras.'
        }
      ];
      localStorage.setItem('t_control_produccion_log', JSON.stringify(seed));
      setRegistros(seed);
    }
  }, []);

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
    localStorage.setItem('t_control_produccion_log', JSON.stringify(nuevos));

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
      localStorage.setItem('t_control_produccion_log', JSON.stringify(filtrados));
    }
  };

  // Compute stats of today / latest logs
  const totalKgProd = registros.reduce((acc, curr) => acc + curr.kgNormal + (curr.kgMedios * 0.5), 0);
  const totalSacos = registros.reduce((acc, curr) => acc + curr.sacosHarina, 0);
  const totalGas = registros.reduce((acc, curr) => acc + curr.gasLiters, 0);

  // Yield formula: kilograms of tortillas produced per sack of flour
  const efficiencyYield = totalSacos > 0 ? (totalKgProd / totalSacos) : 0;

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
          🏭 Control de Producción y Fábrica
        </h2>
        <p className="text-xs text-slate-500 font-medium font-mono">
          Bitácora de manufactura, molienda y consumo de gas de tortillería
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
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

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">HARINA CONSUMIDA</span>
          <div className="mt-2 flex justify-between items-baseline">
            <h3 className="text-xl font-black text-slate-800 dark:text-white tracking-tight">{totalSacos} sacos</h3>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Totales</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-1">Harina Nixtamalizada</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">TORTILLA PRODUCIDA</span>
          <div className="mt-2 flex justify-between items-baseline">
            <h3 className="text-xl font-black text-slate-800 dark:text-white tracking-tight">{totalKgProd.toFixed(1)} kg</h3>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Normal + Medios</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-1">Listo para reparto/venta</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">CONSUMO GAS</span>
          <div className="mt-2 flex justify-between items-baseline">
            <h3 className="text-xl font-black text-red-600 dark:text-red-400 tracking-tight">{totalGas} Lts</h3>
            <span className="text-[9px] text-slate-400 font-bold font-mono">Hornos</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-1">Gas L.P. Estacionario</p>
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
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Harina (Sacos)</label>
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
              <p className="font-bold text-slate-300 mb-0.5">Indicador de Eficiencia (Rendimiento):</p>
              <span>Indica cuántos kilogramos de tortilla de maíz se obtuvieron de cada saco de harina procesado. Ayuda a detectar pérdidas por mermas, moliendas descuidadas o calibración inadecuada de hornos.</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
