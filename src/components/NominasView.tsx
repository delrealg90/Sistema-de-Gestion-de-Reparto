import React, { useState, useMemo } from 'react';
import { 
  DollarSign, 
  Plus, 
  Trash2, 
  Calendar, 
  User, 
  Briefcase, 
  CreditCard, 
  CheckCircle, 
  Clock, 
  FileText, 
  Printer, 
  Download, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle, 
  X, 
  Share2, 
  ChevronRight, 
  Receipt, 
  Filter,
  Layers,
  Award,
  Wallet,
  ArrowDownRight,
  ArrowUpRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ConfigGeneral, UserAccount, RegistroNomina, ConceptoNomina } from '../types';

interface NominasViewProps {
  config: ConfigGeneral;
  user: UserAccount | null;
  accounts?: UserAccount[];
  nominas: RegistroNomina[];
  onRegistrarNomina: (nomina: RegistroNomina) => void;
  onEliminarNomina: (id: string) => void;
  onActualizarNomina?: (nomina: RegistroNomina) => void;
  isOnline?: boolean;
}

const CATEGORIAS_BONOS = [
  'Bono de Puntualidad',
  'Bono de Asistencia',
  'Bono por Kilos Repartidos',
  'Horas Extras',
  'Comisión de Reparto',
  'Bono de Productividad',
  'Propinas / Extras',
  'Compensación',
  'Otro Bono'
];

const CATEGORIAS_DESCUENTOS = [
  'Falta Injustificada',
  'Retardo Acumulado',
  'Anticipo de Sueldo',
  'Préstamo Personal',
  'Merma Injustificada',
  'Faltante en Corte / Caja',
  'Fondo de Ahorro',
  'Otro Descuento'
];

const PUESTOS_PREDETERMINADOS = [
  'Repartidor',
  'Tortillero / Maestro de Masa',
  'Operador de Máquina',
  'Cajero / Mostrador',
  'Encargado de Sucursal',
  'Ayudante General',
  'Administrador'
];

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export default function NominasView({
  config,
  user,
  accounts = [],
  nominas = [],
  onRegistrarNomina,
  onEliminarNomina,
  onActualizarNomina,
  isOnline = true
}: NominasViewProps) {
  const [activeTab, setActiveTab] = useState<'lista' | 'nuevo' | 'reporte'>('lista');
  const [selectedNominaForReceipt, setSelectedNominaForReceipt] = useState<RegistroNomina | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEstado, setFilterEstado] = useState<'TODOS' | 'PAGADO' | 'PENDIENTE'>('TODOS');
  const [feedbackToast, setFeedbackToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Month & Year filter for reports
  const today = new Date();
  const [reportYear, setReportYear] = useState<number>(today.getFullYear());
  const [reportMonth, setReportMonth] = useState<number>(today.getMonth()); // 0-indexed

  // --- FORM STATE ---
  const [empleadoNombre, setEmpleadoNombre] = useState('');
  const [empleadoPuesto, setEmpleadoPuesto] = useState('Repartidor');
  const [tipoPeriodo, setTipoPeriodo] = useState<'SEMANAL' | 'QUINCENAL' | 'MENSUAL'>('SEMANAL');
  const [fechaPago, setFechaPago] = useState(() => new Date().toISOString().split('T')[0]);
  
  // Default period: start of current week to today
  const [periodoInicio, setPeriodoInicio] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().split('T')[0];
  });
  const [periodoFin, setPeriodoFin] = useState(() => new Date().toISOString().split('T')[0]);

  const [salarioBase, setSalarioBase] = useState<string>('1800');
  const [conceptos, setConceptos] = useState<ConceptoNomina[]>([]);
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'TRANSFERENCIA' | 'CHEQUE'>('EFECTIVO');
  const [estadoPago, setEstadoPago] = useState<'PAGADO' | 'PENDIENTE'>('PAGADO');
  const [comprobanteRef, setComprobanteRef] = useState('');
  const [notas, setNotas] = useState('');

  // Quick concept input states
  const [newConceptTipo, setNewConceptTipo] = useState<'PERCEPCION' | 'DEDUCCION'>('PERCEPCION');
  const [newConceptCategoria, setNewConceptCategoria] = useState(CATEGORIAS_BONOS[0]);
  const [newConceptDescripcion, setNewConceptDescripcion] = useState('');
  const [newConceptMonto, setNewConceptMonto] = useState('');

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackToast({ text, type });
    setTimeout(() => setFeedbackToast(null), 3500);
  };

  // List of all employees available for quick selection
  const employeeOptions = useMemo(() => {
    const list: { nombre: string; puesto: string; id?: string }[] = [];
    
    // Delivery drivers from config
    (config.repartidores || []).forEach(r => {
      if (r && !list.some(item => item.nombre.toLowerCase() === r.toLowerCase())) {
        list.push({ nombre: r, puesto: 'Repartidor' });
      }
    });

    // Accounts from database
    accounts.forEach(acc => {
      if (acc.nombre && !list.some(item => item.nombre.toLowerCase() === acc.nombre.toLowerCase())) {
        let puesto = 'Ayudante General';
        if (acc.role === 'repartidor') puesto = 'Repartidor';
        else if (acc.role === 'cajero') puesto = 'Cajero / Mostrador';
        else if (acc.role === 'produccion') puesto = 'Tortillero / Maestro de Masa';
        else if (acc.role === 'administrador') puesto = 'Encargado de Sucursal';
        list.push({ nombre: acc.nombre, puesto, id: acc.uid || acc.userId });
      }
    });

    return list;
  }, [config.repartidores, accounts]);

  // Handle employee selection
  const handleSelectEmployee = (name: string) => {
    setEmpleadoNombre(name);
    const found = employeeOptions.find(opt => opt.nombre.toLowerCase() === name.toLowerCase());
    if (found) {
      setEmpleadoPuesto(found.puesto);
    }
  };

  // Add a concept to current form
  const handleAddConcept = () => {
    const montoNum = parseFloat(newConceptMonto);
    if (isNaN(montoNum) || montoNum <= 0) {
      showToast('Ingresa un monto válido para el concepto', 'error');
      return;
    }

    const nuevoConcepto: ConceptoNomina = {
      id: 'conc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      tipo: newConceptTipo,
      categoria: newConceptCategoria,
      descripcion: newConceptDescripcion.trim() || newConceptCategoria,
      monto: Math.round(montoNum * 100) / 100
    };

    setConceptos(prev => [...prev, nuevoConcepto]);
    setNewConceptMonto('');
    setNewConceptDescripcion('');
    showToast(`Concepto agregado: ${newConceptCategoria} ($${montoNum.toFixed(2)})`);
  };

  const handleRemoveConcept = (id: string) => {
    setConceptos(prev => prev.filter(c => c.id !== id));
  };

  // Calculations for current form
  const parsedSalarioBase = Math.max(0, parseFloat(salarioBase) || 0);
  const totalPercepciones = useMemo(() => {
    return conceptos
      .filter(c => c.tipo === 'PERCEPCION')
      .reduce((sum, c) => sum + c.monto, 0);
  }, [conceptos]);

  const totalDeducciones = useMemo(() => {
    return conceptos
      .filter(c => c.tipo === 'DEDUCCION')
      .reduce((sum, c) => sum + c.monto, 0);
  }, [conceptos]);

  const netoAPagar = Math.max(0, Math.round((parsedSalarioBase + totalPercepciones - totalDeducciones) * 100) / 100);

  // Submit new payroll registration
  const handleSubmitNomina = (e: React.FormEvent) => {
    e.preventDefault();

    if (!empleadoNombre.trim()) {
      showToast('Especifica el nombre del empleado', 'error');
      return;
    }

    if (parsedSalarioBase <= 0 && totalPercepciones <= 0) {
      showToast('Ingresa un salario base o percepciones válidas', 'error');
      return;
    }

    const matchedEmp = employeeOptions.find(e => e.nombre.toLowerCase() === empleadoNombre.trim().toLowerCase());

    const nuevaNomina: RegistroNomina = {
      id: 'nom_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      fechaPago,
      periodoInicio,
      periodoFin,
      tipoPeriodo,
      empleadoNombre: empleadoNombre.trim(),
      empleadoId: matchedEmp?.id,
      empleadoPuesto,
      salarioBase: parsedSalarioBase,
      conceptos: [...conceptos],
      totalPercepciones: Math.round(totalPercepciones * 100) / 100,
      totalDeducciones: Math.round(totalDeducciones * 100) / 100,
      netoAPagar,
      metodoPago,
      estado: estadoPago,
      comprobanteRef: comprobanteRef.trim() || undefined,
      notas: notas.trim() || undefined,
      tenantId: user?.tenantId,
      userId: user?.uid || user?.userId,
      createdAt: new Date().toISOString()
    };

    onRegistrarNomina(nuevaNomina);
    showToast(`Pago de nómina para ${empleadoNombre} registrado exitosamente ($${netoAPagar.toFixed(2)})`);

    // Reset form
    setEmpleadoNombre('');
    setSalarioBase('1800');
    setConceptos([]);
    setComprobanteRef('');
    setNotas('');
    setActiveTab('lista');
    setSelectedNominaForReceipt(nuevaNomina);
  };

  // Filtered nominas for list tab
  const filteredNominas = useMemo(() => {
    return nominas.filter(n => {
      const matchSearch = !searchTerm || 
        n.empleadoNombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (n.empleadoPuesto && n.empleadoPuesto.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (n.comprobanteRef && n.comprobanteRef.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchEstado = filterEstado === 'TODOS' || n.estado === filterEstado;

      return matchSearch && matchEstado;
    });
  }, [nominas, searchTerm, filterEstado]);

  // Monthly report calculations
  const monthlyData = useMemo(() => {
    // Filter nominas belonging to selected month and year
    const monthNominas = nominas.filter(n => {
      if (!n.fechaPago) return false;
      const parts = n.fechaPago.split('-');
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1; // 0-indexed
      return y === reportYear && m === reportMonth;
    });

    const totalNeto = monthNominas.reduce((sum, n) => sum + (n.netoAPagar || 0), 0);
    const totalBase = monthNominas.reduce((sum, n) => sum + (n.salarioBase || 0), 0);
    const totalBonos = monthNominas.reduce((sum, n) => sum + (n.totalPercepciones || 0), 0);
    const totalDeduccionesMes = monthNominas.reduce((sum, n) => sum + (n.totalDeducciones || 0), 0);

    // Grouping by employee
    const byEmployeeMap = new Map<string, {
      nombre: string;
      puesto: string;
      pagosCount: number;
      totalNeto: number;
      totalBase: number;
      totalBonos: number;
      totalDeducciones: number;
    }>();

    monthNominas.forEach(n => {
      const key = n.empleadoNombre.trim().toLowerCase();
      const existing = byEmployeeMap.get(key) || {
        nombre: n.empleadoNombre,
        puesto: n.empleadoPuesto || 'General',
        pagosCount: 0,
        totalNeto: 0,
        totalBase: 0,
        totalBonos: 0,
        totalDeducciones: 0
      };

      existing.pagosCount += 1;
      existing.totalNeto += (n.netoAPagar || 0);
      existing.totalBase += (n.salarioBase || 0);
      existing.totalBonos += (n.totalPercepciones || 0);
      existing.totalDeducciones += (n.totalDeducciones || 0);

      byEmployeeMap.set(key, existing);
    });

    const employeeSummary = Array.from(byEmployeeMap.values()).sort((a, b) => b.totalNeto - a.totalNeto);

    return {
      nominas: monthNominas,
      totalNeto,
      totalBase,
      totalBonos,
      totalDeducciones: totalDeduccionesMes,
      totalPagos: monthNominas.length,
      employeeSummary
    };
  }, [nominas, reportYear, reportMonth]);

  // Export CSV
  const handleExportCSV = () => {
    if (monthlyData.nominas.length === 0) {
      showToast('No hay registros de nómina para el mes seleccionado', 'error');
      return;
    }

    const headers = [
      'Folio',
      'Fecha Pago',
      'Empleado',
      'Puesto',
      'Periodo Inicio',
      'Periodo Fin',
      'Tipo Periodo',
      'Salario Base (MXN)',
      'Total Bonos (MXN)',
      'Total Descuentos (MXN)',
      'Neto Pagado (MXN)',
      'Metodo Pago',
      'Estado',
      'Comprobante'
    ];

    const rows = monthlyData.nominas.map(n => [
      `"${n.id}"`,
      `"${n.fechaPago}"`,
      `"${n.empleadoNombre.replace(/"/g, '""')}"`,
      `"${(n.empleadoPuesto || '').replace(/"/g, '""')}"`,
      `"${n.periodoInicio}"`,
      `"${n.periodoFin}"`,
      `"${n.tipoPeriodo}"`,
      n.salarioBase.toFixed(2),
      n.totalPercepciones.toFixed(2),
      n.totalDeducciones.toFixed(2),
      n.netoAPagar.toFixed(2),
      `"${n.metodoPago}"`,
      `"${n.estado}"`,
      `"${(n.comprobanteRef || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `reporte_nomina_${MESES[reportMonth]}_${reportYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Reporte CSV descargado con éxito');
  };

  // Copy executive summary
  const handleCopySummary = () => {
    const text = `📊 REPORTE DE NÓMINA - ${config.nombreTortilleria}
Mes: ${MESES[reportMonth]} ${reportYear}
Total Pagado: $${monthlyData.totalNeto.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
- Sueldos Base: $${monthlyData.totalBase.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
- Bonos e Incentivos: +$${monthlyData.totalBonos.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
- Descuentos y Deducciones: -$${monthlyData.totalDeducciones.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
Pagos Realizados: ${monthlyData.totalPagos}
Empleados: ${monthlyData.employeeSummary.length}

Desglose por Empleado:
${monthlyData.employeeSummary.map(e => `• ${e.nombre} (${e.puesto}): $${e.totalNeto.toLocaleString('es-MX', { minimumFractionDigits: 2 })} (${e.pagosCount} pagos)`).join('\n')}
`;

    navigator.clipboard.writeText(text);
    showToast('Resumen copiado al portapapeles');
  };

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      <AnimatePresence>
        {feedbackToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2 text-xs font-bold ${
              feedbackToast.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : 'bg-rose-600 text-white border-rose-500'
            }`}
          >
            {feedbackToast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {feedbackToast.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center shrink-0">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  Control de Nóminas y Sueldos
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {nominas.length} registros
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Registra pagos salariales, asigna bonos o descuentos y genera recibos y reportes mensuales.
              </p>
            </div>
          </div>

          {/* Quick Action */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {activeTab !== 'nuevo' && (
              <button
                onClick={() => setActiveTab('nuevo')}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-2 active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar Pago</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 overflow-x-auto">
          <button
            onClick={() => setActiveTab('lista')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'lista'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Receipt className="w-4 h-4" />
            Historial de Pagos ({nominas.length})
          </button>

          <button
            onClick={() => setActiveTab('nuevo')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'nuevo'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Plus className="w-4 h-4" />
            Nuevo Pago Salarial
          </button>

          <button
            onClick={() => setActiveTab('reporte')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'reporte'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            Reporte Mensual
          </button>
        </div>
      </div>

      {/* ========================================================
          TAB 1: LISTA DE PAGOS REGISTRADOS
      ======================================================== */}
      {activeTab === 'lista' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Buscar por empleado, puesto o folio..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')} 
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold text-slate-500 shrink-0">Estado:</span>
              <select
                value={filterEstado}
                onChange={e => setFilterEstado(e.target.value as any)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                <option value="TODOS">Todos</option>
                <option value="PAGADO">Pagado</option>
                <option value="PENDIENTE">Pendiente</option>
              </select>
            </div>
          </div>

          {/* List of Payments */}
          {filteredNominas.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-12 text-center space-y-3">
              <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
                <Receipt className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No hay pagos de nómina registrados</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchTerm || filterEstado !== 'TODOS'
                  ? 'No se encontraron resultados con los filtros actuales.'
                  : 'Comienza registrando el primer pago salarial para los repartidores o el personal de la tortillería.'}
              </p>
              <button
                onClick={() => setActiveTab('nuevo')}
                className="mt-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Registrar Primer Pago
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNominas.map(nomina => {
                const totalBonos = (nomina.conceptos || [])
                  .filter(c => c.tipo === 'PERCEPCION')
                  .reduce((sum, c) => sum + c.monto, 0);

                const totalDescuentos = (nomina.conceptos || [])
                  .filter(c => c.tipo === 'DEDUCCION')
                  .reduce((sum, c) => sum + c.monto, 0);

                return (
                  <div
                    key={nomina.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-xs hover:border-emerald-500/40 transition-all flex flex-col justify-between space-y-4"
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div>
                          <h4 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                            {nomina.empleadoNombre}
                          </h4>
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mt-0.5">
                            {nomina.empleadoPuesto || 'Colaborador'}
                          </span>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                            nomina.estado === 'PAGADO'
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                          }`}>
                            {nomina.estado}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {nomina.fechaPago}
                          </span>
                        </div>
                      </div>

                      {/* Period and Method */}
                      <div className="py-2.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1 text-[11px]">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {nomina.tipoPeriodo}: {nomina.periodoInicio.substring(5)} al {nomina.periodoFin.substring(5)}
                        </span>
                        <span className="text-[11px] font-medium bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                          {nomina.metodoPago}
                        </span>
                      </div>

                      {/* Financial Breakdown */}
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-3 space-y-1.5 text-xs">
                        <div className="flex justify-between text-slate-500">
                          <span>Sueldo Base:</span>
                          <span className="font-mono font-medium">${nomina.salarioBase.toFixed(2)}</span>
                        </div>

                        {totalBonos > 0 && (
                          <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                            <span className="flex items-center gap-1">
                              <ArrowUpRight className="w-3.5 h-3.5" /> Bonos:
                            </span>
                            <span className="font-mono">+${totalBonos.toFixed(2)}</span>
                          </div>
                        )}

                        {totalDescuentos > 0 && (
                          <div className="flex justify-between text-rose-600 dark:text-rose-400 font-medium">
                            <span className="flex items-center gap-1">
                              <ArrowDownRight className="w-3.5 h-3.5" /> Descuentos:
                            </span>
                            <span className="font-mono">-${totalDescuentos.toFixed(2)}</span>
                          </div>
                        )}

                        <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex justify-between items-baseline font-bold text-slate-900 dark:text-white">
                          <span className="text-xs uppercase tracking-tight">Neto a Pagar:</span>
                          <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                            ${nomina.netoAPagar.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {nomina.notas && (
                        <p className="text-[11px] text-slate-400 italic mt-2 line-clamp-1">
                          "{nomina.notas}"
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => setSelectedNominaForReceipt(nomina)}
                        className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Ver Recibo</span>
                      </button>

                      <button
                        onClick={() => {
                          if (confirm(`¿Eliminar el registro de nómina de ${nomina.empleadoNombre}?`)) {
                            onEliminarNomina(nomina.id);
                            showToast('Registro de nómina eliminado');
                          }
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
                        title="Eliminar registro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 2: NUEVO PAGO SALARIAL (FORMULARIO)
      ======================================================== */}
      {activeTab === 'nuevo' && (
        <form onSubmit={handleSubmitNomina} className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-6">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Datos del Colaborador y Período
              </h3>
              <p className="text-xs text-slate-500">
                Selecciona al empleado y establece los detalles del cálculo salarial.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Empleado Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Empleado *</span>
                  {employeeOptions.length > 0 && (
                    <span className="text-[10px] text-slate-400 font-normal">
                      {employeeOptions.length} registrados
                    </span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={empleadoNombre}
                    onChange={e => setEmpleadoNombre(e.target.value)}
                    placeholder="Ej. Juan Pérez o selecciona..."
                    list="empleados-list"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <datalist id="empleados-list">
                    {employeeOptions.map((emp, i) => (
                      <option key={i} value={emp.nombre}>
                        {emp.nombre} ({emp.puesto})
                      </option>
                    ))}
                  </datalist>
                </div>
                {/* Quick suggestions pills */}
                {employeeOptions.length > 0 && !empleadoNombre && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {employeeOptions.slice(0, 4).map((emp, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => handleSelectEmployee(emp.nombre)}
                        className="text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        {emp.nombre}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Puesto */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Puesto o Cargo
                </label>
                <select
                  value={empleadoPuesto}
                  onChange={e => setEmpleadoPuesto(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
                >
                  {PUESTOS_PREDETERMINADOS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              {/* Tipo de Período */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Frecuencia de Pago
                </label>
                <select
                  value={tipoPeriodo}
                  onChange={e => setTipoPeriodo(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
                >
                  <option value="SEMANAL">Semanal (7 días)</option>
                  <option value="QUINCENAL">Quincenal (15 días)</option>
                  <option value="MENSUAL">Mensual</option>
                </select>
              </div>

              {/* Fecha de Pago */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Fecha de Emisión / Pago *
                </label>
                <input
                  type="date"
                  required
                  value={fechaPago}
                  onChange={e => setFechaPago(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* Período Inicio */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Fecha Inicio del Período
                </label>
                <input
                  type="date"
                  required
                  value={periodoInicio}
                  onChange={e => setPeriodoInicio(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* Período Fin */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Fecha Fin del Período
                </label>
                <input
                  type="date"
                  required
                  value={periodoFin}
                  onChange={e => setPeriodoFin(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Salario Base Input */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <label className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-tight block mb-2">
                Salario Ordinario / Base ($ MXN) *
              </label>
              <div className="relative max-w-sm">
                <DollarSign className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={salarioBase}
                  onChange={e => setSalarioBase(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl text-base font-black text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          {/* CONCEPT BUILDER (BONOS Y DESCUENTOS) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-6">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Conceptos Adicionales (Bonos y Descuentos)
                </h3>
                <p className="text-xs text-slate-500">
                  Agrega percepciones extras (asistencia, horas extras, kilos repartidos) o deducciones (préstamos, anticipos, faltas).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 font-mono">
                  +{totalPercepciones.toFixed(2)} bonos
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 font-mono">
                  -{totalDeducciones.toFixed(2)} desc.
                </span>
              </div>
            </div>

            {/* Quick Add Concept Box */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Tipo de Concepto:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewConceptTipo('PERCEPCION');
                      setNewConceptCategoria(CATEGORIAS_BONOS[0]);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                      newConceptTipo === 'PERCEPCION'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    Bono / Percepción (+)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setNewConceptTipo('DEDUCCION');
                      setNewConceptCategoria(CATEGORIAS_DESCUENTOS[0]);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                      newConceptTipo === 'DEDUCCION'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <ArrowDownRight className="w-3.5 h-3.5" />
                    Descuento / Deducción (-)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Categoría
                  </label>
                  <select
                    value={newConceptCategoria}
                    onChange={e => setNewConceptCategoria(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
                  >
                    {(newConceptTipo === 'PERCEPCION' ? CATEGORIAS_BONOS : CATEGORIAS_DESCUENTOS).map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Monto ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newConceptMonto}
                    onChange={e => setNewConceptMonto(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Detalle / Observación (Opcional)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newConceptDescripcion}
                      onChange={e => setNewConceptDescripcion(e.target.value)}
                      placeholder="Ej. 120 kg extra entregados"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddConcept}
                      className="px-3 py-2 bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity shrink-0 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Agregar
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Concepts Table / List */}
            {conceptos.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Conceptos asignados a este pago:
                </h4>
                <div className="space-y-1.5">
                  {conceptos.map(conc => (
                    <div
                      key={conc.id}
                      className={`flex items-center justify-between p-3 rounded-xl border text-xs ${
                        conc.tipo === 'PERCEPCION'
                          ? 'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-50/50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-800/40 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {conc.tipo === 'PERCEPCION' ? (
                          <ArrowUpRight className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <ArrowDownRight className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                        <div>
                          <span className="font-bold">{conc.categoria}</span>
                          {conc.descripcion && conc.descripcion !== conc.categoria && (
                            <span className="text-slate-500 dark:text-slate-400 text-[11px] ml-2">
                              ({conc.descripcion})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-sm">
                          {conc.tipo === 'PERCEPCION' ? '+' : '-'}${conc.monto.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveConcept(conc.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          title="Quitar concepto"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* PAYMENT METHOD & FINAL CALCULATION CARD */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Método y Registro de Pago
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Método de Pago
                  </label>
                  <select
                    value={metodoPago}
                    onChange={e => setMetodoPago(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
                  >
                    <option value="EFECTIVO">Efectivo</option>
                    <option value="TRANSFERENCIA">Transferencia Bancaria (SPEI)</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Estado
                  </label>
                  <select
                    value={estadoPago}
                    onChange={e => setEstadoPago(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
                  >
                    <option value="PAGADO">Pagado / Liquidado</option>
                    <option value="PENDIENTE">Pendiente de Pago</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Folio / Referencia de Transferencia (Opcional)
                  </label>
                  <input
                    type="text"
                    value={comprobanteRef}
                    onChange={e => setComprobanteRef(e.target.value)}
                    placeholder="Ej. SPEI 839210 o Folio 104"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Notas o Acuerdos
                  </label>
                  <input
                    type="text"
                    value={notas}
                    onChange={e => setNotas(e.target.value)}
                    placeholder="Ej. Liquidación semanal acordada"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Resumen Final Card */}
            <div className="bg-emerald-950 text-white rounded-3xl p-6 shadow-lg flex flex-col justify-between space-y-6">
              <div>
                <span className="text-[10px] font-mono tracking-widest text-emerald-400 uppercase font-bold">
                  Resumen de Liquidación
                </span>
                <h4 className="text-lg font-black mt-1">
                  {empleadoNombre || 'Empleado por definir'}
                </h4>
                <p className="text-xs text-emerald-300/80">
                  {empleadoPuesto} • {tipoPeriodo}
                </p>

                <div className="mt-6 space-y-2 text-xs border-t border-emerald-800/60 pt-4">
                  <div className="flex justify-between text-emerald-200">
                    <span>Sueldo Base:</span>
                    <span className="font-mono font-bold">${parsedSalarioBase.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-emerald-400">
                    <span>(+) Percepciones / Bonos:</span>
                    <span className="font-mono font-bold">+${totalPercepciones.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-rose-300">
                    <span>(-) Deducciones / Descuentos:</span>
                    <span className="font-mono font-bold">-${totalDeducciones.toFixed(2)}</span>
                  </div>

                  <div className="pt-3 border-t border-emerald-800 flex justify-between items-baseline">
                    <span className="text-xs font-black uppercase tracking-wider text-white">
                      Neto a Pagar:
                    </span>
                    <span className="text-2xl font-black text-emerald-300 font-mono">
                      ${netoAPagar.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="submit"
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  Emitir y Guardar Nómina
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('lista')}
                  className="w-full py-2 text-xs font-semibold text-emerald-300 hover:text-white transition-colors cursor-pointer text-center"
                >
                  Cancelar y Volver a la Lista
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* ========================================================
          TAB 3: REPORTE MENSUAL PARA EL ADMINISTRADOR
      ======================================================== */}
      {activeTab === 'reporte' && (
        <div className="space-y-6">
          {/* Month & Year Selector Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Período del Reporte
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <select
                    value={reportMonth}
                    onChange={e => setReportMonth(parseInt(e.target.value, 10))}
                    className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-black text-slate-900 dark:text-white cursor-pointer"
                  >
                    {MESES.map((m, idx) => (
                      <option key={idx} value={idx}>{m}</option>
                    ))}
                  </select>

                  <select
                    value={reportYear}
                    onChange={e => setReportYear(parseInt(e.target.value, 10))}
                    className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-black text-slate-900 dark:text-white cursor-pointer"
                  >
                    {[2024, 2025, 2026, 2027, 2028].map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Actions for Monthly Report */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCopySummary}
                className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                title="Copiar texto resumen"
              >
                <Share2 className="w-4 h-4" />
                <span>Copiar Resumen</span>
              </button>

              <button
                onClick={handleExportCSV}
                className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                title="Descargar archivo para Excel"
              >
                <Download className="w-4 h-4" />
                <span>Descargar CSV</span>
              </button>

              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Reporte</span>
              </button>
            </div>
          </div>

          {/* Financial KPI Cards for the Month */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Total Nómina Neta</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                ${monthlyData.totalNeto.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Egresos reales pagados a empleados
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Sueldos Base</span>
                <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                ${monthlyData.totalBase.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Salarios ordinarios acordados
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Bonos / Percepciones</span>
                <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
              <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                +${monthlyData.totalBonos.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Puntualidad, kilos e incentivos
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Descuentos Aplicados</span>
                <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                  <ArrowDownRight className="w-4 h-4" />
                </div>
              </div>
              <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
                -${monthlyData.totalDeducciones.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Anticipos, faltas o préstamos
              </p>
            </div>
          </div>

          {/* Consolidated Summary by Employee */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Desglose Consolidado por Colaborador
                </h3>
                <p className="text-xs text-slate-500">
                  Total acumulado percibido por cada trabajador durante {MESES[reportMonth]} de {reportYear}.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-400">
                {monthlyData.employeeSummary.length} empleados
              </span>
            </div>

            {monthlyData.employeeSummary.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                No hay pagos registrados en este mes.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      <th className="pb-3 pl-2">Empleado</th>
                      <th className="pb-3">Puesto</th>
                      <th className="pb-3 text-center">Pagos Emitidos</th>
                      <th className="pb-3 text-right">Salario Base</th>
                      <th className="pb-3 text-right text-emerald-600 dark:text-emerald-400">Bonos (+)</th>
                      <th className="pb-3 text-right text-rose-600 dark:text-rose-400">Descuentos (-)</th>
                      <th className="pb-3 text-right pr-2">Total Neto Pagado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {monthlyData.employeeSummary.map((emp, i) => (
                      <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="py-3 pl-2 font-bold text-slate-900 dark:text-white">
                          {emp.nombre}
                        </td>
                        <td className="py-3 text-slate-500">
                          {emp.puesto}
                        </td>
                        <td className="py-3 text-center">
                          <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full font-mono font-bold">
                            {emp.pagosCount}
                          </span>
                        </td>
                        <td className="py-3 text-right font-mono">
                          ${emp.totalBase.toFixed(2)}
                        </td>
                        <td className="py-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          +${emp.totalBonos.toFixed(2)}
                        </td>
                        <td className="py-3 text-right font-mono text-rose-600 dark:text-rose-400">
                          -${emp.totalDeducciones.toFixed(2)}
                        </td>
                        <td className="py-3 pr-2 text-right font-mono font-black text-slate-900 dark:text-white text-sm">
                          ${emp.totalNeto.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 dark:border-slate-700 font-black text-slate-900 dark:text-white">
                      <td colSpan={2} className="pt-3 pl-2 uppercase">TOTAL MES</td>
                      <td className="pt-3 text-center font-mono">{monthlyData.totalPagos}</td>
                      <td className="pt-3 text-right font-mono">${monthlyData.totalBase.toFixed(2)}</td>
                      <td className="pt-3 text-right font-mono text-emerald-600 dark:text-emerald-400">+${monthlyData.totalBonos.toFixed(2)}</td>
                      <td className="pt-3 text-right font-mono text-rose-600 dark:text-rose-400">-${monthlyData.totalDeducciones.toFixed(2)}</td>
                      <td className="pt-3 pr-2 text-right font-mono text-emerald-600 dark:text-emerald-400 text-base">${monthlyData.totalNeto.toFixed(2)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL DE RECIBO / COMPROBANTE DE PAGO
      ======================================================== */}
      <AnimatePresence>
        {selectedNominaForReceipt && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 print:shadow-none print:border-none"
            >
              {/* Receipt Header */}
              <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-[10px] font-mono tracking-widest text-emerald-600 font-bold uppercase">
                    Comprobante de Pago Salarial
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    {config.nombreTortilleria}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Folio: {selectedNominaForReceipt.id}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedNominaForReceipt(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg print:hidden cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Employee and Period Info */}
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/60">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Colaborador:</span>
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    {selectedNominaForReceipt.empleadoNombre}
                  </span>
                  <span className="text-slate-500 text-[11px] block">
                    {selectedNominaForReceipt.empleadoPuesto}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Fecha Emisión:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {selectedNominaForReceipt.fechaPago}
                  </span>
                  <span className="text-slate-500 text-[11px] block mt-0.5">
                    Período: {selectedNominaForReceipt.periodoInicio} al {selectedNominaForReceipt.periodoFin}
                  </span>
                </div>
              </div>

              {/* Concepts Breakdown */}
              <div className="space-y-3 text-xs">
                <div className="font-black text-slate-900 dark:text-white uppercase tracking-tight text-[11px] pb-1 border-b border-slate-100 dark:border-slate-800">
                  Desglose Salarial
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between font-medium text-slate-700 dark:text-slate-300">
                    <span>Sueldo Base Ordinario ({selectedNominaForReceipt.tipoPeriodo})</span>
                    <span className="font-mono font-bold">${selectedNominaForReceipt.salarioBase.toFixed(2)}</span>
                  </div>

                  {/* Bonos */}
                  {(selectedNominaForReceipt.conceptos || [])
                    .filter(c => c.tipo === 'PERCEPCION')
                    .map(c => (
                      <div key={c.id} className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium pl-2 border-l-2 border-emerald-500">
                        <span>(+) {c.categoria} {c.descripcion && c.descripcion !== c.categoria ? `- ${c.descripcion}` : ''}</span>
                        <span className="font-mono">+${c.monto.toFixed(2)}</span>
                      </div>
                    ))}

                  {/* Descuentos */}
                  {(selectedNominaForReceipt.conceptos || [])
                    .filter(c => c.tipo === 'DEDUCCION')
                    .map(c => (
                      <div key={c.id} className="flex justify-between text-rose-600 dark:text-rose-400 font-medium pl-2 border-l-2 border-rose-500">
                        <span>(-) {c.categoria} {c.descripcion && c.descripcion !== c.categoria ? `- ${c.descripcion}` : ''}</span>
                        <span className="font-mono">-${c.monto.toFixed(2)}</span>
                      </div>
                    ))}
                </div>

                {/* Total Box */}
                <div className="pt-3 border-t-2 border-slate-200 dark:border-slate-700 flex justify-between items-baseline">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white block">
                      Total Neto a Recibir:
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Método: {selectedNominaForReceipt.metodoPago} {selectedNominaForReceipt.comprobanteRef ? `• Ref: ${selectedNominaForReceipt.comprobanteRef}` : ''}
                    </span>
                  </div>
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                    ${selectedNominaForReceipt.netoAPagar.toFixed(2)} MXN
                  </span>
                </div>
              </div>

              {/* Signatures Area */}
              <div className="pt-6 grid grid-cols-2 gap-6 border-t border-slate-100 dark:border-slate-800 text-center text-[10px] text-slate-500">
                <div className="space-y-4">
                  <div className="border-b border-slate-300 dark:border-slate-700 pb-8" />
                  <p className="font-bold text-slate-700 dark:text-slate-300">Firma del Colaborador</p>
                  <p className="text-[9px]">Recibí de conformidad</p>
                </div>
                <div className="space-y-4">
                  <div className="border-b border-slate-300 dark:border-slate-700 pb-8" />
                  <p className="font-bold text-slate-700 dark:text-slate-300">Vo.Bo. Administrador</p>
                  <p className="text-[9px]">Autorizado por gerencia</p>
                </div>
              </div>

              {/* Receipt Modal Buttons */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800 print:hidden">
                <button
                  onClick={() => {
                    const text = `📄 RECIBO DE NÓMINA - ${config.nombreTortilleria}
Empleado: ${selectedNominaForReceipt.empleadoNombre} (${selectedNominaForReceipt.empleadoPuesto})
Fecha: ${selectedNominaForReceipt.fechaPago}
Período: ${selectedNominaForReceipt.periodoInicio} al ${selectedNominaForReceipt.periodoFin}
Sueldo Base: $${selectedNominaForReceipt.salarioBase.toFixed(2)}
Bonos: +$${selectedNominaForReceipt.totalPercepciones.toFixed(2)}
Deducciones: -$${selectedNominaForReceipt.totalDeducciones.toFixed(2)}
TOTAL NETO RECIBIDO: $${selectedNominaForReceipt.netoAPagar.toFixed(2)} MXN
Método: ${selectedNominaForReceipt.metodoPago}
`;
                    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
                    window.open(url, '_blank');
                  }}
                  className="px-3.5 py-2 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  WhatsApp
                </button>

                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir Recibo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
