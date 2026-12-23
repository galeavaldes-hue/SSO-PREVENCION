import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  BarChart3,
  TrendingUp,
  Users,
  Briefcase,
  FileCheck,
  FilePlus2,
  Scale,
  FileSpreadsheet,
  AlertTriangle,
  Shield,
  BookOpen,
  CheckSquare,
  Zap,
  AlertCircle,
  ClipboardList,
  Flame,
  Siren,
  RotateCcw,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  Eraser,
  Activity,
  ChevronDown,
  ChevronRight,
  Search,
  Building2,
  Globe,
  Monitor,
  SlidersHorizontal,
  Crown,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useSso } from '../lib/ssoStore';
import { useSsoAuth } from '../lib/ssoAuthStore';

type ThemeMode = 'sap' | 'light' | 'dark';

const NAV_GROUPS = [
  {
    id: 'resumen',
    label: 'Resumen Ejecutivo',
    items: [
      { to: '/dashboard', label: 'Dashboard SSO', icon: BarChart3 },
      { to: '/indicadores', label: 'Indicadores (IF / IG / TA)', icon: TrendingUp },
    ],
  },
  {
    id: 'personas',
    label: 'Personas y Contratistas',
    items: [
      { to: '/trabajadores', label: 'Trabajadores', icon: Users },
      { to: '/contratistas', label: 'Empresas Contratistas (DS 76)', icon: Briefcase },
      { to: '/usuarios', label: 'Usuarios & Invitaciones', icon: Users },
    ],
  },
  {
    id: 'documentos',
    label: 'Documentos y Normativa',
    items: [
      { to: '/documental', label: 'Control Documental & Archivo', icon: FileCheck },
      { to: '/creador-documentos', label: 'Creador de Documentos', icon: FilePlus2 },
      { to: '/normativo', label: 'Cumplimiento Normativo', icon: Scale },
      { to: '/reportes', label: 'Centro de Reportes', icon: FileSpreadsheet },
    ],
  },
  {
    id: 'terreno',
    label: 'Prevención en Terreno',
    items: [
      { to: '/riesgos', label: 'Gestión de Riesgos (IPER)', icon: AlertTriangle },
      { to: '/epp', label: 'EPP Certificados', icon: Shield },
      { to: '/charlas', label: 'Charlas & Capacitaciones', icon: BookOpen },
      { to: '/inspecciones', label: 'Inspecciones & Auditorías', icon: CheckSquare },
    ],
  },
  {
    id: 'incidentes',
    label: 'Incidentes y Emergencias',
    items: [
      { to: '/reporte-flash', label: 'Reporte Flash / DIAT', icon: Zap },
      { to: '/incidentes', label: 'Incidentes / Accidentes', icon: AlertCircle },
      { to: '/hallazgos', label: 'Hallazgos & Acciones', icon: ClipboardList },
      { to: '/extintores', label: 'Extintores & Equipos', icon: Flame },
      { to: '/emergencias', label: 'Emergencias & Simulacros', icon: Siren },
    ],
  },
];

const SUPER_ADMIN_ITEMS = [
  { to: '/super-admin', label: 'Empresas, Usuarios & Invitar', icon: Crown },
  { to: '/super-admin/actividad', label: 'Log de Actividad', icon: Activity },
];

export default function SsoLayout() {
  const { kpis, resetDemo, startBlankWorkspace } = useSso();
  const {
    currentUser,
    isSuperAdmin,
    companies,
    activeCompany,
    setActiveCompanyId,
    loginSuperAdminDirect,
    logout,
    logActivity,
  } = useSsoAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('gaval_sso_theme') as ThemeMode | null;
      if (saved === 'sap' || saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'sap';
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('gaval_sso_sidebar_collapsed');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    superadmin: true,
    resumen: true,
    personas: true,
    documentos: true,
    terreno: true,
    incidentes: true,
  });

  const [mobileOpen, setMobileOpen] = useState(false);
  const [moduleSearch, setModuleSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const headerMenusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove('dark', 'theme-sap');
    if (theme === 'dark') {
      html.classList.add('dark');
    } else if (theme === 'sap') {
      html.classList.add('theme-sap');
    }
    try {
      localStorage.setItem('gaval_sso_theme', theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('gaval_sso_sidebar_collapsed', String(sidebarCollapsed));
    } catch {}
  }, [sidebarCollapsed]);

  useEffect(() => {
    logActivity(location.pathname, 'Visita de Módulo');
  }, [location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (headerMenusRef.current && !headerMenusRef.current.contains(e.target as Node)) {
        setActionsMenuOpen(false);
        setThemeMenuOpen(false);
        setUserMenuOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const allSearchableModules = useMemo(() => {
    const base = NAV_GROUPS.flatMap((g) =>
      g.items.map((i) => ({ ...i, group: g.label }))
    );
    if (isSuperAdmin) {
      return [
        ...SUPER_ADMIN_ITEMS.map((i) => ({ ...i, group: 'Súper Administrador' })),
        ...base,
      ];
    }
    return base;
  }, [isSuperAdmin]);

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return [];
    return allSearchableModules.filter(
      (m) => m.label.toLowerCase().includes(q) || m.group.toLowerCase().includes(q)
    );
  }, [moduleSearch, allSearchableModules]);

  const userInitials = useMemo(() => {
    const name = (currentUser?.nombre || 'GA').trim();
    const parts = name.split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }, [currentUser?.nombre]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleResetDemo = () => {
    setActionsMenuOpen(false);
    Swal.fire({
      title: '¿Cargar / Restablecer Datos Demo?',
      text: 'Se cargarán los registros ficticios de demostración en tu entorno actual.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, cargar Demo',
      cancelButtonText: 'Cancelar',
    }).then((res) => {
      if (res.isConfirmed) {
        resetDemo();
        Swal.fire({ icon: 'success', title: 'Datos Demo cargados', timer: 1300, showConfirmButton: false });
      }
    });
  };

  const handleStartBlank = () => {
    setActionsMenuOpen(false);
    Swal.fire({
      title: '¿Empezar en Blanco (Desde Cero)?',
      text: 'Se limpiarán los datos demostrativos para que puedas ingresar tus propios trabajadores, documentos y empresas desde cero.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, dejar en blanco',
      cancelButtonText: 'Cancelar',
    }).then((res) => {
      if (res.isConfirmed) {
        startBlankWorkspace();
        Swal.fire({ icon: 'success', title: 'Entorno en blanco listo', timer: 1300, showConfirmButton: false });
      }
    });
  };

  const handleSwitchToSuperAdmin = () => {
    setUserMenuOpen(false);
    if (!isSuperAdmin) {
      loginSuperAdminDirect();
    }
    setTimeout(() => navigate('/super-admin'), 50);
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div
        className={`flex flex-col h-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        {/* Cabecera de marca limpia */}
        <div
          className={`h-14 border-b border-slate-200 dark:border-slate-800 flex items-center shrink-0 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
            title="GAVAL SSO — Prevención & Normativa"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-700 dark:bg-slate-700 flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            {!collapsed && (
              <div className="text-left min-w-0">
                <p className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100 leading-none truncate">
                  GAVAL SSO
                </p>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  Prevención &amp; Normativa
                </p>
              </div>
            )}
          </button>
          {isMobile && (
            <button
              type="button"
              className="text-slate-500 hover:text-slate-800 dark:text-slate-400 p-1"
              onClick={() => setMobileOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navegación desplegable */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-3">
          {/* Bloque Súper Administrador */}
          <div>
            {!collapsed && (
              <button
                type="button"
                onClick={() => toggleGroup('superadmin')}
                className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-800 dark:text-slate-400 cursor-pointer"
              >
                <span>Súper Administrador</span>
                {openGroups.superadmin ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </button>
            )}
            {(collapsed || openGroups.superadmin) && (
              <div className="space-y-0.5 mt-1">
                {isSuperAdmin ? (
                  SUPER_ADMIN_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/super-admin'}
                        title={item.label}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center ${
                            collapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-2.5 py-2'
                          } rounded-lg text-xs font-medium transition-colors ${
                            isActive
                              ? 'sso-nav-active bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    );
                  })
                ) : (
                  <button
                    type="button"
                    onClick={handleSwitchToSuperAdmin}
                    title="Ingresar a Súper Administrador (Gabriel Avalos)"
                    className={`sso-nav-item w-full flex items-center ${
                      collapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-2.5 py-2'
                    } rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer`}
                  >
                    <Crown className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">Panel Súper Admin</span>}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-slate-200/80 dark:border-slate-800" />

          {/* Grupos funcionales */}
          {NAV_GROUPS.map((group) => (
            <div key={group.id}>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300 cursor-pointer"
                >
                  <span className="truncate">{group.label}</span>
                  {openGroups[group.id] ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              )}
              {(collapsed || openGroups[group.id]) && (
                <div className="space-y-0.5 mt-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        title={item.label}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center ${
                            collapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-2.5 py-2'
                          } rounded-lg text-xs font-medium transition-colors ${
                            isActive
                              ? 'sso-nav-active bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* Pie discreto del sidebar expandido */}
        {!collapsed && (
          <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="truncate font-medium">{currentUser?.nombre}</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300 shrink-0">
              SSO {kpis.ssoScore}%
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="sso-app-shell min-h-screen flex bg-[#f4f6f9] dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      {/* Sidebar Desktop colapsable */}
      <aside className="hidden lg:block shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* Columna principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Barra superior limpia y unificada estilo Pulser / SAP */}
        <header
          ref={headerMenusRef}
          className="sticky top-0 z-30 h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-3"
        >
          {/* Izquierda: Toggle sidebar + Buscador + Selector de Empresa */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {/* Botón hamburguesa: en desktop colapsa/expande, en móvil abre drawer */}
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 1024) {
                  setSidebarCollapsed((prev) => !prev);
                } else {
                  setMobileOpen(true);
                }
              }}
              className="sap-header-btn p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              title={sidebarCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Buscador rápido de módulos */}
            <div className="relative hidden md:block w-56 lg:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={moduleSearch}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setModuleSearch(e.target.value)}
                placeholder="Buscar módulo..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none focus:border-slate-400"
              />
              {searchFocused && filteredModules.length > 0 && (
                <div className="sap-dropdown absolute left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-1 max-h-64 overflow-y-auto z-50">
                  {filteredModules.map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.to}
                        type="button"
                        onClick={() => {
                          navigate(m.to);
                          setModuleSearch('');
                          setSearchFocused(false);
                        }}
                        className="w-full px-3 py-2 text-left text-xs flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">{m.label}</p>
                          <p className="text-[10px] text-slate-400 truncate">{m.group}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selector de Empresa Activa */}
            <div className="flex items-center gap-1.5 min-w-0 max-w-xs">
              <Building2 className="w-4 h-4 text-slate-400 hidden sm:block shrink-0" />
              <select
                value={activeCompany.id}
                onChange={(e) => setActiveCompanyId(e.target.value)}
                className="w-full max-w-[230px] sm:max-w-[260px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-100 outline-none cursor-pointer truncate"
                title="Cambiar empresa o entorno activo"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} {c.modoInicial === 'blanco' ? '(Limpio)' : '(Demo)'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Derecha: Menú Acciones + Selector Tema (SAP/Claro/Oscuro) + Perfil/Súper Admin */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Menú desplegable de Acciones (mantiene el 100% de funciones sin saturar el header) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setActionsMenuOpen((p) => !p);
                  setThemeMenuOpen(false);
                  setUserMenuOpen(false);
                }}
                className="sap-header-btn px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Acciones</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {actionsMenuOpen && (
                <div className="sap-dropdown absolute right-0 mt-1.5 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-1.5 z-50 text-xs">
                  <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Accesos Rápidos
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      navigate('/creador-documentos');
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <FilePlus2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Crear Documento</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      navigate('/usuarios');
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    <span>Invitar Usuario</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      navigate('/portal');
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5 text-slate-500" />
                    <span>Portal de Ventas</span>
                  </button>
                  <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                  <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Datos del Entorno
                  </p>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                    <span>Cargar Datos Demo</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStartBlank}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5 text-slate-500" />
                    <span>Vaciar Datos (En Blanco)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Selector de Tema (SAP / Claro / Oscuro) idéntico a Pulser */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setThemeMenuOpen((p) => !p);
                  setActionsMenuOpen(false);
                  setUserMenuOpen(false);
                }}
                className="sap-header-btn px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Cambiar estilo visual (SAP / Claro / Oscuro)"
              >
                {theme === 'sap' ? (
                  <Monitor className="w-3.5 h-3.5" />
                ) : theme === 'dark' ? (
                  <Moon className="w-3.5 h-3.5" />
                ) : (
                  <Sun className="w-3.5 h-3.5" />
                )}
                <span>{theme === 'sap' ? 'SAP' : theme === 'dark' ? 'Oscuro' : 'Claro'}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {themeMenuOpen && (
                <div className="sap-dropdown absolute right-0 mt-1.5 w-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-1 z-50 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('sap');
                      setThemeMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
                      theme === 'sap' ? 'font-bold text-slate-900' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Formato SAP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('light');
                      setThemeMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
                      theme === 'light' ? 'font-bold text-slate-900' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Modo Claro</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('dark');
                      setThemeMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
                      theme === 'dark' ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Modo Oscuro</span>
                  </button>
                </div>
              )}
            </div>

            {/* Menú de Usuario + Súper Administrador */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((p) => !p);
                  setActionsMenuOpen(false);
                  setThemeMenuOpen(false);
                }}
                className="sap-header-btn pl-1.5 pr-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded-md bg-slate-700 text-white text-[10px] font-bold flex items-center justify-center">
                  {userInitials}
                </span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {userMenuOpen && (
                <div className="sap-dropdown absolute right-0 mt-1.5 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-2 z-50 text-xs">
                  <div className="px-3 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                      {currentUser?.nombre}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{currentUser?.email}</p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-semibold">
                        {isSuperAdmin ? 'Súper Administrador' : currentUser?.rolNombre || 'Usuario'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Score: {kpis.ssoScore}%
                      </span>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={handleSwitchToSuperAdmin}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                    >
                      <Crown className="w-3.5 h-3.5 text-slate-600" />
                      <span>
                        {isSuperAdmin ? 'Panel Súper Administrador' : 'Activar Súper Admin (Gabriel)'}
                      </span>
                    </button>
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          navigate('/super-admin/actividad');
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Activity className="w-3.5 h-3.5 text-slate-500" />
                        <span>Log de Actividad</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-1 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Contenido principal */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>

        {/* Barra de estado inferior estilo SAP (igual a Pulser TMS) */}
        <footer className="h-7 px-4 bg-[#e4edf5] dark:bg-slate-900 border-t border-[#8caecb] dark:border-slate-800 flex items-center justify-between text-[10px] font-medium text-[#2c4e70] dark:text-slate-400 select-none">
          <div className="flex items-center gap-2 truncate">
            <span className="px-1.5 py-0.5 rounded bg-[#2d5a84] text-white font-bold tracking-wider">
              {theme === 'sap' ? 'SAP' : 'SSO'}
            </span>
            <span className="font-semibold">GAVAL SSO R/3</span>
            <span>|</span>
            <span className="truncate">Empresa: {activeCompany.nombre}</span>
            <span className="hidden sm:inline">|</span>
            <span className="hidden sm:inline">Score SSO: {kpis.ssoScore}%</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline">
              {isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.rolNombre?.toUpperCase()}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              En Línea
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
