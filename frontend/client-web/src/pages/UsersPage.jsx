import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Shield, 
  ShieldCheck, 
  Check, 
  X, 
  Loader2, 
  AlertCircle, 
  Search, 
  Key, 
  Eye, 
  EyeOff, 
  Edit3, 
  ShoppingCart, 
  BarChart3, 
  CheckCircle2,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { api } from '../services/api';

export default function UsersPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('Todos');
  const [filterStatus, setFilterStatus] = useState('Todos');

  // Mensaje de éxito global
  const [successMsg, setSuccessMsg] = useState('');

  // Modal para Crear Usuario
  const [modalOpen, setModalOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    correo: '',
    password: '',
    rolNombre: 'Vendedor'
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal para Editar Usuario
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [editFormData, setEditFormData] = useState({
    nombre: '',
    rolNombre: 'Vendedor',
    newPassword: ''
  });
  const [editFormError, setEditFormError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.usuarios.getAll();
      setUsuarios(res.data || []);
    } catch (e) {
      console.error('Error cargando usuarios:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActivo = async (u) => {
    const nuevoEstado = !u.activo;
    const confirmMsg = nuevoEstado 
      ? `¿Deseas reactivar al usuario "${u.nombre}"?` 
      : `¿Estás seguro de desactivar (baja lógica) a "${u.nombre}"? Su historial de ventas se preservará para auditoría.`;
    
    if (!window.confirm(confirmMsg)) return;

    try {
      if (nuevoEstado) {
        await api.usuarios.update(u._id, { activo: true });
        setSuccessMsg(`Usuario '${u.nombre}' reactivado exitosamente.`);
      } else {
        await api.usuarios.delete(u._id);
        setSuccessMsg(`Usuario '${u.nombre}' dado de baja lógica.`);
      }
      loadUsers();
    } catch (e) {
      alert('Error al modificar estado del usuario');
    }
  };

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
    let pass = 'VendIA';
    for (let i = 0; i < 4; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    pass += '!';
    setFormData(prev => ({ ...prev, password: pass }));
    setShowPassword(true);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const res = await api.usuarios.create(formData);
      const nuevo = res.data?.usuario || formData;
      setModalOpen(false);
      setFormData({ nombre: '', correo: '', password: '', rolNombre: 'Vendedor' });
      setSuccessMsg(`¡Usuario '${nuevo.nombre}' (${nuevo.rol || formData.rolNombre}) dado de alta con éxito! Ya puede iniciar sesión.`);
      loadUsers();
    } catch (err) {
      setFormError(err.response?.data?.mensaje || err.response?.data?.error || 'Error al registrar nuevo usuario');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (u) => {
    setEditUser(u);
    setEditFormData({
      nombre: u.nombre,
      rolNombre: u.rolNombre,
      newPassword: ''
    });
    setEditFormError('');
    setEditModalOpen(true);
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    setEditFormError('');
    setEditSaving(true);
    try {
      const payload = {
        nombre: editFormData.nombre.trim(),
        rolNombre: editFormData.rolNombre
      };
      if (editFormData.newPassword.trim()) {
        payload.password = editFormData.newPassword.trim();
      }
      await api.usuarios.update(editUser._id, payload);
      setEditModalOpen(false);
      setSuccessMsg(`¡Usuario '${editFormData.nombre}' actualizado correctamente!`);
      loadUsers();
    } catch (err) {
      setEditFormError(err.response?.data?.mensaje || err.response?.data?.error || 'Error al actualizar usuario');
    } finally {
      setEditSaving(false);
    }
  };

  // Filtrado de usuarios
  const filteredUsers = usuarios.filter(u => {
    const matchesSearch = 
      u.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.correo?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = filterRole === 'Todos' || u.rolNombre === filterRole;
    const matchesStatus = 
      filterStatus === 'Todos' ? true :
      filterStatus === 'Activos' ? u.activo :
      !u.activo;

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Métricas de Usuarios
  const totalUsers = usuarios.length;
  const countAdmins = usuarios.filter(u => u.rolNombre === 'Administrador' && u.activo).length;
  const countVendedores = usuarios.filter(u => u.rolNombre === 'Vendedor' && u.activo).length;
  const countConsultores = usuarios.filter(u => u.rolNombre === 'Consultor' && u.activo).length;

  const rolesInfo = [
    {
      id: 'Administrador',
      title: 'Administrador',
      icon: ShieldCheck,
      color: 'purple',
      badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
      desc: 'Control total del sistema: altas de usuarios, configuración, catálogo y caja.'
    },
    {
      id: 'Vendedor',
      title: 'Vendedor',
      icon: ShoppingCart,
      color: 'blue',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      desc: 'Caja y Punto de Venta: cobro de tickets, catálogo y Asistente Virtual IA.'
    },
    {
      id: 'Consultor',
      title: 'Consultor',
      icon: BarChart3,
      color: 'emerald',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      desc: 'Analítica y reportes: métricas ejecutivas, descargas PDF/Excel e IA predictiva.'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Header Principal */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Gestión de Usuarios y Roles</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-purple-100 text-purple-800 border border-purple-200">
              Solo Administrador
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Módulo de Control de Acceso Basado en Roles (RBAC) · Alta de Administradores, Vendedores y Consultores
          </p>
        </div>

        <button
          onClick={() => { setFormError(''); setModalOpen(true); }}
          className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-2xl text-sm flex items-center gap-2 shadow-lg shadow-blue-500/25 transition-all transform hover:scale-[1.02] active:scale-95"
        >
          <UserPlus className="w-4 h-4" />
          + Dar de Alta Nuevo Usuario
        </button>
      </div>

      {/* Banner de Éxito */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button 
            onClick={() => setSuccessMsg('')} 
            className="text-emerald-600 hover:text-emerald-800 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tarjetas de Resumen (KPIs de Cuentas) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Total Cuentas</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalUsers}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Registrados en MongoDB Atlas</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-purple-100 shadow-sm">
          <div className="flex items-center justify-between text-purple-600 mb-1">
            <span className="text-xs font-semibold">Administradores</span>
            <ShieldCheck className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-black text-purple-900">{countAdmins}</p>
          <p className="text-[10px] text-purple-600/70 mt-0.5">Acceso integral y configuración</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-blue-100 shadow-sm">
          <div className="flex items-center justify-between text-blue-600 mb-1">
            <span className="text-xs font-semibold">Vendedores</span>
            <ShoppingCart className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-black text-blue-900">{countVendedores}</p>
          <p className="text-[10px] text-blue-600/70 mt-0.5">Caja, existencias y ventas</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-emerald-100 shadow-sm">
          <div className="flex items-center justify-between text-emerald-600 mb-1">
            <span className="text-xs font-semibold">Consultores</span>
            <BarChart3 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-emerald-900">{countConsultores}</p>
          <p className="text-[10px] text-emerald-600/70 mt-0.5">Reportes y analítica comercial</p>
        </div>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        
        {/* Buscador */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre o correo..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {/* Filtros por Rol y Estado */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            {['Todos', 'Administrador', 'Vendedor', 'Consultor'].map(r => (
              <button
                key={r}
                onClick={() => setFilterRole(r)}
                className={`px-3 py-1 rounded-lg transition-all ${filterRole === r ? 'bg-white text-slate-900 shadow-sm font-bold' : 'hover:text-slate-900'}`}
              >
                {r}
              </button>
            ))}
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-100 border-none rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
          >
            <option value="Todos">Todos los Estados</option>
            <option value="Activos">Solo Activos</option>
            <option value="Inactivos">Solo Bajas Lógicas</option>
          </select>

          <button
            onClick={loadUsers}
            title="Recargar lista"
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* Tabla de Usuarios */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-600 mb-2" />
            <p className="text-sm font-semibold">Cargando directorio de usuarios en tiempo real...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-600">No se encontraron usuarios con los criterios actuales</p>
            <p className="text-xs text-slate-400 mt-1">Prueba cambiando los filtros o registra uno nuevo.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50/80 text-slate-700 uppercase text-[11px] font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Usuario</th>
                  <th className="px-5 py-3.5">Correo Electrónico</th>
                  <th className="px-5 py-3.5">Rol en Sistema</th>
                  <th className="px-5 py-3.5">Estado</th>
                  <th className="px-5 py-3.5 text-right">Acciones de Administrador</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map(u => {
                  const roleCfg = rolesInfo.find(r => r.id === u.rolNombre) || rolesInfo[1];
                  const RoleIcon = roleCfg.icon;

                  return (
                    <tr key={u._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                            u.rolNombre === 'Administrador' ? 'bg-purple-100 text-purple-700' :
                            u.rolNombre === 'Vendedor' ? 'bg-blue-100 text-blue-700' :
                            'bg-emerald-100 text-emerald-700'
                          }`}>
                            {u.nombre ? u.nombre.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{u.nombre}</p>
                            <p className="text-[10px] text-slate-400">ID: {String(u._id).slice(-6)}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 font-mono text-slate-600 text-xs">
                        {u.correo}
                      </td>

                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${roleCfg.badgeClass}`}>
                          <RoleIcon className="w-3.5 h-3.5" />
                          {u.rolNombre}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        {u.activo ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Check className="w-3 h-3" />
                            Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
                            <X className="w-3 h-3" />
                            Baja Lógica
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(u)}
                            title="Editar usuario o rol"
                            className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar
                          </button>

                          <button
                            onClick={() => handleToggleActivo(u)}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-all ${
                              u.activo 
                                ? 'border-red-200 text-red-600 hover:bg-red-50' 
                                : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {u.activo ? 'Desactivar' : 'Reactivar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: DAR DE ALTA NUEVO USUARIO */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-200 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-black text-lg text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-blue-600" />
                  Alta de Nuevo Usuario
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Registra un nuevo Administrador, Vendedor o Consultor en VendIA
                </p>
              </div>
              <button 
                onClick={() => setModalOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              
              {/* Selección de Rol Visual con Tarjetas */}
              <div>
                <label className="block font-bold text-slate-700 mb-2">Selecciona el Rol Asignado:</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {rolesInfo.map(r => {
                    const Icon = r.icon;
                    const isSelected = formData.rolNombre === r.id;
                    return (
                      <button
                        type="button"
                        key={r.id}
                        onClick={() => setFormData({ ...formData, rolNombre: r.id })}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          isSelected 
                            ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20 shadow-sm' 
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                          {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 font-bold" />}
                        </div>
                        <p className={`font-bold text-xs ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                          {r.title}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">
                          {r.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nombre Completo */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Ej: Laura Martínez Gómez"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Correo Electrónico */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Correo Electrónico (Usuario de Ingreso)</label>
                <input
                  type="email"
                  required
                  value={formData.correo}
                  onChange={(e) => setFormData({ ...formData, correo: e.target.value })}
                  placeholder="laura@vendia.mx"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Contraseña Inicial */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">Contraseña de Acceso</label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Sugerir clave segura
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Mínimo 6 caracteres (ej: VendIA2026!)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 pr-10 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md shadow-blue-500/20 flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? 'Registrando en Nube...' : 'Dar de Alta Usuario'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Modal: EDITAR USUARIO */}
      {editModalOpen && editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200 animate-in zoom-in-95">
            
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-black text-lg text-slate-900 flex items-center gap-2">
                  <Edit3 className="w-5 h-5 text-indigo-600" />
                  Editar Usuario
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{editUser.correo}</p>
              </div>
              <button 
                onClick={() => setEditModalOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editFormError && (
              <div className="mb-4 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {editFormError}
              </div>
            )}

            <form onSubmit={handleUpdateUser} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={editFormData.nombre}
                  onChange={(e) => setEditFormData({ ...editFormData, nombre: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rol Asignado</label>
                <select
                  value={editFormData.rolNombre}
                  onChange={(e) => setEditFormData({ ...editFormData, rolNombre: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-semibold text-slate-800 focus:outline-none"
                >
                  <option value="Administrador">👑 Administrador (Control Total)</option>
                  <option value="Vendedor">🛒 Vendedor (Caja / Punto de Venta)</option>
                  <option value="Consultor">📊 Consultor (Reportes y Analítica)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Restablecer Contraseña (Opcional)</label>
                <input
                  type="password"
                  value={editFormData.newPassword}
                  onChange={(e) => setEditFormData({ ...editFormData, newPassword: e.target.value })}
                  placeholder="Dejar en blanco para conservar la actual"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md shadow-indigo-500/20 flex items-center gap-2"
                >
                  {editSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editSaving ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
