import React, { useMemo, useState } from 'react';
import {
  Building2,
  Users,
  Activity,
  Plus,
  Send,
  Download,
  Search,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  X,
  Pencil,
  Trash2,
  Clock,
  Monitor,
  Smartphone,
  EyeOff,
  BarChart3,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';
import { SsoRoleName, SsoUserRecord, useSsoAuth } from '../lib/ssoAuthStore';

export default function SuperAdminSsoPage({ defaultTab = 'empresas' }: { defaultTab?: 'empresas' | 'usuarios' | 'actividad' }) {
  const {
    companies,
    activeCompany,
    setActiveCompanyId,
    users,
    logs,
    addCompany,
    toggleCompanyStatus,
    addUser,
    updateUser,
    deleteUser,
    toggleUserStatus,
  } = useSsoAuth();

  const [tab, setTab] = useState<'empresas' | 'usuarios' | 'actividad'>(defaultTab);
  React.useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);
  const [showNewComp, setShowNewComp] = useState(false);
  const [compNombre, setCompNombre] = useState('');
  const [compRut, setCompRut] = useState('');
  const [compModo, setCompModo] = useState<'blanco' | 'demo'>('blanco');

  const [showNewUser, setShowNewUser] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [uNombre, setUNombre] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRut, setURut] = useState('');
  const [uTelefono, setUTelefono] = useState('');
  const [uEmpresaId, setUEmpresaId] = useState(activeCompany.id);
  const [uRol, setURol] = useState<SsoRoleName>('Experto SSO');
  const [uPassword, setUPassword] = useState('');
  const [uCambioObligatorio, setUCambioObligatorio] = useState(true);

  const [logSearch, setLogSearch] = useState('');
  const [logEmpresaFilter, setLogEmpresaFilter] = useState('TODAS');
  const [hideGabrielLogs, setHideGabrielLogs] = useState(true);

  const openInvitationModal = (userObj: SsoUserRecord, customTitle = 'Invitación de Acceso a GAVAL SSO') => {
    const portalUrl = window.location.origin;
    const compName = companies.find((c) => c.id === userObj.empresaId)?.nombre || 'Gaval SSO';
    const inviteText =
      `Hola ${userObj.nombre}, tus accesos a *GAVAL SSO* (${compName}) son:\n\n` +
      `🌐 *Enlace de Acceso:* ${portalUrl}\n` +
      `🏢 *Empresa:* ${compName}\n` +
      `👤 *Usuario:* ${userObj.email}` + (userObj.rut ? ` (o RUT ${userObj.rut}, con o sin puntos)` : '') + `\n` +
      `🔑 *Contraseña Temporal:* ${userObj.password}\n` +
      `🛡️ *Rol:* ${userObj.rolNombre}\n` +
      (userObj.cambioClavePendiente
        ? `🔐 *Nota:* En tu primer ingreso el sistema te pedirá crear tu contraseña definitiva.\n`
        : '') +
      `\n📋 *Pasos para ingresar:*\n` +
      `1. Entra a ${portalUrl}.\n` +
      `2. Ingresa tu correo (${userObj.email}) o tu RUT.\n` +
      `3. Ingresa la contraseña indicada arriba.\n` +
      (userObj.cambioClavePendiente
        ? `4. Crea y confirma tu nueva contraseña personal para acceder a tu panel.`
        : `4. Presiona Iniciar Sesión para entrar a tu panel.`);

    const cleanPhone = (userObj.telefono || '').replace(/\D/g, '');
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(inviteText)}`
      : `https://wa.me/?text=${encodeURIComponent(inviteText)}`;

    Swal.fire({
      icon: 'success',
      title: customTitle,
      html: `
        <div class="text-left text-xs bg-slate-100 p-3.5 rounded-xl border mt-2 space-y-1.5 font-mono text-slate-800">
          <div><b>Nombre:</b> ${userObj.nombre}</div>
          <div><b>Empresa:</b> ${compName}</div>
          <div><b>Rol:</b> ${userObj.rolNombre}</div>
          <div><b>Enlace de Acceso:</b> <span class="text-blue-700 font-bold select-all">${portalUrl}</span></div>
          <div><b>Usuario (Email / RUT):</b> ${userObj.email}${userObj.rut ? ` / ${userObj.rut}` : ''}</div>
          <div><b>Contraseña:</b> ${userObj.password} ${userObj.cambioClavePendiente ? '<span class="text-amber-700">(Cambio obligatorio 1er ingreso)</span>' : ''}</div>
        </div>
        <div class="mt-3 flex justify-center">
          <button id="btn-sso-download-invite" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer">
            ⬇️ Descargar Invitación (.txt)
          </button>
        </div>
      `,
      showDenyButton: true,
      showCancelButton: true,
      confirmButtonText: 'Copiar Invitación',
      denyButtonText: 'Enviar por WhatsApp',
      cancelButtonText: 'Cerrar',
      confirmButtonColor: '#2563eb',
      denyButtonColor: '#16a34a',
      didOpen: () => {
        const btn = document.getElementById('btn-sso-download-invite');
        if (btn) {
          btn.addEventListener('click', () => {
            const blob = new Blob([inviteText.replace(/\*/g, '')], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const safe = userObj.nombre.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
            a.href = url;
            a.download = `Invitacion_SSO_${safe || 'usuario'}.txt`;
            a.click();
            URL.revokeObjectURL(url);
          });
        }
      },
    }).then((result) => {
      if (result.isConfirmed) {
        navigator.clipboard.writeText(inviteText);
        Swal.fire({ icon: 'success', title: '¡Invitación Copiada!', timer: 1400, showConfirmButton: false });
      } else if (result.isDenied) {
        navigator.clipboard.writeText(inviteText);
        window.open(waUrl, '_blank');
      }
    });
  };

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compNombre.trim()) return;
    const created = addCompany({ nombre: compNombre, rut: compRut || '76.000.000-0', modoInicial: compModo });
    setUEmpresaId(created.id);
    setShowNewComp(false);
    setCompNombre('');
    setCompRut('');
    Swal.fire({
      icon: 'success',
      title: 'Empresa / Prospecto Creado',
      text: `Se creó ${created.nombre} (${created.modoInicial === 'blanco' ? 'Desde Cero' : 'Con Datos Demo'}).`,
      timer: 1800,
      showConfirmButton: false,
    });
  };

  const openCreateUserModal = () => {
    setEditingUserId(null);
    setUNombre('');
    setUEmail('');
    setURut('');
    setUTelefono('');
    setUEmpresaId(activeCompany.id);
    setURol('Experto SSO');
    setUPassword('');
    setUCambioObligatorio(true);
    setShowNewUser(true);
  };

  const openEditUserModal = (u: SsoUserRecord) => {
    setEditingUserId(u.id);
    setUNombre(u.nombre);
    setUEmail(u.email);
    setURut(u.rut || '');
    setUTelefono(u.telefono || '');
    setUEmpresaId(u.empresaId);
    setURol(u.rolNombre);
    setUPassword(u.password || '');
    setUCambioObligatorio(u.cambioClavePendiente);
    setShowNewUser(true);
  };

  const handleDeleteUser = (u: SsoUserRecord) => {
    Swal.fire({
      icon: 'warning',
      title: `¿Eliminar a ${u.nombre}?`,
      text: `Se eliminará su acceso (${u.email}) de la plataforma y de Supabase.`,
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#e11d48',
    }).then((res) => {
      if (res.isConfirmed) {
        deleteUser(u.id);
        Swal.fire({ icon: 'success', title: 'Usuario eliminado', timer: 1300, showConfirmButton: false });
      }
    });
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uNombre.trim() || !uEmail.trim()) return;
    const tempPass = uPassword.trim() || uRut.trim() || 'Sso2026!';

    if (editingUserId) {
      updateUser(editingUserId, {
        nombre: uNombre.trim(),
        email: uEmail.trim(),
        rut: uRut.trim(),
        telefono: uTelefono.trim(),
        empresaId: uEmpresaId,
        rolNombre: uRol,
        password: tempPass,
        cambioClavePendiente: uCambioObligatorio,
      });
      setShowNewUser(false);
      setEditingUserId(null);
      Swal.fire({ icon: 'success', title: 'Usuario actualizado', timer: 1400, showConfirmButton: false });
      return;
    }

    const created = addUser({
      nombre: uNombre.trim(),
      email: uEmail.trim(),
      rut: uRut.trim(),
      telefono: uTelefono.trim(),
      empresaId: uEmpresaId,
      rolNombre: uRol,
      password: tempPass,
      cambioClavePendiente: uCambioObligatorio,
    });
    setShowNewUser(false);
    setEditingUserId(null);
    setUNombre('');
    setUEmail('');
    setURut('');
    setUTelefono('');
    setUPassword('');
    openInvitationModal(created, 'Usuario creado — Enviar Invitación');
  };

  const formatDuration = (secs?: number) => {
    const s = Math.max(0, Math.round(secs || 0));
    if (s === 0) return '—';
    if (s < 60) return `${s} s`;
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m < 60) return r > 0 ? `${m}m ${r}s` : `${m}m`;
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      // Limpiar rutas raíz '/' duplicadas de versiones previas
      if (l.modulo === '/' && l.accion === 'Visita de Módulo') return false;
      if (hideGabrielLogs && (l.usuarioEmail?.toLowerCase() === 'gavalos@gaval.cl' || l.usuarioNombre === 'Gabriel Avalos')) {
        return false;
      }
      if (logEmpresaFilter !== 'TODAS' && l.empresaNombre !== logEmpresaFilter) return false;
      const q = logSearch.toLowerCase();
      return (
        !q ||
        l.usuarioNombre.toLowerCase().includes(q) ||
        l.usuarioEmail.toLowerCase().includes(q) ||
        l.modulo.toLowerCase().includes(q) ||
        l.accion.toLowerCase().includes(q) ||
        l.detalle.toLowerCase().includes(q)
      );
    });
  }, [logs, logSearch, logEmpresaFilter, hideGabrielLogs]);

  const logAnalytics = useMemo(() => {
    const byUser = new Map<string, {
      nombre: string;
      email: string;
      empresa: string;
      dispositivo: string;
      ultimoAcceso: string;
      totalSeg: number;
      visitas: number;
      timestamps: number[];
      modulos: Map<string, number>;
    }>();

    const globalModules = new Map<string, number>();

    filteredLogs.forEach((l) => {
      const key = (l.usuarioEmail && l.usuarioEmail !== '-' ? l.usuarioEmail : l.usuarioNombre).toLowerCase();
      const ts = new Date(l.fechaHora).getTime() || 0;
      let rec = byUser.get(key);
      if (!rec) {
        rec = {
          nombre: l.usuarioNombre,
          email: l.usuarioEmail,
          empresa: l.empresaNombre,
          dispositivo: l.dispositivo || 'PC',
          ultimoAcceso: l.fechaHora,
          totalSeg: 0,
          visitas: 0,
          timestamps: [],
          modulos: new Map(),
        };
        byUser.set(key, rec);
      }
      if (ts > new Date(rec.ultimoAcceso).getTime()) {
        rec.ultimoAcceso = l.fechaHora;
        rec.dispositivo = l.dispositivo || rec.dispositivo;
      }
      rec.totalSeg += l.duracionSeg || 0;
      rec.visitas += 1;
      rec.timestamps.push(ts);
      if (l.modulo && l.modulo !== 'Acceso' && l.modulo !== '/') {
        rec.modulos.set(l.modulo, (rec.modulos.get(l.modulo) || 0) + 1);
        globalModules.set(l.modulo, (globalModules.get(l.modulo) || 0) + 1);
      }
    });

    // Estimar sesiones (brechas > 20 min) y duración mínima de sesión cuando duracionSeg aún no se registró
    let totalSesiones = 0;
    let totalSegGlobal = 0;

    const userSummaries = Array.from(byUser.values()).map((u) => {
      const sortedTs = [...u.timestamps].sort((a, b) => a - b);
      let sesiones = sortedTs.length > 0 ? 1 : 0;
      let spanSeg = 0;
      let sessionStart = sortedTs[0] || 0;
      let prevTs = sortedTs[0] || 0;
      for (let i = 1; i < sortedTs.length; i++) {
        const diff = sortedTs[i] - prevTs;
        if (diff > 20 * 60 * 1000) {
          spanSeg += Math.max(0, Math.round((prevTs - sessionStart) / 1000));
          sesiones += 1;
          sessionStart = sortedTs[i];
        }
        prevTs = sortedTs[i];
      }
      if (sortedTs.length > 0) {
        spanSeg += Math.max(0, Math.round((prevTs - sessionStart) / 1000));
      }
      const effectiveSeg = Math.max(u.totalSeg, spanSeg);
      totalSesiones += sesiones;
      totalSegGlobal += effectiveSeg;

      const topModulos = Array.from(u.modulos.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([m, c]) => `${m} (${c})`);

      return {
        nombre: u.nombre,
        email: u.email,
        empresa: u.empresa,
        dispositivo: u.dispositivo,
        ultimoAcceso: u.ultimoAcceso,
        sesiones,
        visitas: u.visitas,
        effectiveSeg,
        topModulos,
      };
    }).sort((a, b) => new Date(b.ultimoAcceso).getTime() - new Date(a.ultimoAcceso).getTime());

    const topModuleEntry = Array.from(globalModules.entries()).sort((a, b) => b[1] - a[1])[0];

    return {
      usuariosActivos: userSummaries.length,
      totalSesiones,
      totalSegGlobal,
      topModuleLabel: topModuleEntry ? `${topModuleEntry[0]} (${topModuleEntry[1]})` : 'Sin datos',
      userSummaries,
    };
  }, [filteredLogs]);

  const exportLogsExcel = () => {
    const rows = filteredLogs.map((l) => ({
      Fecha_Hora: new Date(l.fechaHora).toLocaleString('es-CL'),
      Usuario: l.usuarioNombre,
      Email: l.usuarioEmail,
      Dispositivo: l.dispositivo || 'PC',
      Empresa: l.empresaNombre,
      Modulo: l.modulo,
      Tiempo_Seg: l.duracionSeg || 0,
      Tiempo_Legible: formatDuration(l.duracionSeg),
      Accion: l.accion,
      Detalle: l.detalle || '',
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Log Actividad SSO');
    XLSX.writeFile(wb, `Log_Actividad_SSO_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-amber-500" /> Súper Administrador GAVAL SSO
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Control multi-empresa de prospectos/clientes, invitaciones de acceso y monitoreo en tiempo real.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'empresas', label: `Empresas / Prospectos (${companies.length})`, icon: Building2 },
          { id: 'usuarios', label: `Usuarios & Invitaciones (${users.length})`, icon: Users },
          { id: 'actividad', label: `Log de Actividad (${logs.length})`, icon: Activity },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all ${
                tab === t.id
                  ? 'bg-slate-900 text-white dark:bg-emerald-600'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: EMPRESAS */}
      {tab === 'empresas' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowNewComp(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Nueva Empresa / Prospecto
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {companies.map((c) => (
              <div key={c.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-black text-base">{c.nombre}</h3>
                    <p className="text-xs text-slate-400 font-mono">{c.rut} · Creada {c.creadoEn}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-black uppercase">
                      Inicio: {c.modoInicial === 'blanco' ? 'Desde Cero (En Blanco)' : 'Con Datos Demo'}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                      c.estado === 'Activo' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {c.estado}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveCompanyId(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      activeCompany.id === c.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {activeCompany.id === c.id ? 'Activa en Pantalla' : 'Supervisar Empresa'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompanyStatus(c.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  >
                    {c.estado === 'Activo' ? 'Suspender' : 'Activar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: USUARIOS & INVITACIONES */}
      {tab === 'usuarios' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openCreateUserModal}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Crear Usuario e Invitar
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Usuario</th>
                  <th className="py-3 px-4">Empresa</th>
                  <th className="py-3 px-4">Rol</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => {
                  const compName = companies.find((c) => c.id === u.empresaId)?.nombre || '-';
                  return (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <p className="font-bold">{u.nombre}</p>
                        <p className="text-xs text-slate-400">{u.email} · RUT {u.rut || '-'}</p>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">{compName}</td>
                      <td className="py-3 px-4 text-xs font-bold text-indigo-600 dark:text-indigo-400">{u.rolNombre}</td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleUserStatus(u.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black ${
                            u.estado === 'Activo' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {u.estado === 'Activo' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {u.estado}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openInvitationModal(u)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" /> Invitar
                          </button>
                          {u.email.toLowerCase() !== 'gavalos@gaval.cl' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditUserModal(u)}
                                title="Editar usuario"
                                className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" /> Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                title="Eliminar usuario"
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LOG DE ACTIVIDAD — RADAR EJECUTIVO */}
      {tab === 'actividad' && (
        <div className="space-y-4">
          {/* KPIs Ejecutivos */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Usuarios Activos</span>
                <Users className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-black mt-1">{logAnalytics.usuariosActivos}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Sesiones Registradas</span>
                <Activity className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-2xl font-black mt-1">{logAnalytics.totalSesiones}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Tiempo Total Navegado</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-2xl font-black mt-1">{formatDuration(logAnalytics.totalSegGlobal)}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Módulo Más Visitado</span>
                <BarChart3 className="w-4 h-4 text-indigo-500" />
              </div>
              <p className="text-sm font-black mt-2 truncate" title={logAnalytics.topModuleLabel}>
                {logAnalytics.topModuleLabel}
              </p>
            </div>
          </div>

          {/* Resumen por Usuario Invitado / Prospecto */}
          {logAnalytics.userSummaries.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Resumen por Usuario (Tiempo, Dispositivo e Interés)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 uppercase text-slate-500">
                    <tr>
                      <th className="py-2 px-3">Usuario</th>
                      <th className="py-2 px-3">Dispositivo</th>
                      <th className="py-2 px-3">Último Acceso</th>
                      <th className="py-2 px-3 text-center">Sesiones</th>
                      <th className="py-2 px-3">Tiempo Navegado</th>
                      <th className="py-2 px-3">Módulos Más Vistos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {logAnalytics.userSummaries.map((u) => (
                      <tr key={u.email + u.nombre}>
                        <td className="py-2.5 px-3">
                          <p className="font-bold text-slate-800 dark:text-slate-100">{u.nombre}</p>
                          <p className="text-[11px] text-slate-400">{u.empresa}</p>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            u.dispositivo === 'Celular'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                          }`}>
                            {u.dispositivo === 'Celular' ? <Smartphone className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}
                            {u.dispositivo}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono">{new Date(u.ultimoAcceso).toLocaleString('es-CL')}</td>
                        <td className="py-2.5 px-3 text-center font-black">{u.sesiones}</td>
                        <td className="py-2.5 px-3 font-bold text-emerald-700 dark:text-emerald-400">
                          {formatDuration(u.effectiveSeg)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                          {u.topModulos.length > 0 ? u.topModulos.join(' · ') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Filtros + Detalle Cronológico */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Buscar por usuario, módulo o acción..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => setHideGabrielLogs((v) => !v)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  hideGabrielLogs
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-800 dark:text-indigo-300'
                    : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" />
                {hideGabrielLogs ? 'Ocultando mis visitas (Gabriel)' : 'Mostrando mis visitas'}
              </button>
              <select
                value={logEmpresaFilter}
                onChange={(e) => setLogEmpresaFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
              >
                <option value="TODAS">Todas las Empresas</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.nombre}>{c.nombre}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={exportLogsExcel}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Exportar Excel
              </button>
            </div>

            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-4">Fecha / Hora</th>
                    <th className="py-2.5 px-4">Usuario</th>
                    <th className="py-2.5 px-4">Dispositivo</th>
                    <th className="py-2.5 px-4">Empresa</th>
                    <th className="py-2.5 px-4">Módulo</th>
                    <th className="py-2.5 px-4">Tiempo</th>
                    <th className="py-2.5 px-4">Acción / Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 px-4 text-xs font-mono whitespace-nowrap">{new Date(l.fechaHora).toLocaleString('es-CL')}</td>
                      <td className="py-2.5 px-4 text-xs font-bold">{l.usuarioNombre}</td>
                      <td className="py-2.5 px-4 text-xs">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          l.dispositivo === 'Celular'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {l.dispositivo === 'Celular' ? <Smartphone className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}
                          {l.dispositivo || 'PC'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-xs">{l.empresaNombre}</td>
                      <td className="py-2.5 px-4 text-xs font-bold text-indigo-600 dark:text-indigo-400">{l.modulo}</td>
                      <td className="py-2.5 px-4 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {formatDuration(l.duracionSeg)}
                      </td>
                      <td className="py-2.5 px-4 text-xs">{l.accion}{l.detalle ? ` — ${l.detalle}` : ''}</td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-400 text-xs">
                        Sin actividad externa registrada aún.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nueva Empresa */}
      {showNewComp && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateCompany} className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-3 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-base">Nueva Empresa o Prospecto</h3>
              <button type="button" onClick={() => setShowNewComp(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input required value={compNombre} onChange={(e) => setCompNombre(e.target.value)} placeholder="Razón Social / Nombre Prospecto *" className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
            <input value={compRut} onChange={(e) => setCompRut(e.target.value)} placeholder="RUT Empresa" className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
            <div>
              <label className="text-xs font-bold block mb-1">Modo de Inicio del Entorno</label>
              <select value={compModo} onChange={(e) => setCompModo(e.target.value as any)} className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
                <option value="blanco">Desde Cero (En Blanco — para ingresar datos propios)</option>
                <option value="demo">Con Datos Demo Precargados (para explorar)</option>
              </select>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black">Crear Empresa</button>
          </form>
        </div>
      )}

      {/* Modal Nuevo Usuario */}
      {showNewUser && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateUser} className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-3 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-base">{editingUserId ? 'Editar Usuario' : 'Crear Usuario e Invitar'}</h3>
              <button type="button" onClick={() => { setShowNewUser(false); setEditingUserId(null); }}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input required value={uNombre} onChange={(e) => setUNombre(e.target.value)} placeholder="Nombre completo *" className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
            <input required type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="Correo electrónico *" className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input value={uRut} onChange={(e) => setURut(e.target.value)} placeholder="RUT (opcional)" className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
              <input value={uTelefono} onChange={(e) => setUTelefono(e.target.value)} placeholder="WhatsApp (+569...)" className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
            </div>
            <select value={uEmpresaId} onChange={(e) => setUEmpresaId(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
            <select value={uRol} onChange={(e) => setURol(e.target.value as SsoRoleName)} className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
              <option value="Experto SSO">Experto SSO (Prevención de Riesgos)</option>
              <option value="Administrador">Administrador</option>
              <option value="Prevencionista">Prevencionista</option>
              <option value="Solo Lectura">Solo Lectura</option>
            </select>
            <input value={uPassword} onChange={(e) => setUPassword(e.target.value)} placeholder="Contraseña temporal (por defecto RUT o Sso2026!)" className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={uCambioObligatorio} onChange={(e) => setUCambioObligatorio(e.target.checked)} />
              Exigir cambio de contraseña en el 1er ingreso
            </label>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer">
              {editingUserId ? 'Guardar Cambios' : 'Crear y Generar Invitación'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
