import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Package, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  AlertTriangle, 
  CheckCircle, 
  X, 
  Loader2,
  Filter
} from 'lucide-react';
import { api } from '../services/api';

export default function CatalogPage() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('Administrador');

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal para Crear / Editar Producto
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    sku: '',
    nombre: '',
    descripcion: '',
    precio: '',
    stock: '',
    stock_minimo: '5',
    categoria_id: '1',
    unidad_medida: 'pzas'
  });
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog();
    }, 200);
    return () => clearTimeout(timer);
  }, [page, categoriaId, search]);

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const res = await api.productos.getAll({
        busqueda: search.trim() ? search.trim() : undefined,
        categoria_id: categoriaId ? categoriaId : undefined,
        page,
        limit: 20
      });
      setProductos(res.data.productos || []);
      setTotalPages(res.data.totalPaginas || 1);
      setTotalCount(res.data.total || 0);
    } catch (e) {
      console.error('Error cargando catálogo:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await api.productos.getCategorias();
      setCategorias(res.data || []);
    } catch (e) {}
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadCatalog();
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormData({
      sku: `PROD-${Math.floor(1000 + Math.random() * 9000)}`,
      nombre: '',
      descripcion: '',
      precio: '',
      stock: '',
      stock_minimo: '5',
      categoria_id: categorias[0]?.id || '1',
      unidad_medida: 'pzas'
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingProduct(p);
    setFormData({
      sku: p.sku,
      nombre: p.nombre,
      descripcion: p.descripcion || '',
      precio: p.precio,
      stock: p.stock,
      stock_minimo: p.stock_minimo || 5,
      categoria_id: p.categoria_id || '1',
      unidad_medida: p.unidad_medida || 'pzas'
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');
    setSaving(true);
    try {
      const roundQty = (v) => Math.round((parseFloat(v) || 0) * 1000) / 1000;
      if (editingProduct) {
        await api.productos.update(editingProduct.id, {
          nombre: formData.nombre,
          descripcion: formData.descripcion,
          precio: parseFloat(formData.precio),
          stock: roundQty(formData.stock),
          stock_minimo: roundQty(formData.stock_minimo),
          categoria_id: parseInt(formData.categoria_id, 10),
          unidad_medida: formData.unidad_medida
        });
        setSuccessMsg(`¡Producto '${formData.nombre}' actualizado correctamente!`);
      } else {
        await api.productos.create({
          sku: formData.sku,
          nombre: formData.nombre,
          descripcion: formData.descripcion,
          precio: parseFloat(formData.precio),
          stock: roundQty(formData.stock),
          stock_minimo: roundQty(formData.stock_minimo),
          categoria_id: parseInt(formData.categoria_id, 10),
          unidad_medida: formData.unidad_medida
        });
        setSuccessMsg(`¡Producto '${formData.nombre}' (${formData.sku}) creado (${formData.stock} ${formData.unidad_medida}) con éxito!`);
      }
      setModalOpen(false);
      setPage(1);
      loadCatalog();
    } catch (err) {
      if (err.response?.status === 403) {
        setFormError('Permiso denegado: Solo los usuarios con rol Administrador pueden crear o editar productos.');
      } else if (err.response?.status === 409) {
        setFormError(`El código SKU '${formData.sku}' ya existe en el sistema. Por favor genera o introduce un SKU único.`);
      } else {
        setFormError(err.response?.data?.error || err.response?.data?.mensaje || err.response?.data?.detalle || 'Error al guardar producto');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, nombre) => {
    if (!window.confirm(`¿Estás seguro de desactivar el producto '${nombre}'?`)) return;
    try {
      await api.productos.delete(id);
      loadCatalog();
    } catch (err) {
      alert('Error al desactivar producto');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Catálogo e Inventario</h1>
          <p className="text-xs text-slate-500">
            Control de productos normalizados (3FN) en PostgreSQL Supabase · {totalCount} productos registrados
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nuevo Producto
          </button>
        )}
      </div>

      {/* Banner de Éxito */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-sm font-semibold">{successMsg}</span>
          </div>
          <button 
            onClick={() => setSuccessMsg('')}
            className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o SKU..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </form>

        <select
          value={categoriaId}
          onChange={(e) => { setCategoriaId(e.target.value); setPage(1); }}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:outline-none"
        >
          <option value="">Todas las Categorías</option>
          {categorias.map(c => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      </div>

      {/* Tabla de Productos */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-600 mb-2" />
            <p className="text-sm">Cargando catálogo...</p>
          </div>
        ) : productos.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No se encontraron productos con los criterios actuales</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-700 uppercase text-[11px] font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">SKU</th>
                  <th className="px-5 py-3.5">Producto</th>
                  <th className="px-5 py-3.5">Categoría</th>
                  <th className="px-5 py-3.5">Precio</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Estado Inventario</th>
                  {isAdmin && <th className="px-5 py-3.5 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {productos.map(p => {
                  const stockCritico = p.stock <= p.stock_minimo;
                  const agotado = p.stock <= 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 font-mono font-bold text-slate-800">{p.sku}</td>
                      <td className="px-5 py-3">
                        <div className="font-bold text-slate-900">{p.nombre}</div>
                        <div className="text-[11px] text-slate-400 line-clamp-1">{p.descripcion}</div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 font-semibold text-xs">
                          {p.categoria_nombre || 'General'}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-extrabold text-slate-900">
                        ${parseFloat(p.precio).toFixed(2)} MXN
                        <span className="text-[11px] font-normal text-slate-400 ml-1">/ {p.unidad_medida || 'pzas'}</span>
                      </td>
                      <td className="px-5 py-3 font-bold text-slate-800">
                        {p.stock} {p.unidad_medida || 'pzas'}
                      </td>
                      <td className="px-5 py-3">
                        {agotado ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-red-100 text-red-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Agotado (0)
                          </span>
                        ) : stockCritico ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Stock Mínimo ({p.stock}/{p.stock_minimo})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                            <CheckCircle className="w-3.5 h-3.5" />
                            Existencias OK
                          </span>
                        )}
                      </td>

                      {isAdmin && (
                        <td className="px-5 py-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            title="Editar Producto"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(p.id, p.nombre)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Desactivar Producto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginación */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Página {page} de {totalPages}</span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* Modal para Crear / Editar Producto */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-extrabold text-base text-slate-900">
                {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">SKU (Único)</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingProduct)}
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Categoría</label>
                  <select
                    value={formData.categoria_id}
                    onChange={(e) => setFormData({ ...formData, categoria_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  >
                    {categorias.map(c => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nombre del Producto</label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descripción</label>
                <textarea
                  rows={2}
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Unidad de Medida (Venta y Stock)</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: 'pzas', label: '📦 Piezas (pzas)' },
                    { val: 'kg', label: '⚖️ Kilos (kg)' },
                    { val: 'L', label: '🫗 Litros (L)' }
                  ].map(u => (
                    <button
                      key={u.val}
                      type="button"
                      onClick={() => setFormData({ ...formData, unidad_medida: u.val })}
                      className={`py-2 px-2.5 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                        formData.unidad_medida === u.val
                          ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Precio ($ / {formData.unidad_medida})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={formData.precio}
                    onChange={(e) => setFormData({ ...formData, precio: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Stock ({formData.unidad_medida})</label>
                  <input
                    type="number"
                    step={formData.unidad_medida === 'pzas' ? '1' : '0.01'}
                    min="0"
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mínimo ({formData.unidad_medida})</label>
                  <input
                    type="number"
                    step={formData.unidad_medida === 'pzas' ? '1' : '0.01'}
                    min="0"
                    required
                    value={formData.stock_minimo}
                    onChange={(e) => setFormData({ ...formData, stock_minimo: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl"
                >
                  {saving ? 'Guardando...' : 'Guardar Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
