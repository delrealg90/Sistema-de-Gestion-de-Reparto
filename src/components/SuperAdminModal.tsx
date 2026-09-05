import React, { useState, useEffect, useMemo } from 'react';
import { 
  ShieldCheck, 
  Users, 
  Building2, 
  Activity, 
  RefreshCw, 
  Search, 
  X, 
  Mail, 
  Clock, 
  AlertCircle,
  KeyRound
} from 'lucide-react';
import { fetchPlatformOverview, PlatformOverview, GlobalUserStats, GlobalTenantStats, loginWithGoogle } from '../lib/firebase';
import { UserAccount } from '../types';

interface SuperAdminViewProps {
  currentUser: UserAccount | null;
  onClose?: () => void;
  isModal?: boolean;
}

export function SuperAdminView({ currentUser, onClose, isModal = false }: SuperAdminViewProps) {
  const [data, setData] = useState<PlatformOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'usuarios' | 'tenants'>('usuarios');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'todos' | 'hoy' | 'semana' | 'admin'>('todos');
  const [authenticating, setAuthenticating] = useState<boolean>(false);

  const isSuperAdminEmail = useMemo(() => {
    return currentUser?.email?.toLowerCase().trim() === 'delrealg90@gmail.com';
  }, [currentUser]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await fetchPlatformOverview();
      setData(overview);
    } catch (err: any) {
      console.error("Error loading SuperAdmin stats:", err);
      if (err?.code === 'permission-denied' || err?.message?.includes('Missing or insufficient permissions')) {
        setError('Acceso restringido: Se requieren permisos de SuperAdmin vinculados a delrealg90@gmail.com. Si estás en una sesión demo, inicia sesión con tu cuenta de Google.');
      } else {
        setError(err?.message || 'No se pudieron obtener las estadísticas de Firestore.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser]);

  // Format relative time helper
  const formatTimeAgo = (isoString?: string) => {
    if (!isoString) return 'Sin registro';
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Fecha inválida';

    const now = Date.now();
    const diffMs = now - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Hace un momento';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours} h`;
    if (diffDays === 1) return 'Ayer';
    if (diffDays < 7) return `Hace ${diffDays} días`;

    return date.toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const handleGoogleLoginSuperAdmin = async () => {
    setAuthenticating(true);
    setError(null);
    try {
      await loginWithGoogle();
      await loadData();
    } catch (e: any) {
      console.error("SuperAdmin login error:", e);
      setError(e?.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setAuthenticating(false);
    }
  };

  // Filtered users list
  const filteredUsers = useMemo(() => {
    if (!data?.users) return [];
    const query = searchQuery.toLowerCase().trim();
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const sevenDaysMs = 7 * oneDayMs;

    return data.users.filter((u: GlobalUserStats) => {
      // Search filter
      const matchesSearch = 
        !query ||
        u.nombre.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.tortilleria.toLowerCase().includes(query) ||
        u.role.toLowerCase().includes(query);

      if (!matchesSearch) return false;

      // Category tab filter
      const lastLoginTime = u.lastLoginAt ? new Date(u.lastLoginAt).getTime() : 0;
      const diff = now - lastLoginTime;

      if (filterMode === 'hoy') {
        return lastLoginTime > 0 && diff <= oneDayMs;
      }
      if (filterMode === 'semana') {
        return lastLoginTime > 0 && diff <= sevenDaysMs;
      }
      if (filterMode === 'admin') {
        return u.role.toLowerCase() === 'administrador' || u.role.toLowerCase() === 'admin';
      }

      return true;
    });
  }, [data?.users, searchQuery, filterMode]);

  // Filtered tenants list
  const filteredTenants = useMemo(() => {
    if (!data?.tenants) return [];
    const query = searchQuery.toLowerCase().trim();
    return data.tenants.filter((t: GlobalTenantStats) => {
      return (
        !query ||
        t.nombre.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query)
      );
    });
  }, [data?.tenants, searchQuery]);

  return (
    <div className={`bg-slate-900 border border-slate-800 rounded-2xl w-full flex flex-col shadow-2xl overflow-hidden text-slate-100 ${isModal ? 'max-h-[90vh]' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/90 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Panel de Estadísticas Globales
              </h2>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold rounded-full uppercase tracking-wider">
                SuperAdmin
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Métricas en tiempo real de registros y usuarios activos en Firestore
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer disabled:opacity-50"
            title="Actualizar datos en vivo"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
          {isModal && onClose && (
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        {/* Permission warning if not logged in with superadmin email */}
        {!isSuperAdminEmail && (
          <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-200 text-xs flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1">
              <div className="font-semibold text-amber-300">
                Autenticación de SuperAdmin requerida
              </div>
              <p className="text-slate-300 leading-relaxed">
                Para acceder a las métricas globales de toda la plataforma en tiempo real, debes estar autenticado con la cuenta propietaria <strong>delrealg90@gmail.com</strong>.
              </p>
              <div className="pt-1">
                <button
                  onClick={handleGoogleLoginSuperAdmin}
                  disabled={authenticating}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white text-slate-900 font-semibold rounded-lg hover:bg-slate-100 transition-all text-xs cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{authenticating ? 'Conectando...' : 'Conectar con Google (delrealg90@gmail.com)'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-300 text-xs flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Error al consultar Firestore: </span>
              {error}
            </div>
          </div>
        )}

        {/* Key Metrics Cards (KPIs) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Total Tenants */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>Tortillerías</span>
              <Building2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white">
                {loading && !data ? '...' : (data?.totalTenants ?? 0)}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">Negocios registrados</p>
            </div>
          </div>

          {/* Total Users */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>Total Cuentas</span>
              <Users className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white">
                {loading && !data ? '...' : (data?.totalUsers ?? 0)}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">Usuarios en plataforma</p>
            </div>
          </div>

          {/* Active Today */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>Activos Hoy</span>
              <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400">
                {loading && !data ? '...' : (data?.activeTodayCount ?? 0)}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">Últimas 24 horas</p>
            </div>
          </div>

          {/* Active Last 7 Days */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>Activos 7 Días</span>
              <Clock className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-indigo-400">
                {loading && !data ? '...' : (data?.active7DaysCount ?? 0)}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">En la última semana</p>
            </div>
          </div>
        </div>

        {/* Section Navigation & Filters */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between pt-2">
          {/* Tab switch */}
          <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700/80 gap-1 shrink-0">
            <button
              onClick={() => setActiveTab('usuarios')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'usuarios' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Usuarios ({data?.users?.length ?? 0})</span>
            </button>
            <button
              onClick={() => setActiveTab('tenants')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'tenants' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Tortillerías ({data?.tenants?.length ?? 0})</span>
            </button>
          </div>

          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={activeTab === 'usuarios' ? 'Buscar usuario, correo o tortillería...' : 'Buscar negocio o ID...'}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50"
            />
          </div>
        </div>

        {/* Subfilters for Users */}
        {activeTab === 'usuarios' && (
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <span className="text-[11px] text-slate-400 mr-1">Filtrar:</span>
            <button
              onClick={() => setFilterMode('todos')}
              className={`px-2.5 py-1 rounded-lg font-medium text-xs transition-all cursor-pointer ${filterMode === 'todos' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}
            >
              Todos ({data?.users?.length ?? 0})
            </button>
            <button
              onClick={() => setFilterMode('hoy')}
              className={`px-2.5 py-1 rounded-lg font-medium text-xs transition-all cursor-pointer ${filterMode === 'hoy' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}
            >
              🟢 Activos Hoy ({data?.activeTodayCount ?? 0})
            </button>
            <button
              onClick={() => setFilterMode('semana')}
              className={`px-2.5 py-1 rounded-lg font-medium text-xs transition-all cursor-pointer ${filterMode === 'semana' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}
            >
              🟡 Activos 7 Días ({data?.active7DaysCount ?? 0})
            </button>
            <button
              onClick={() => setFilterMode('admin')}
              className={`px-2.5 py-1 rounded-lg font-medium text-xs transition-all cursor-pointer ${filterMode === 'admin' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}
            >
              👑 Administradores
            </button>
          </div>
        )}

        {/* List Display */}
        {activeTab === 'usuarios' ? (
          <div className="space-y-2">
            {filteredUsers.length === 0 ? (
              <div className="text-center py-10 bg-slate-800/30 rounded-xl border border-slate-800 text-slate-400 text-xs">
                {loading ? 'Cargando usuarios...' : 'No se encontraron usuarios con los criterios seleccionados.'}
              </div>
            ) : (
              filteredUsers.map((u: GlobalUserStats) => {
                const now = Date.now();
                const lastLoginTime = u.lastLoginAt ? new Date(u.lastLoginAt).getTime() : 0;
                const diff = now - lastLoginTime;
                const isToday = lastLoginTime > 0 && diff <= 24 * 60 * 60 * 1000;
                const isWeek = lastLoginTime > 0 && diff <= 7 * 24 * 60 * 60 * 1000;

                return (
                  <div 
                    key={u.uid}
                    className="bg-slate-800/40 hover:bg-slate-800/70 border border-slate-700/50 rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center text-slate-200 font-bold shrink-0 text-sm border border-slate-600">
                        {u.nombre.charAt(0).toUpperCase()}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-slate-100 text-sm">
                            {u.nombre}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-700 text-slate-300 border border-slate-600 uppercase">
                            {u.role}
                          </span>
                          {u.authProvider === 'google.com' ? (
                            <span className="px-1.5 py-0.2 text-[9px] rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                              Google
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.2 text-[9px] rounded bg-slate-700 text-slate-400">
                              Email
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3 text-slate-500" />
                            {u.email}
                          </span>
                          <span className="flex items-center gap-1 text-slate-300">
                            <Building2 className="w-3 h-3 text-emerald-400" />
                            {u.tortilleria}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-700/50 text-right shrink-0 gap-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${isToday ? 'bg-emerald-400 animate-pulse' : isWeek ? 'bg-amber-400' : 'bg-slate-600'}`} />
                        <span className="text-[11px] font-medium text-slate-300">
                          {formatTimeAgo(u.lastLoginAt)}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500">
                        {u.createdAt ? `Creado: ${new Date(u.createdAt).toLocaleDateString('es-MX')}` : 'Sin fecha creación'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTenants.length === 0 ? (
              <div className="text-center py-10 bg-slate-800/30 rounded-xl border border-slate-800 text-slate-400 text-xs">
                {loading ? 'Cargando tortillerías...' : 'No se encontraron tortillerías registradas.'}
              </div>
            ) : (
              filteredTenants.map((t: GlobalTenantStats) => (
                <div 
                  key={t.id}
                  className="bg-slate-800/40 hover:bg-slate-800/70 border border-slate-700/50 rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-950/40 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-100 text-sm">
                          {t.nombre}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
                          {t.estado || 'Activo'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span className="text-[11px] text-slate-500 font-mono">
                          ID: {t.id}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-700/50 text-right shrink-0 gap-1">
                    <div className="flex items-center gap-1.5 text-xs text-slate-300">
                      <Users className="w-3.5 h-3.5 text-blue-400" />
                      <span className="font-semibold">{t.userCount ?? 0}</span>
                      <span className="text-slate-400">usuarios vinculados</span>
                    </div>
                    <span className="text-[10px] text-slate-500">
                      {t.createdAt ? `Alta: ${new Date(t.createdAt).toLocaleDateString('es-MX')}` : 'Sin fecha de alta'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-5 py-3 border-t border-slate-800 bg-slate-900/90 text-xs text-slate-400 shrink-0">
        <div>
          {data?.lastUpdated && (
            <span>Última sincronización: {new Date(data.lastUpdated).toLocaleTimeString('es-MX')}</span>
          )}
        </div>
        {isModal && onClose && (
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold cursor-pointer transition-all"
          >
            Cerrar
          </button>
        )}
      </div>
    </div>
  );
}

interface SuperAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
}

export default function SuperAdminModal({ isOpen, onClose, currentUser }: SuperAdminModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div 
        className="w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <SuperAdminView currentUser={currentUser} onClose={onClose} isModal={true} />
      </div>
    </div>
  );
}
