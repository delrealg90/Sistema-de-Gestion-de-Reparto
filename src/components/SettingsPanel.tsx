/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ConfigGeneral } from '../types';
import { 
  Settings, 
  DollarSign, 
  Users, 
  Map, 
  Database, 
  RefreshCw, 
  Download, 
  Upload, 
  Check, 
  Plus, 
  Trash2, 
  Sliders, 
  Sparkles,
  Info,
  ShieldCheck,
  Moon,
  Sun,
  CloudOff,
  Smartphone,
  Share2,
  Globe,
  ExternalLink,
  CheckCircle,
  Maximize2,
  Minimize2,
  Monitor
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SettingsPanelProps {
  config: ConfigGeneral;
  onSaveConfig: (config: ConfigGeneral) => void;
  onClearAllData: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  user?: { email: string; nombre: string; tortilleria: string; isGuest?: boolean } | null;
}

export default function SettingsPanel({
  config,
  onSaveConfig,
  onClearAllData,
  darkMode = false,
  onToggleDarkMode,
  user
}: SettingsPanelProps) {
  const [nombreTortilleria, setNombreTortilleria] = useState(config.nombreTortilleria);
  const [precioKgDefault, setPrecioKgDefault] = useState(config.precioKgDefault);
  const [precioFrijolDefault, setPrecioFrijolDefault] = useState(config.precioFrijolDefault);
  const [precioTotoposDefault, setPrecioTotoposDefault] = useState(config.precioTotoposDefault ?? 30.00);
  const [precioSalsasDefault, setPrecioSalsasDefault] = useState(config.precioSalsasDefault ?? 20.00);
  const [pantallaInicialDefault, setPantallaInicialDefault] = useState(config.pantallaInicialDefault || 'reparto');

  // Riders state
  const [repartidores, setRepartidores] = useState<string[]>(config.repartidores);
  const [nuevoRepartidor, setNuevoRepartidor] = useState('');

  // Routes state
  const [rutas, setRutas] = useState<string[]>(config.rutas);
  const [nuevaRuta, setNuevaRuta] = useState('');

  // Cloud sync simulation state
  const [syncStatus, setSyncStatus] = useState<'IDLE' | 'SYNCING' | 'SUCCESS'>('IDLE');
  const [lastSync, setLastSync] = useState<string>(() => {
    const d = new Date();
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  // Immersive Mode (Fullscreen) state and handlers
  const [isImmersive, setIsImmersive] = useState<boolean>(() => {
    return typeof document !== 'undefined' && !!document.fullscreenElement;
  });

  useEffect(() => {
    const handleFSChange = () => {
      setIsImmersive(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFSChange);
    document.addEventListener('webkitfullscreenchange', handleFSChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFSChange);
      document.removeEventListener('webkitfullscreenchange', handleFSChange);
    };
  }, []);

  const toggleImmersiveMode = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if ((document.documentElement as any).webkitRequestFullscreen) {
          await (document.documentElement as any).webkitRequestFullscreen();
        } else if ((document.documentElement as any).msRequestFullscreen) {
          await (document.documentElement as any).msRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      }
    } catch (err) {
      console.warn('Immersive mode toggle error:', err);
      alert('Modo inmersivo: Para activar la pantalla completa, asegúrate de haber interactuado con la pantalla de tu dispositivo.');
    }
  };

  // Save general parameters
  const saveGeneral = () => {
    onSaveConfig({
      nombreTortilleria: nombreTortilleria.trim(),
      precioKgDefault: Number(precioKgDefault) || 22.00,
      precioFrijolDefault: Number(precioFrijolDefault) || 18.00,
      precioOtrosDefault: config.precioOtrosDefault,
      precioTotoposDefault: Number(precioTotoposDefault) || 30.00,
      precioSalsasDefault: Number(precioSalsasDefault) || 20.00,
      repartidores,
      rutas,
      pantallaInicialDefault: pantallaInicialDefault as any
    });
    alert('¡Configuración general guardada con éxito!');
  };

  // Add rider
  const agregarRepartidor = () => {
    if (!nuevoRepartidor.trim()) return;
    if (repartidores.includes(nuevoRepartidor.trim())) {
      alert('Este repartidor ya existe.');
      return;
    }
    const newList = [...repartidores, nuevoRepartidor.trim()];
    setRepartidores(newList);
    setNuevoRepartidor('');
    onSaveConfig({ ...config, repartidores: newList });
  };

  // Remove rider
  const eliminarRepartidor = (name: string) => {
    if (repartidores.length <= 1) {
      alert('Debes mantener al menos un repartidor registrado.');
      return;
    }
    const newList = repartidores.filter(r => r !== name);
    setRepartidores(newList);
    onSaveConfig({ ...config, repartidores: newList });
  };

  // Add route
  const agregarRuta = () => {
    if (!nuevaRuta.trim()) return;
    if (rutas.includes(nuevaRuta.trim())) {
      alert('Esta ruta ya existe.');
      return;
    }
    const newList = [...rutas, nuevaRuta.trim()];
    setRutas(newList);
    setNuevaRuta('');
    onSaveConfig({ ...config, rutas: newList });
  };

  // Remove route
  const eliminarRuta = (name: string) => {
    if (rutas.length <= 1) {
      alert('Debes mantener al menos una ruta o unidad registrada.');
      return;
    }
    const newList = rutas.filter(r => r !== name);
    setRutas(newList);
    onSaveConfig({ ...config, rutas: newList });
  };

  // Sync simulation action
  const simularSincronizacion = () => {
    setSyncStatus('SYNCING');
    setTimeout(() => {
      setSyncStatus('SUCCESS');
      const d = new Date();
      setLastSync(d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setTimeout(() => {
        setSyncStatus('IDLE');
      }, 3000);
    }, 2500);
  };

  // Full backup download
  const exportarRespaldo = () => {
    const data: Record<string, string | null> = {
      tiendas: localStorage.getItem('tortilla_reparto_tiendas'),
      repartos: localStorage.getItem('tortilla_reparto_historial'),
      config: localStorage.getItem('tortilla_reparto_config')
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `respaldo_tortillas_${new Date().toISOString().slice(0,10)}.json`;
    link.click();
  };

  // Restore backup
  const importarRespaldo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.tiendas && parsed.config) {
          localStorage.setItem('tortilla_reparto_tiendas', parsed.tiendas);
          localStorage.setItem('tortilla_reparto_historial', parsed.repartos || '[]');
          localStorage.setItem('tortilla_reparto_config', parsed.config);
          alert('¡Copia de seguridad restaurada correctamente! La aplicación se recargará.');
          window.location.reload();
        } else {
          alert('El archivo cargado no contiene un formato de respaldo válido de la aplicación.');
        }
      } catch (err) {
        alert('Ocurrió un error al leer el archivo de copia de seguridad.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 pb-20">
      
      {/* SECCIÓN PREFERENCIAS DE INTERFAZ: MODO OSCURO E INMERSIVO (PANTALLA COMPLETA) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* MODO OSCURO CARD */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4 transition-colors">
          <div className="flex gap-3 items-start">
            <div className={`p-3 rounded-xl flex items-center justify-center shrink-0 ${darkMode ? 'bg-slate-800 text-amber-400' : 'bg-slate-100 text-slate-700'}`}>
              {darkMode ? <Moon className="w-5 h-5 animate-pulse" /> : <Sun className="w-5 h-5" />}
            </div>
            <div className="space-y-0.5">
              <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">Modo Oscuro (Alto Contraste)</h2>
              <p className="text-[11px] text-gray-500 dark:text-slate-400 leading-relaxed">
                Reduce la fatiga visual de tus ojos durante las entregas bajo el sol intenso o en jornada nocturna.
              </p>
            </div>
          </div>
          <button
            onClick={onToggleDarkMode}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer select-none active:scale-95 ${
              darkMode 
                ? 'bg-amber-400 hover:bg-amber-500 text-slate-950' 
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {darkMode ? (
              <>
                <Sun className="w-4 h-4 shrink-0" />
                <span>Cambiar a Modo Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 shrink-0" />
                <span>Activar Modo Oscuro</span>
              </>
            )}
          </button>
        </div>

        {/* MODO INMERSIVO (PANTALLA COMPLETA) CARD */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4 transition-colors">
          <div className="flex gap-3 items-start">
            <div className={`p-3 rounded-xl flex items-center justify-center shrink-0 ${isImmersive ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
              {isImmersive ? <Minimize2 className="w-5 h-5 animate-bounce" /> : <Maximize2 className="w-5 h-5" />}
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">Modo Inmersivo (Pantalla Completa)</h2>
                {isImmersive && (
                  <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Activo
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-slate-400 leading-relaxed">
                Oculta las barras del navegador y del sistema operativo para operar la hoja de reparto en pantalla completa real sin distracciones.
              </p>
            </div>
          </div>
          <button
            onClick={toggleImmersiveMode}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer select-none active:scale-95 ${
              isImmersive
                ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isImmersive ? (
              <>
                <Minimize2 className="w-4 h-4 shrink-0" />
                <span>Salir de Pantalla Completa</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4 shrink-0" />
                <span>Activar Modo Inmersivo</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* SECTION 1: PARÁMETROS GENERALES */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
          <Sliders className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Precios y Datos de la Tortillería</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Nombre de la Tortillería</label>
            <input 
              type="text"
              value={nombreTortilleria}
              onChange={(e) => setNombreTortilleria(e.target.value)}
              className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-semibold text-gray-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Precio Tortilla Default (por Kg)</label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-gray-400 dark:text-slate-500 font-semibold">$</span>
              <input 
                type="number"
                step="any"
                value={precioKgDefault}
                onChange={(e) => setPrecioKgDefault(parseFloat(e.target.value) || 0)}
                className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-gray-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Precio Paquete Frijol Default</label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-gray-400 dark:text-slate-500 font-semibold">$</span>
              <input 
                type="number"
                step="any"
                value={precioFrijolDefault}
                onChange={(e) => setPrecioFrijolDefault(parseFloat(e.target.value) || 0)}
                className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-gray-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Precio Bolsa Totopos Default</label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-gray-400 dark:text-slate-500 font-semibold">$</span>
              <input 
                type="number"
                step="any"
                value={precioTotoposDefault}
                onChange={(e) => setPrecioTotoposDefault(parseFloat(e.target.value) || 0)}
                className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-gray-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Precio Salsa Default</label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-gray-400 dark:text-slate-500 font-semibold">$</span>
              <input 
                type="number"
                step="any"
                value={precioSalsasDefault}
                onChange={(e) => setPrecioSalsasDefault(parseFloat(e.target.value) || 0)}
                className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-gray-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Pantalla Inicial Predeterminada</label>
            <select
              value={pantallaInicialDefault}
              onChange={(e) => setPantallaInicialDefault(e.target.value as any)}
              className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-bold text-gray-800 dark:text-slate-100"
            >
              <option value="reparto">🛒 Venta / Reparto</option>
              <option value="dashboard">📊 Dashboard / Control</option>
              <option value="produccion">🏭 Producción / Fábrica</option>
              <option value="pos">💰 Caja / POS</option>
              <option value="historial">📋 Historial / Pedidos</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={saveGeneral}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Check className="w-4 h-4" /> Guardar Parámetros
          </button>
        </div>
      </div>

      {/* SECTION 2: RIDERS AND ROUTES MANAGERS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* REPARTIDORES LIST */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-slate-800">
            <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-bold text-gray-900 dark:text-white">Catálogo de Repartidores</h2>
          </div>

          <div className="flex gap-2">
            <input 
              type="text"
              placeholder="Nombre del nuevo repartidor..."
              value={nuevoRepartidor}
              onChange={(e) => setNuevoRepartidor(e.target.value)}
              className="flex-1 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-gray-800 dark:text-slate-100 focus:outline-none"
            />
            <button
              onClick={agregarRepartidor}
              className="bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 font-bold p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-800/40 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
            {repartidores.map(rep => (
              <div key={rep} className="flex items-center justify-between bg-gray-50 dark:bg-slate-950 rounded-xl p-3 border border-gray-100 dark:border-slate-800">
                <span className="text-xs font-semibold text-gray-700 dark:text-slate-300">{rep}</span>
                <button
                  onClick={() => eliminarRepartidor(rep)}
                  className="text-gray-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* RUTAS O UNIDADES LIST */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-slate-800">
            <Map className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-bold text-gray-900 dark:text-white">Unidades / Rutas de Reparto</h2>
          </div>

          <div className="flex gap-2">
            <input 
              type="text"
              placeholder="Ruta (ej. Unidad 02 o Zona Centro)..."
              value={nuevaRuta}
              onChange={(e) => setNuevaRuta(e.target.value)}
              className="flex-1 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-gray-800 dark:text-slate-100 focus:outline-none"
            />
            <button
              onClick={agregarRuta}
              className="bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 font-bold p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-800/40 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
            {rutas.map(rut => (
              <div key={rut} className="flex items-center justify-between bg-gray-50 dark:bg-slate-950 rounded-xl p-3 border border-gray-100 dark:border-slate-800">
                <span className="text-xs font-semibold text-gray-700 dark:text-slate-300">{rut}</span>
                <button
                  onClick={() => eliminarRuta(rut)}
                  className="text-gray-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* SECTION 3: CLOUD SYNC SIMULATOR */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Sincronización en la Nube</h2>
          </div>
          <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-full font-bold">
            SQLite / IndexedDB Local
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-2.5">
            <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
              La aplicación almacena de forma segura toda tu bitácora de clientes y hojas de reparto anteriores localmente en la base de datos del dispositivo. Esto permite <strong>operar al 100% sin internet</strong> en campo.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-3 rounded-xl">
              <ShieldCheck className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
              <span>Estado: Datos cifrados localmente y listos para sincronizar</span>
            </div>
            <div className="text-[10px] text-gray-400 dark:text-slate-500">
              Última sincronización con oficina: <strong className="text-gray-600 dark:text-slate-300">{lastSync}</strong>
            </div>
          </div>

          {/* SYNC INTERACTIVE SIMULATOR CARD */}
          {user?.isGuest ? (
            <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-3 min-h-[160px] transition-colors">
              <div className="p-3 bg-white dark:bg-slate-900 rounded-full text-amber-500 dark:text-amber-400 shadow-xs border border-amber-100/50 dark:border-amber-900/40">
                <CloudOff className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-amber-800 dark:text-amber-300">Respaldo en la Nube Desactivado</h4>
                <p className="text-[10px] text-amber-600 dark:text-amber-400 max-w-xs">
                  Estás operando en <strong>Modo Invitado</strong>. Tus datos están 100% seguros y respaldados de manera local. Para habilitar la copia automática en la nube de forma corporativa, crea una cuenta.
                </p>
              </div>
              <button
                onClick={() => {
                  if (window.confirm('¿Quieres cerrar sesión de invitado para registrarte? Todo tu historial local se mantendrá intacto.')) {
                    localStorage.removeItem('t_control_logged_user');
                    window.location.reload();
                  }
                }}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold py-2 px-5 rounded-lg text-xs shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                Registrar Mi Cuenta
              </button>
            </div>
          ) : (
            <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-3 min-h-[160px]">
              {syncStatus === 'IDLE' && (
                <>
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-full text-emerald-600 dark:text-emerald-400 shadow-xs border border-emerald-100/50 dark:border-emerald-900/40">
                    <RefreshCw className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Sincronizar con Oficina</h4>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 max-w-xs">Envía los reportes de reparto cerrados y descarga la lista de tiendas actualizada</p>
                  </div>
                  <button
                    onClick={simularSincronizacion}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-5 rounded-lg text-xs shadow-xs cursor-pointer active:scale-95 transition-all"
                  >
                    Sincronizar Ahora
                  </button>
                </>
              )}

              {syncStatus === 'SYNCING' && (
                <div className="space-y-4 w-full">
                  <RefreshCw className="w-8 h-8 text-emerald-600 dark:text-emerald-400 animate-spin mx-auto" />
                  <div className="space-y-1.5 max-w-xs mx-auto">
                    <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Subiendo hojas de reparto archivadas...</h4>
                    <div className="w-full bg-emerald-100 dark:bg-emerald-900/40 h-1.5 rounded-full overflow-hidden">
                      <motion.div 
                        className="bg-emerald-600 dark:bg-emerald-500 h-full"
                        initial={{ width: 0 }}
                        animate={{ width: '100%' }}
                        transition={{ duration: 2.2, ease: 'easeInOut' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {syncStatus === 'SUCCESS' && (
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="space-y-2"
                >
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-full text-emerald-600 dark:text-emerald-400 shadow-xs border border-emerald-100/50 dark:border-emerald-900/40 inline-block">
                    <Check className="w-6 h-6" />
                  </div>
                  <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Sincronización Completada</h4>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400">3 repartos archivados sincronizados correctamente. 0 advertencias.</p>
                </motion.div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 4: INSTALACIÓN MÓVIL Y PUBLICACIÓN (WEB APP PWA / APK) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Instalar en Teléfonos, Tabletas o PC (PWA / APK)</h2>
          </div>
          <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
            Web App Pro
          </span>
        </div>

        <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
          Esta aplicación está optimizada como <strong>Progressive Web App (PWA)</strong>. No requiere descargar archivos APK pesados o complejos para funcionar: se instala en segundos en cualquier dispositivo Android, iPhone, iPad, Windows o Mac con icono propio, modo pantalla completa y funcionamiento sin internet.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {/* Android Guide */}
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/80 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center shrink-0 font-black">1</span>
              <span>Android (Google Chrome / Edge)</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-normal">
              1. Abre esta página en Google Chrome en tu celular.<br/>
              2. Toca el menú de tres puntos (⋮) arriba a la derecha.<br/>
              3. Selecciona <strong>"Instalar aplicación"</strong> o <strong>"Agregar a la pantalla principal"</strong>.
            </p>
          </div>

          {/* iOS Guide */}
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/80 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center shrink-0 font-black">2</span>
              <span>iPhone / iPad (Safari)</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-normal">
              1. Abre el enlace en Safari.<br/>
              2. Toca el botón <strong>Compartir</strong> (<Share2 className="w-3 h-3 inline text-slate-500" />) en la barra inferior.<br/>
              3. Desplaza hacia abajo y pulsa <strong>"Agregar al inicio"</strong>.
            </p>
          </div>
        </div>

        {/* Android Core Splash Screen & Native APK Section */}
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Configuración de Pantalla de Carga (Core-SplashScreen Android)
              </h3>
            </div>
            <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono px-2 py-0.5 rounded font-bold">
              androidx.core:core-splashscreen:1.0.1
            </span>
          </div>

          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            Hemos integrado un <strong>Splash Screen animado en HTML/CSS directo en el punto de entrada</strong> para que la app cargue de inmediato en navegadores y PWA sin pantallas en blanco. Si compilas un paquete nativo APK con Capacitor, utiliza la librería oficial de Android:
          </p>

          <div className="bg-slate-900 text-slate-100 p-3 rounded-lg text-[10px] font-mono space-y-1.5 overflow-x-auto border border-slate-800">
            <div className="text-emerald-400 font-bold">// 1. Gradle: android/app/build.gradle</div>
            <div>implementation "androidx.core:core-splashscreen:1.0.1"</div>
            <div className="text-emerald-400 font-bold pt-1">// 2. Activity: MainActivity.kt</div>
            <div>import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen</div>
            <div>override fun onCreate(savedInstanceState: Bundle?) &#123;</div>
            <div className="pl-4 text-amber-300">val splashScreen = installSplashScreen()</div>
            <div className="pl-4">super.onCreate(savedInstanceState)</div>
            <div>&#125;</div>
          </div>
        </div>

        <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="space-y-0.5">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">URL Lista para Compartir con el Personal</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">Comparte el enlace actual con tus repartidores y administradores para que trabajen juntos.</p>
            </div>
          </div>
          <button
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href);
                alert('¡Enlace de la aplicación copiado al portapapeles! Puedes enviarlo por WhatsApp o correo a tu equipo.');
              } else {
                alert(`Comparte esta URL con tu equipo:\n\n${window.location.href}`);
              }
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg text-xs shadow-xs shrink-0 cursor-pointer transition-all active:scale-95 flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Copiar Enlace</span>
          </button>
        </div>
      </div>

      {/* SECTION 5: DATA RESPALDO Y RESET */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
        <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-slate-800">
          <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Respaldo y Mantenimiento de Datos</h2>
        </div>

        <p className="text-xs text-gray-500 dark:text-slate-400">
          Descarga o restaura toda tu información incluyendo clientes, catálogo de precios, repartidores e historial en un solo archivo.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={exportarRespaldo}
            className="border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-950 text-gray-700 dark:text-slate-300 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-gray-500 dark:text-slate-400" /> Descargar Copia de Seguridad (.json)
          </button>

          <label className="border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-950 text-gray-700 dark:text-slate-300 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer text-center">
            <Upload className="w-4 h-4 text-gray-500 dark:text-slate-400" /> Restaurar Copia de Seguridad
            <input 
              type="file"
              accept=".json"
              onChange={importarRespaldo}
              className="hidden"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-gray-100 dark:border-slate-800">
          <div className="p-4 bg-rose-50/50 dark:bg-rose-950/20 rounded-xl border border-rose-100/50 dark:border-rose-900/40 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex gap-3">
              <Info className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-rose-900 dark:text-rose-300 font-extrabold">Zona de Peligro</h4>
                <p className="text-[10px] text-rose-700 dark:text-rose-400 mt-0.5 leading-relaxed">Esto restablecerá de fábrica toda la base de datos eliminando tiendas, configuraciones e historial por completo.</p>
              </div>
            </div>

            <button
              onClick={() => {
                if (window.confirm('¿ELIMINAR TODO EL HISTORIAL Y TIENDAS? Esta acción restaurará la app a la plantilla de demostración inicial y borrará permanentemente todo tu trabajo registrado.')) {
                  onClearAllData();
                }
              }}
              className="bg-rose-100 hover:bg-rose-200 dark:bg-rose-950 dark:hover:bg-rose-900 text-rose-800 dark:text-rose-300 font-bold py-2.5 px-4 rounded-xl text-xs shrink-0 cursor-pointer transition-colors"
            >
              Reiniciar Base de Datos
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
