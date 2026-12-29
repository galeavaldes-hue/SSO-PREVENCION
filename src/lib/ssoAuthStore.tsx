import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ssoSupabase } from './ssoSupabase';

export type SsoRoleName = 'Súper Administrador' | 'Administrador' | 'Prevencionista' | 'Experto SSO' | 'Solo Lectura';

export interface SsoCompanyRecord {
  id: string;
  nombre: string;
  rut: string;
  estado: 'Activo' | 'Suspendido';
  modoInicial: 'demo' | 'blanco';
  creadoEn: string;
}

export interface SsoUserRecord {
  id: string;
  nombre: string;
  email: string;
  rut: string;
  telefono?: string;
  empresaId: string;
  rolNombre: SsoRoleName;
  password: string;
  estado: 'Activo' | 'Inactivo';
  cambioClavePendiente: boolean;
}

export interface SsoActivityLog {
  id: string;
  fechaHora: string;
  usuarioNombre: string;
  usuarioEmail: string;
  empresaNombre: string;
  modulo: string;
  accion: string;
  detalle: string;
  duracionSeg?: number;
  dispositivo?: string;
}

export const detectSsoDevice = (): 'PC' | 'Tablet' | 'Celular' => {
  if (typeof navigator === 'undefined') return 'PC';
  const ua = navigator.userAgent || '';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (window.innerWidth >= 768 && window.innerWidth <= 1024 && 'ontouchstart' in window)) {
    return 'Tablet';
  }
  if (/Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua) || window.innerWidth < 768) {
    return 'Celular';
  }
  return 'PC';
};

const AUTH_STORAGE_KEY = 'gaval_sso_auth_v2';
const SUPER_ADMIN_EMAIL = 'gavalos@gaval.cl';

const DEFAULT_COMPANIES: SsoCompanyRecord[] = [
  {
    id: 'comp-gaval-demo',
    nombre: 'Gaval Demo Minería & Logística SpA',
    rut: '76.890.123-4',
    estado: 'Activo',
    modoInicial: 'demo',
    creadoEn: '2026-01-10',
  },
  {
    id: 'comp-experta-limpio',
    nombre: 'Empresa Demo Evaluación SSO (Entorno Limpio)',
    rut: '77.100.200-5',
    estado: 'Activo',
    modoInicial: 'blanco',
    creadoEn: '2026-03-01',
  },
];

const DEFAULT_USERS: SsoUserRecord[] = [
  {
    id: 'usr-gabriel',
    nombre: 'Gabriel Avalos',
    email: SUPER_ADMIN_EMAIL,
    rut: '10799367-3',
    telefono: '+56 9 8765 4321',
    empresaId: 'comp-gaval-demo',
    rolNombre: 'Súper Administrador',
    password: '10799367-3',
    estado: 'Activo',
    cambioClavePendiente: false,
  },
  {
    id: 'usr-experta',
    nombre: 'Auditora Experta SSO',
    email: 'experta.sso@gaval.cl',
    rut: '15890123-4',
    telefono: '+56 9 9988 7766',
    empresaId: 'comp-experta-limpio',
    rolNombre: 'Experto SSO',
    password: 'Sso2026!',
    estado: 'Activo',
    cambioClavePendiente: false,
  },
  {
    id: 'usr-demo',
    nombre: 'Usuario Demo Prospecto',
    email: 'demo@gaval.cl',
    rut: '11111111-1',
    telefono: '',
    empresaId: 'comp-gaval-demo',
    rolNombre: 'Administrador',
    password: 'demo123',
    estado: 'Activo',
    cambioClavePendiente: false,
  },
];

interface PersistedAuth {
  companies: SsoCompanyRecord[];
  users: SsoUserRecord[];
  logs: SsoActivityLog[];
  sessionUserId: string | null;
  activeCompanyId: string;
}

interface SsoAuthContextValue {
  currentUser: SsoUserRecord | null;
  isSuperAdmin: boolean;
  companies: SsoCompanyRecord[];
  activeCompany: SsoCompanyRecord;
  setActiveCompanyId: (id: string) => void;
  users: SsoUserRecord[];
  logs: SsoActivityLog[];
  login: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginExpertaDirect: () => void;
  loginDemoDirect: () => void;
  loginAsUser: (userId: string) => void;
  logout: () => void;
  completeFirstPasswordChange: (newPassword: string) => void;
  addCompany: (payload: { nombre: string; rut: string; modoInicial: 'demo' | 'blanco' }) => SsoCompanyRecord;
  toggleCompanyStatus: (id: string) => void;
  addUser: (payload: Omit<SsoUserRecord, 'id' | 'estado'>) => SsoUserRecord;
  updateUser: (id: string, updates: Partial<SsoUserRecord>) => void;
  deleteUser: (id: string) => void;
  toggleUserStatus: (id: string) => void;
  logActivity: (modulo: string, accion: string, detalle?: string) => string;
  updateLogDuration: (logId: string, duracionSeg: number) => void;
  generateInvitationText: (userObj: SsoUserRecord) => string;
}

const SsoAuthContext = createContext<SsoAuthContextValue | null>(null);

export const normalizeRut = (v: string) =>
  v.replace(/\./g, '').replace(/-/g, '').trim().toLowerCase();

const mapCompanyFromDb = (row: any): SsoCompanyRecord => ({
  id: row.id,
  nombre: row.nombre,
  rut: row.rut || '76.000.000-0',
  estado: row.estado === 'Suspendido' ? 'Suspendido' : 'Activo',
  modoInicial: row.modo_inicial === 'demo' ? 'demo' : 'blanco',
  creadoEn: row.creado_en || new Date().toISOString().split('T')[0],
});

const mapUserFromDb = (row: any): SsoUserRecord => ({
  id: row.id,
  nombre: row.nombre,
  email: row.email,
  rut: row.rut || '',
  telefono: row.telefono || '',
  empresaId: row.empresa_id,
  rolNombre: (row.rol_nombre as SsoRoleName) || 'Administrador',
  password: row.password,
  estado: row.estado === 'Inactivo' ? 'Inactivo' : 'Activo',
  cambioClavePendiente: Boolean(row.cambio_clave_pendiente),
});

const mapLogFromDb = (row: any): SsoActivityLog => ({
  id: row.id,
  fechaHora: row.fecha_hora,
  usuarioNombre: row.usuario_nombre,
  usuarioEmail: row.usuario_email,
  empresaNombre: row.empresa_nombre,
  modulo: row.modulo,
  accion: row.accion,
  detalle: row.detalle || '',
  duracionSeg: typeof row.duracion_seg === 'number' ? row.duracion_seg : 0,
  dispositivo: row.dispositivo || 'PC',
});

export function SsoAuthProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<PersistedAuth>(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.companies && parsed.users) {
          const updatedCompanies: SsoCompanyRecord[] = [...parsed.companies];
          DEFAULT_COMPANIES.forEach((defC) => {
            if (!updatedCompanies.some((c) => c.id === defC.id)) {
              updatedCompanies.push(defC);
            }
          });
          const updatedUsers: SsoUserRecord[] = [...parsed.users];
          DEFAULT_USERS.forEach((defU) => {
            if (!updatedUsers.some((u) => u.email.toLowerCase() === defU.email.toLowerCase())) {
              updatedUsers.push(defU);
            }
          });
          return {
            ...parsed,
            companies: updatedCompanies,
            users: updatedUsers,
          };
        }
      }
    } catch {}
    return {
      companies: DEFAULT_COMPANIES,
      users: DEFAULT_USERS,
      logs: [],
      sessionUserId: null,
      activeCompanyId: DEFAULT_COMPANIES[0].id,
    };
  });

  const storeRef = useRef(store);
  storeRef.current = store;

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(store));
    } catch {}
  }, [store]);

  // Sincronización con Supabase (sso_empresas, sso_usuarios, sso_log_actividad)
  const syncFromSupabase = async (): Promise<{ companies: SsoCompanyRecord[]; users: SsoUserRecord[] } | null> => {
    try {
      const [empRes, usrRes, logRes] = await Promise.all([
        ssoSupabase.from('sso_empresas').select('*').order('created_at', { ascending: false }),
        ssoSupabase.from('sso_usuarios').select('*').order('created_at', { ascending: false }),
        ssoSupabase.from('sso_log_actividad').select('*').order('created_at', { ascending: false }).limit(300),
      ]);

      if (empRes.error || usrRes.error) {
        return null;
      }

      const dbCompanies = (empRes.data || []).map(mapCompanyFromDb);
      const dbUsers = (usrRes.data || []).map(mapUserFromDb);
      const dbLogs = logRes.error ? storeRef.current.logs : (logRes.data || []).map(mapLogFromDb);

      const mergedCompanies = dbCompanies.length > 0 ? dbCompanies : DEFAULT_COMPANIES;
      const mergedUsers = dbUsers.length > 0 ? dbUsers : DEFAULT_USERS;

      setStore((prev) => {
        let nextSessionId = prev.sessionUserId;
        if (nextSessionId) {
          const activeUsr = mergedUsers.find((u) => u.id === nextSessionId);
          if (!activeUsr || activeUsr.estado !== 'Activo') {
            nextSessionId = null;
          } else if (activeUsr.email.toLowerCase() !== SUPER_ADMIN_EMAIL) {
            const activeComp = mergedCompanies.find((c) => c.id === activeUsr.empresaId);
            if (activeComp && activeComp.estado !== 'Activo') {
              nextSessionId = null;
            }
          }
        }
        return {
          ...prev,
          companies: mergedCompanies,
          users: mergedUsers,
          logs: dbLogs,
          sessionUserId: nextSessionId,
        };
      });

      return { companies: mergedCompanies, users: mergedUsers };
    } catch {
      return null;
    }
  };

  useEffect(() => {
    syncFromSupabase();
    const interval = setInterval(syncFromSupabase, 15000);
    return () => clearInterval(interval);
  }, []);

  const currentUser = store.users.find((u) => u.id === store.sessionUserId) || null;

  // Bloqueo estricto: SOLO Gabriel Avalos (gavalos@gaval.cl) puede ser Súper Administrador
  const isSuperAdmin = Boolean(
    currentUser &&
      currentUser.email.toLowerCase() === SUPER_ADMIN_EMAIL &&
      currentUser.rolNombre === 'Súper Administrador'
  );

  const activeCompany =
    store.companies.find((c) => c.id === (isSuperAdmin ? store.activeCompanyId : currentUser?.empresaId || store.activeCompanyId)) ||
    store.companies[0] ||
    DEFAULT_COMPANIES[0];

  const persistLogToDb = (entry: SsoActivityLog) => {
    ssoSupabase
      .from('sso_log_actividad')
      .insert({
        id: entry.id,
        fecha_hora: entry.fechaHora,
        usuario_nombre: entry.usuarioNombre,
        usuario_email: entry.usuarioEmail,
        empresa_nombre: entry.empresaNombre,
        modulo: entry.modulo,
        accion: entry.accion,
        detalle: entry.detalle,
        duracion_seg: entry.duracionSeg || 0,
        dispositivo: entry.dispositivo || 'PC',
      })
      .then(() => {});
  };

  const appendLog = (
    prev: PersistedAuth,
    user: SsoUserRecord | null,
    modulo: string,
    accion: string,
    detalle = '',
    forcedId?: string
  ): SsoActivityLog[] => {
    const comp = prev.companies.find((c) => c.id === (user?.empresaId || prev.activeCompanyId));
    const entry: SsoActivityLog = {
      id: forcedId || `log-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      fechaHora: new Date().toISOString(),
      usuarioNombre: user?.nombre || 'Sistema',
      usuarioEmail: user?.email || '-',
      empresaNombre: comp?.nombre || 'Gaval SSO',
      modulo,
      accion,
      detalle,
      duracionSeg: 0,
      dispositivo: detectSsoDevice(),
    };
    persistLogToDb(entry);
    return [entry, ...prev.logs].slice(0, 500);
  };

  const login = async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
    // Siempre refrescamos desde Supabase antes de validar para reconocer invitaciones recién creadas
    const fresh = await syncFromSupabase();
    const userList = fresh?.users || storeRef.current.users;
    const companyList = fresh?.companies || storeRef.current.companies;

    const cleanId = identifier.trim().toLowerCase();
    const normRut = normalizeRut(identifier);
    const found = userList.find(
      (u) =>
        u.email.toLowerCase() === cleanId ||
        (u.rut && normRut.length >= 6 && normalizeRut(u.rut) === normRut)
    );

    if (!found) {
      return { ok: false, error: 'Usuario o RUT no encontrado.' };
    }
    if (found.estado !== 'Activo') {
      return { ok: false, error: 'Tu usuario está desactivado. Contacta al administrador.' };
    }

    const company = companyList.find((c) => c.id === found.empresaId);
    const isFoundSuper = found.email.toLowerCase() === SUPER_ADMIN_EMAIL;
    if (company && company.estado !== 'Activo' && !isFoundSuper) {
      return { ok: false, error: 'La empresa asociada se encuentra suspendida.' };
    }

    const passTrim = password.trim();
    const isRutLogin = Boolean(found.rut && normalizeRut(found.rut) === normRut);
    const validPass =
      found.password === passTrim ||
      (passTrim !== '' && normalizeRut(found.password) === normalizeRut(passTrim)) ||
      (isRutLogin && passTrim === '' && normalizeRut(found.password) === normRut);

    if (!validPass) {
      return { ok: false, error: 'Contraseña incorrecta.' };
    }

    setStore((prev) => ({
      ...prev,
      sessionUserId: found.id,
      activeCompanyId: found.empresaId,
      logs: appendLog(prev, found, 'Acceso', 'Inicio de Sesión', `Ingreso como ${found.rolNombre}`),
    }));
    return { ok: true };
  };

  const loginExpertaDirect = () => {
    const experta =
      storeRef.current.users.find((u) => u.email.toLowerCase() === 'experta.sso@gaval.cl') ||
      DEFAULT_USERS[1];
    setStore((prev) => ({
      ...prev,
      sessionUserId: experta.id,
      activeCompanyId: experta.empresaId,
      logs: appendLog(prev, experta, 'Acceso', 'Ingreso Directo Experta SSO', 'Evaluación en Entorno Limpio'),
    }));
  };

  const loginDemoDirect = () => {
    const demoUsr =
      storeRef.current.users.find((u) => u.email.toLowerCase() === 'demo@gaval.cl') ||
      DEFAULT_USERS[2];
    setStore((prev) => ({
      ...prev,
      sessionUserId: demoUsr.id,
      activeCompanyId: demoUsr.empresaId,
      logs: appendLog(prev, demoUsr, 'Acceso', 'Ingreso Directo Demo Comercial', 'Exploración con Datos de Ejemplo'),
    }));
  };

  const loginAsUser = (userId: string) => {
    if (!isSuperAdmin) return;
    const target = storeRef.current.users.find((u) => u.id === userId);
    if (!target) return;
    setStore((prev) => ({
      ...prev,
      sessionUserId: target.id,
      activeCompanyId: target.empresaId,
      logs: appendLog(prev, target, 'Acceso', 'Acceso como Usuario', `Impersonación / Prueba como ${target.nombre}`),
    }));
  };

  const logout = () => {
    setStore((prev) => {
      const usr = prev.users.find((u) => u.id === prev.sessionUserId) || null;
      return {
        ...prev,
        sessionUserId: null,
        logs: appendLog(prev, usr, 'Acceso', 'Cierre de Sesión', ''),
      };
    });
  };

  const completeFirstPasswordChange = (newPassword: string) => {
    const targetId = storeRef.current.sessionUserId;
    if (!targetId) return;
    ssoSupabase
      .from('sso_usuarios')
      .update({ password: newPassword, cambio_clave_pendiente: false })
      .eq('id', targetId)
      .then(() => {});

    setStore((prev) => {
      const updatedUsers = prev.users.map((u) =>
        u.id === prev.sessionUserId
          ? { ...u, password: newPassword, cambioClavePendiente: false }
          : u
      );
      const usr = updatedUsers.find((u) => u.id === prev.sessionUserId) || null;
      return {
        ...prev,
        users: updatedUsers,
        logs: appendLog(prev, usr, 'Seguridad', 'Cambio de Clave Inicial', 'Usuario definió su contraseña personal'),
      };
    });
  };

  const addCompany = (payload: { nombre: string; rut: string; modoInicial: 'demo' | 'blanco' }) => {
    const created: SsoCompanyRecord = {
      id: `comp-${Date.now()}`,
      nombre: payload.nombre.trim(),
      rut: payload.rut.trim() || '76.000.000-0',
      estado: 'Activo',
      modoInicial: payload.modoInicial,
      creadoEn: new Date().toISOString().split('T')[0],
    };

    ssoSupabase
      .from('sso_empresas')
      .insert({
        id: created.id,
        nombre: created.nombre,
        rut: created.rut,
        estado: created.estado,
        modo_inicial: created.modoInicial,
        creado_en: created.creadoEn,
      })
      .then(() => {});

    setStore((prev) => {
      const usr = prev.users.find((u) => u.id === prev.sessionUserId) || null;
      return {
        ...prev,
        companies: [created, ...prev.companies],
        logs: appendLog(
          prev,
          usr,
          'Super Administrador',
          'Creación de Empresa/Prospecto',
          `${created.nombre} (Modo: ${created.modoInicial === 'blanco' ? 'Desde Cero' : 'Demo'})`
        ),
      };
    });
    return created;
  };

  const toggleCompanyStatus = (id: string) => {
    const target = storeRef.current.companies.find((c) => c.id === id);
    const nextEstado = target?.estado === 'Activo' ? 'Suspendido' : 'Activo';
    ssoSupabase.from('sso_empresas').update({ estado: nextEstado }).eq('id', id).then(() => {});

    setStore((prev) => ({
      ...prev,
      companies: prev.companies.map((c) => (c.id === id ? { ...c, estado: nextEstado } : c)),
    }));
  };

  const addUser = (payload: Omit<SsoUserRecord, 'id' | 'estado'>) => {
    // Ningún usuario nuevo puede recibir el rol Súper Administrador (exclusivo de Gabriel)
    const safeRole: SsoRoleName =
      payload.rolNombre === 'Súper Administrador' && payload.email.toLowerCase() !== SUPER_ADMIN_EMAIL
        ? 'Administrador'
        : payload.rolNombre;

    const created: SsoUserRecord = {
      ...payload,
      rolNombre: safeRole,
      id: `usr-${Date.now()}`,
      estado: 'Activo',
    };

    ssoSupabase
      .from('sso_usuarios')
      .insert({
        id: created.id,
        nombre: created.nombre,
        email: created.email,
        rut: created.rut,
        telefono: created.telefono || '',
        empresa_id: created.empresaId,
        rol_nombre: created.rolNombre,
        password: created.password,
        estado: created.estado,
        cambio_clave_pendiente: created.cambioClavePendiente,
      })
      .then(() => {});

    setStore((prev) => {
      const usr = prev.users.find((u) => u.id === prev.sessionUserId) || null;
      return {
        ...prev,
        users: [created, ...prev.users],
        logs: appendLog(prev, usr, 'Gestión de Usuarios', 'Creación e Invitación Usuario', `${created.nombre} (${created.email})`),
      };
    });
    return created;
  };

  const updateUser = (id: string, updates: Partial<SsoUserRecord>) => {
    const existing = storeRef.current.users.find((u) => u.id === id);
    const safeUpdates = { ...updates };
    if (
      safeUpdates.rolNombre === 'Súper Administrador' &&
      (safeUpdates.email || existing?.email || '').toLowerCase() !== SUPER_ADMIN_EMAIL
    ) {
      safeUpdates.rolNombre = 'Administrador';
    }

    const dbPayload: Record<string, any> = {};
    if (safeUpdates.nombre !== undefined) dbPayload.nombre = safeUpdates.nombre;
    if (safeUpdates.email !== undefined) dbPayload.email = safeUpdates.email;
    if (safeUpdates.rut !== undefined) dbPayload.rut = safeUpdates.rut;
    if (safeUpdates.telefono !== undefined) dbPayload.telefono = safeUpdates.telefono;
    if (safeUpdates.empresaId !== undefined) dbPayload.empresa_id = safeUpdates.empresaId;
    if (safeUpdates.rolNombre !== undefined) dbPayload.rol_nombre = safeUpdates.rolNombre;
    if (safeUpdates.password !== undefined) dbPayload.password = safeUpdates.password;
    if (safeUpdates.estado !== undefined) dbPayload.estado = safeUpdates.estado;
    if (safeUpdates.cambioClavePendiente !== undefined) dbPayload.cambio_clave_pendiente = safeUpdates.cambioClavePendiente;

    if (Object.keys(dbPayload).length > 0) {
      ssoSupabase.from('sso_usuarios').update(dbPayload).eq('id', id).then(() => {});
    }

    setStore((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === id ? { ...u, ...safeUpdates } : u)),
    }));
  };

  const deleteUser = (id: string) => {
    const existing = storeRef.current.users.find((u) => u.id === id);
    if (existing?.email.toLowerCase() === SUPER_ADMIN_EMAIL) return;
    ssoSupabase.from('sso_usuarios').delete().eq('id', id).then(() => {});

    setStore((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== id),
    }));
  };

  const toggleUserStatus = (id: string) => {
    const existing = storeRef.current.users.find((u) => u.id === id);
    if (existing?.email.toLowerCase() === SUPER_ADMIN_EMAIL) return;
    const nextEstado = existing?.estado === 'Activo' ? 'Inactivo' : 'Activo';
    ssoSupabase.from('sso_usuarios').update({ estado: nextEstado }).eq('id', id).then(() => {});

    setStore((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === id ? { ...u, estado: nextEstado } : u)),
    }));
  };

  const generateInvitationText = (userObj: SsoUserRecord): string => {
    const portalUrl = window.location.origin;
    const compName = store.companies.find((c) => c.id === userObj.empresaId)?.nombre || 'Gaval SSO';
    const isCleanEnv = compName.toLowerCase().includes('limpio') || userObj.empresaId === 'comp-experta-limpio';

    return (
      `Estimada(o) ${userObj.nombre},\n\n` +
      `Te invitamos cordialmente a acceder y evaluar la plataforma *GAVAL SSO — Prevención de Riesgos & Cumplimiento Normativo*.\n\n` +
      `🏢 *Empresa / Entorno:* ${compName}${isCleanEnv ? ' (Entorno Limpio preparado para auditoría desde cero)' : ''}\n` +
      `🌐 *Enlace directo de acceso:* ${portalUrl}\n` +
      `👤 *Usuario:* ${userObj.email}` + (userObj.rut ? ` (o RUT ${userObj.rut})` : '') + `\n` +
      `🔑 *Contraseña temporal:* ${userObj.password}\n` +
      `🛡️ *Rol asignado:* ${userObj.rolNombre}\n` +
      (userObj.cambioClavePendiente
        ? `🔐 *Nota:* En tu primer ingreso el sistema te solicitará definir tu clave personal.\n`
        : '') +
      `\n📋 *Instrucciones de ingreso:*\n` +
      `1. Ingresa al enlace ${portalUrl}\n` +
      `2. Haz clic en "Ingresar al Sistema" e introduce tu correo o RUT junto a tu contraseña temporal.\n` +
      `3. Si el sistema solicita cambio de clave, define tu contraseña personal definitiva.\n\n` +
      `Quedamos atentos a tus comentarios y observaciones técnicas.\n` +
      `Atentamente,\n*Gabriel Avalos — GAVAL Consultora*`
    );
  };

  const logActivity = (modulo: string, accion: string, detalle = ''): string => {
    const id = `log-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    setStore((prev) => {
      const usr = prev.users.find((u) => u.id === prev.sessionUserId) || null;
      return {
        ...prev,
        logs: appendLog(prev, usr, modulo, accion, detalle, id),
      };
    });
    return id;
  };

  const updateLogDuration = (logId: string, duracionSeg: number) => {
    if (!logId || duracionSeg <= 0) return;
    const secs = Math.min(Math.round(duracionSeg), 7200);
    ssoSupabase
      .from('sso_log_actividad')
      .update({ duracion_seg: secs })
      .eq('id', logId)
      .then(() => {});

    setStore((prev) => ({
      ...prev,
      logs: prev.logs.map((l) => (l.id === logId ? { ...l, duracionSeg: secs } : l)),
    }));
  };

  const setActiveCompanyId = (id: string) => {
    if (!isSuperAdmin) return;
    setStore((prev) => ({ ...prev, activeCompanyId: id }));
  };

  return (
    <SsoAuthContext.Provider
      value={{
        currentUser,
        isSuperAdmin,
        companies: store.companies,
        activeCompany,
        setActiveCompanyId,
        users: store.users,
        logs: store.logs,
        login,
        loginExpertaDirect,
        loginDemoDirect,
        loginAsUser,
        logout,
        completeFirstPasswordChange,
        addCompany,
        toggleCompanyStatus,
        addUser,
        updateUser,
        deleteUser,
        toggleUserStatus,
        logActivity,
        updateLogDuration,
        generateInvitationText,
      }}
    >
      {children}
    </SsoAuthContext.Provider>
  );
}

export function useSsoAuth() {
  const ctx = useContext(SsoAuthContext);
  if (!ctx) throw new Error('useSsoAuth must be used inside SsoAuthProvider');
  return ctx;
}
