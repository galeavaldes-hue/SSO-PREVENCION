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
  Pin,
  PinOff,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useSso } from '../lib/ssoStore';
import { useSsoAuth } from '../lib/ssoAuthStore';

type ThemeMode = 'sap' | 'light' | 'dark';

const NAV_GROUPS = [
  {
    id: 'resumen',
    label: 'Resumen Ejecutivo',
    icon: BarChart3,
    items: [
      { to: '/dashboard', label: 'Dashboard SSO', icon: BarChart3 },
      { to: '/indicadores', label: 'Indicadores (IF / IG / TA)', icon: TrendingUp },
    ],
  },
  {
    id: 'personas',
    label: 'Personas y Contratistas',
    icon: Users,
    items: [
      { to: '/trabajadores', label: 'Trabajadores', icon: Users },
      { to: '/contratistas', label: 'Empresas Contratistas (DS 76)', icon: Briefcase },
      { to: '/usuarios', label: 'Usuarios & Invitaciones', icon: Users },
    ],
  },
  {
    id: 'documentos',
    label: 'Documentos y Normativa',
    icon: FileCheck,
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
    icon: Shield,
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
    icon: AlertCircle,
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
    logout,
    logActivity,
    updateLogDuration,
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

  // Menú lateral: inicia compacto por defecto (no anclado), igual que PULSER TMS
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gaval_sso_sidebar_pinned') === 'true';
    } catch {
      return false;
    }
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const enterTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSidebarVisible = sidebarPinned || sidebarOpen || isHovered;

  const findActiveGroupId = (pathname: string): string | null => {
    if (pathname.startsWith('/super-admin')) return 'superadmin';
    for (const g of NAV_GROUPS) {
      if (g.items.some((it) => pathname === it.to || pathname.startsWith(`${it.to}/`))) {
        return g.id;
      }
    }
    return null;
  };

  // Solo el módulo donde trabaja el usuario parte abierto; los demás parten compactos
  const [expandedGroups, setExpandedGroups] = useState<string[]>(() => {
    const active = findActiveGroupId(location.pathname);
    return active ? [active] : [];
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
      localStorage.setItem('gaval_sso_sidebar_pinned', String(sidebarPinned));
    } catch {}
  }, [sidebarPinned]);

  useEffect(() => {
    const p = location.pathname;
    const active = findActiveGroupId(p);
    if (active) {
      setExpandedGroups([active]);
    }
    // Ignorar '/' que redirige inmediatamente a '/dashboard' para no duplicar registros
    if (p === '/' || p === '') return;

    const MODULE_LABELS: Record<string, string> = {
      '/dashboard': 'Dashboard SSO',
      '/indicadores': 'Indicadores KPIs',
      '/reportes': 'Reportes Ejecutivos',
      '/trabajadores': 'Trabajadores',
      '/contratistas': 'Contratistas',
      '/documental': 'Control Documental',
      '/creador-documentos': 'Creador de Documentos',
      '/normativo': 'Cumplimiento Normativo',
      '/riesgos': 'Matriz de Riesgos (IPER)',
      '/epp': 'Gestión de EPP',
      '/charlas': 'Charlas & Capacitaciones',
      '/inspecciones': 'Inspecciones & Auditorías',
      '/reporte-flash': 'Reporte Flash',
      '/incidentes': 'Incidentes & Accidentes',
      '/hallazgos': 'Hallazgos & Acciones',
      '/extintores': 'Extintores & Equipos',
      '/emergencias': 'Emergencias',
      '/usuarios': 'Usuarios & Invitaciones',
      '/super-admin': 'Súper Administrador',
      '/super-admin/actividad': 'Log de Actividad',
    };

    const label = MODULE_LABELS[p] || p;
    const logId = logActivity(label, 'Visita de Módulo', p);
    const startTs = Date.now();

    const flushDuration = () => {
      const secs = Math.round((Date.now() - startTs) / 1000);
      if (secs >= 2) updateLogDuration(logId, secs);
    };

    const timer = setInterval(flushDuration, 15000);
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushDuration();
    };
    window.addEventListener('pagehide', flushDuration);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(timer);
      window.removeEventListener('pagehide', flushDuration);
      document.removeEventListener('visibilitychange', handleVisibility);
      flushDuration();
    };
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      if (enterTimeoutRef.current) clearTimeout(enterTimeoutRef.current);
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    if (sidebarPinned) return;
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    if (enterTimeoutRef.current) clearTimeout(enterTimeoutRef.current);
    // Retardo suave de intención (130ms) idéntico a Pulser para evitar aperturas bruscas
    enterTimeoutRef.current = setTimeout(() => {
      setIsHovered(true);
    }, 130);
  };

  const handleMouseLeave = () => {
    if (sidebarPinned) return;
    if (enterTimeoutRef.current) clearTimeout(enterTimeoutRef.current);
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    // Cierre suave y amortiguado (320ms) idéntico a Pulser
    hoverTimeoutRef.current = setTimeout(() => {
      setIsHovered(false);
      setSidebarOpen(false);
    }, 320);
  };

  const toggleSidebarPin = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    if (enterTimeoutRef.current) clearTimeout(enterTimeoutRef.current);
    setSidebarPinned((prev) => {
      const next = !prev;
      setSidebarOpen(next);
      setIsHovered(false);
      return next;
    });
  };

  const closeTransientSidebar = () => {
    setMobileOpen(false);
    if (sidebarPinned) return;
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    if (enterTimeoutRef.current) clearTimeout(enterTimeoutRef.current);
    setIsHovered(false);
    setSidebarOpen(false);
  };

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
    setExpandedGroups((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [id]
    );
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

  const handleGoToSuperAdmin = () => {
    if (!isSuperAdmin) return;
    setUserMenuOpen(false);
    navigate('/super-admin');
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const expanded = isMobile || isSidebarVisible;
    const activeGroupId = findActiveGroupId(location.pathname);

    return (
      <div
        className={`flex flex-col h-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-r border-slate-200 dark:border-slate-800 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[width] overflow-hidden ${
          expanded ? 'w-64' : 'w-16'
        }`}
      >
        {/* Cabecera de marca + botón Fijar/Desanclar (idéntico a Pulser) */}
        <div
          className={`h-14 border-b border-slate-200 dark:border-slate-800 flex items-center shrink-0 transition-all duration-300 ${
            expanded ? 'justify-between px-3.5' : 'justify-center px-2'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              navigate('/dashboard');
              closeTransientSidebar();
            }}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
            title="GAVAL SSO — Prevención & Normativa"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div
              className={`text-left min-w-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden whitespace-nowrap ${
                expanded ? 'opacity-100 max-w-[160px] translate-x-0' : 'opacity-0 max-w-0 -translate-x-3 pointer-events-none'
              }`}
            >
              <p className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100 leading-none truncate">
                GAVAL SSO
              </p>
              <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Prevención &amp; Normativa
              </p>
            </div>
          </button>

          {!isMobile && expanded && (
            <button
              type="button"
              onClick={toggleSidebarPin}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                sidebarPinned
                  ? 'bg-slate-200/80 dark:bg-slate-800 border-slate-400 text-slate-800 dark:text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={
                sidebarPinned
                  ? 'Desanclar menú lateral (volver a ocultar automáticamente)'
                  : 'Fijar menú lateral siempre visible'
              }
            >
              {sidebarPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
            </button>
          )}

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

        {/* Navegación: en modo compacto solo íconos de grupo; expandido abre solo el módulo activo */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-1.5">
          {/* Grupo Súper Administrador — EXCLUSIVO Gabriel Avalos */}
          {isSuperAdmin && (
            <>
              <div>
                {expanded ? (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleGroup('superadmin')}
                      className={`sso-nav-item w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        activeGroupId === 'superadmin'
                          ? 'bg-slate-200/70 dark:bg-slate-800 text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Crown className="w-4 h-4 shrink-0" />
                        <span className="truncate">Súper Administrador</span>
                      </span>
                      {expandedGroups.includes('superadmin') ? (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                    {expandedGroups.includes('superadmin') && (
                      <div className="mt-1 ml-3 pl-2.5 border-l border-slate-200 dark:border-slate-800 space-y-0.5">
                        {SUPER_ADMIN_ITEMS.map((item) => {
                          const Icon = item.icon;
                          return (
                            <NavLink
                              key={item.to}
                              to={item.to}
                              end={item.to === '/super-admin'}
                              onClick={closeTransientSidebar}
                              className={({ isActive }) =>
                                `flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                  isActive
                                    ? 'sso-nav-active bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                                }`
                              }
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleGoToSuperAdmin}
                    title="Súper Administrador"
                    className={`sso-nav-item w-full flex items-center justify-center py-2.5 rounded-lg transition-colors cursor-pointer ${
                      activeGroupId === 'superadmin'
                        ? 'sso-nav-active bg-slate-200/80 dark:bg-slate-800'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Crown className="w-4 h-4 shrink-0" />
                  </button>
                )}
              </div>
              <div className="my-1.5 border-t border-slate-200/80 dark:border-slate-800" />
            </>
          )}

          {/* Grupos funcionales (acordeón compacto idéntico a Pulser) */}
          {NAV_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            const isGroupOpen = expandedGroups.includes(group.id);
            const isGroupActive = activeGroupId === group.id;

            if (!expanded) {
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    setExpandedGroups([group.id]);
                    setSidebarOpen(true);
                  }}
                  title={group.label}
                  className={`sso-nav-item w-full flex items-center justify-center py-2.5 rounded-lg transition-colors cursor-pointer ${
                    isGroupActive
                      ? 'sso-nav-active bg-slate-200/80 dark:bg-slate-800'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <GroupIcon className="w-4 h-4 shrink-0" />
                </button>
              );
            }

            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className={`sso-nav-item w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isGroupActive
                      ? 'bg-slate-200/60 dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <GroupIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{group.label}</span>
                  </span>
                  {isGroupOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>

                {isGroupOpen && (
                  <div className="mt-1 ml-3 pl-2.5 border-l border-slate-200 dark:border-slate-800 space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          onClick={closeTransientSidebar}
                          className={({ isActive }) =>
                            `flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              isActive
                                ? 'sso-nav-active bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                            }`
                          }
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Pie discreto del sidebar expandido */}
        {expanded && (
          <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
            <span className="truncate font-medium">{currentUser?.nombre}</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300 shrink-0 ml-2">
              SSO {kpis.ssoScore}%
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="sso-app-shell min-h-screen flex bg-[#f4f6f9] dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      {/* Sidebar Desktop: automático con mouse (velocidad reducida 500ms) + manual/anclable */}
      <aside
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="hidden lg:block shrink-0 z-40"
      >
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
            {/* Botón hamburguesa: en desktop fija/desancla el menú lateral, en móvil abre drawer */}
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 1024) {
                  toggleSidebarPin();
                } else {
                  setMobileOpen(true);
                }
              }}
              className="sap-header-btn p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              title={sidebarPinned ? 'Desanclar menú lateral (modo automático)' : 'Fijar menú lateral abierto'}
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

                  {isSuperAdmin && (
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={handleGoToSuperAdmin}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                      >
                        <Crown className="w-3.5 h-3.5 text-slate-600" />
                        <span>Panel Súper Administrador</span>
                      </button>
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
                    </div>
                  )}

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
