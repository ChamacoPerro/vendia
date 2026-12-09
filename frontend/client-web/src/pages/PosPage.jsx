import React, { useState, useEffect } from 'react';
import { 
  Search, 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  DollarSign, 
  CreditCard, 
  CheckCircle, 
  AlertCircle,
  Loader2,
  Package,
  Layers
} from 'lucide-react';
import { api } from '../services/api';

export default function PosPage() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Carrito de compras con persistencia en localStorage
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('vendia_cart');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('vendia_cart', JSON.stringify(cart));
    } catch (e) {}
  }, [cart]);
  const [moneda, setMoneda] = useState('MXN'); // MXN, USD, EUR
  const [tasasDivisas, setTasasDivisas] = useState({ USD: 0.052, EUR: 0.048 });
  const [processingSale, setProcessingSale] = useState(false);
  const [saleSuccess, setSaleSuccess] = useState(null);
  const [saleError, setSaleError] = useState('');

  useEffect(() => {
    loadData();
    loadRates();
  }, []);

  const loadData = async (catId = '', busq = '') => {
    setLoading(true);
    try {
      const [prodsRes, catsRes] = await Promise.all([
        api.productos.getAll({ categoria_id: catId, busqueda: busq, limit: 100 }),
        api.productos.getCategorias()
      ]);
      setProductos(prodsRes.data.productos || []);
      setCategorias(catsRes.data || []);
    } catch (e) {
      console.error('Error cargando catálogo:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadRates = async () => {
    try {
      const res = await api.ventas.getDivisas();
      if (res.data?.rates) {
        setTasasDivisas(res.data.rates);
      }
    } catch (e) {
      console.warn('Usando tasas por defecto');
    }
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    loadData(selectedCat, val);
  };

  const handleCategorySelect = (catId) => {
    setSelectedCat(catId);
    loadData(catId, search);
  };

  // Agregar al carrito verificando stock disponible
  const addToCart = (prod) => {
    setSaleError('');
    const unidad = prod.unidad_medida || 'pzas';
    const existing = cart.find(item => item.productoId === prod.id);
    const cantActual = existing ? parseFloat(existing.cantidad) || 0 : 0;
    const incremento = prod.stock >= 1 ? 1 : prod.stock;
    const nuevaCant = Math.round((cantActual + incremento) * 1000) / 1000;

    if (nuevaCant > prod.stock + 1e-6) {
      setSaleError(`No puedes agregar más de ${prod.stock} ${unidad} de '${prod.nombre}' (Stock límite alcanzado)`);
      return;
    }

    if (existing) {
      setCart(cart.map(item => 
        item.productoId === prod.id 
          ? { ...item, cantidad: nuevaCant, unidadMedida: unidad, subtotal: nuevaCant * item.precioUnitario }
          : item
      ));
    } else {
      setCart([...cart, {
        productoId: prod.id,
        sku: prod.sku,
        nombre: prod.nombre,
        precioUnitario: parseFloat(prod.precio),
        cantidad: incremento,
        unidadMedida: unidad,
        subtotal: incremento * parseFloat(prod.precio),
        stockMax: prod.stock
      }]);
    }
  };

  // Escuchar eventos de productos agregados directamente desde el Asistente IA
  useEffect(() => {
    const handleAddFromAi = (e) => {
      if (e.detail?.producto) {
        addToCart(e.detail.producto);
      }
    };
    window.addEventListener('vendia:add-to-cart', handleAddFromAi);
    return () => window.removeEventListener('vendia:add-to-cart', handleAddFromAi);
  }, [cart, productos]);

  const updateQuantity = (productoId, delta) => {
    setSaleError('');
    setCart(cart.map(item => {
      if (item.productoId === productoId) {
        const cantBase = parseFloat(item.cantidad) || 0;
        const nuevaCant = Math.round((cantBase + delta) * 1000) / 1000;
        const unidad = item.unidadMedida || 'pzas';
        if (nuevaCant <= 0) return null;
        if (nuevaCant > item.stockMax + 1e-6) {
          setSaleError(`Stock máximo alcanzado para ${item.nombre} (${item.stockMax} ${unidad} disponibles)`);
          return item;
        }
        return {
          ...item,
          cantidad: nuevaCant,
          subtotal: nuevaCant * item.precioUnitario
        };
      }
      return item;
    }).filter(Boolean));
  };

  const handleDirectQuantity = (productoId, rawValue) => {
    setSaleError('');
    if (rawValue === '') {
      setCart(cart.map(item => item.productoId === productoId ? { ...item, cantidad: '', subtotal: 0 } : item));
      return;
    }
    const parsed = parseFloat(rawValue);
    if (Number.isNaN(parsed) || parsed < 0) return;

    setCart(cart.map(item => {
      if (item.productoId === productoId) {
        const unidad = item.unidadMedida || 'pzas';
        const valor = unidad === 'pzas' ? Math.floor(parsed) : Math.round(parsed * 1000) / 1000;
        if (valor > item.stockMax + 1e-6) {
          setSaleError(`Stock máximo alcanzado para ${item.nombre} (${item.stockMax} ${unidad} disponibles)`);
          return {
            ...item,
            cantidad: item.stockMax,
            subtotal: item.stockMax * item.precioUnitario
          };
        }
        return {
          ...item,
          cantidad: valor,
          subtotal: valor * item.precioUnitario
        };
      }
      return item;
    }));
  };

  const removeFromCart = (productoId) => {
    setCart(cart.filter(i => i.productoId !== productoId));
  };

  const clearCart = () => {
    setCart([]);
    try { localStorage.removeItem('vendia_cart'); } catch (e) {}
    setSaleError('');
  };

  // Cálculos de totales
  const totalMXN = cart.reduce((acc, i) => acc + i.subtotal, 0);
  const totalUSD = totalMXN * (tasasDivisas.USD || 0.052);
  const totalEUR = totalMXN * (tasasDivisas.EUR || 0.048);

  const displayTotal = () => {
    if (moneda === 'USD') return `$${totalUSD.toFixed(2)} USD`;
    if (moneda === 'EUR') return `€${totalEUR.toFixed(2)} EUR`;
    return `$${totalMXN.toFixed(2)} MXN`;
  };

  // Registrar venta orquestada
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (cart.some(i => !parseFloat(i.cantidad) || parseFloat(i.cantidad) <= 0)) {
      setSaleError('Ingresa una cantidad válida mayor a 0 en todos los productos del carrito.');
      return;
    }
    setProcessingSale(true);
    setSaleError('');
    setSaleSuccess(null);

    try {
      const payload = {
        items: cart.map(i => ({
          productoId: i.productoId,
          sku: i.sku,
          nombre: i.nombre,
          cantidad: parseFloat(i.cantidad),
          unidadMedida: i.unidadMedida || 'pzas',
          precioUnitario: i.precioUnitario
        })),
        moneda: 'MXN'
      };

      const res = await api.ventas.create(payload);
      setSaleSuccess(res.data);
      clearCart();
      // Recargar catálogo para actualizar existencias descontadas
      loadData(selectedCat, search);
    } catch (err) {
      const msg = err.response?.data?.mensaje || err.response?.data?.error || 'Error al procesar la venta';
      setSaleError(msg);
    } finally {
      setProcessingSale(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      
      {/* Título y Alertas */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Punto de Venta (POS)</h1>
          <p className="text-xs text-slate-500">Registro de ventas en tiempo real con descuento atómico de inventario</p>
        </div>

        {/* Selector de Moneda (Frankfurter API) */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
          <DollarSign className="w-4 h-4 text-emerald-600" />
          <span className="text-xs font-semibold text-slate-600">Moneda de Cobro:</span>
          <div className="flex rounded-lg overflow-hidden border border-slate-200">
            {['MXN', 'USD', 'EUR'].map(m => (
              <button
                key={m}
                onClick={() => setMoneda(m)}
                className={`px-2.5 py-1 text-xs font-bold transition-all ${
                  moneda === m ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* ========================================================================= */}
        {/* PANEL IZQUIERDO: Catálogo y Búsqueda de Productos (8 cols) */}
        {/* ========================================================================= */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Barra de Búsqueda y Filtro de Categoría */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={handleSearchChange}
                placeholder="Buscar por nombre de producto o SKU..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            {/* Píldoras de Categorías */}
            <div className="flex gap-2 overflow-x-auto pb-1 text-xs">
              <button
                onClick={() => handleCategorySelect('')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-all ${
                  selectedCat === '' ? 'bg-slate-900 text-white font-semibold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Todas las categorías
              </button>
              {categorias.map(c => (
                <button
                  key={c.id}
                  onClick={() => handleCategorySelect(c.id)}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-all ${
                    String(selectedCat) === String(c.id) ? 'bg-blue-600 text-white font-semibold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {c.nombre}
                </button>
              ))}
            </div>
          </div>

          {/* Grilla de Productos */}
          {loading ? (
            <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Consultando catálogo de productos...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {productos.map(p => {
                const sinStock = p.stock <= 0;
                const stockBajo = p.stock <= p.stock_minimo;
                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2 mb-1.5">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          {p.sku}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          sinStock 
                            ? 'bg-red-100 text-red-700' 
                            : stockBajo 
                            ? 'bg-amber-100 text-amber-700' 
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {sinStock ? 'Agotado' : `${p.stock} ${p.unidad_medida || 'pzas'} disp.`}
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-slate-900 leading-snug line-clamp-2 mb-1">
                        {p.nombre}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mb-3">
                        {p.descripcion}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div>
                        <span className="text-base font-extrabold text-blue-600">
                          ${parseFloat(p.precio).toFixed(2)}
                        </span>
                        <span className="text-[10px] text-slate-400 ml-1">MXN / {p.unidad_medida || 'pzas'}</span>
                      </div>

                      <button
                        onClick={() => addToCart(p)}
                        disabled={sinStock}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Agregar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>

        {/* ========================================================================= */}
        {/* PANEL DERECHO: Carrito de Venta y Cobro (4 cols) */}
        {/* ========================================================================= */}
        <div id="vendia-mobile-cart" className="lg:col-span-4 scroll-mt-24">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-5 sticky top-24">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-blue-600" />
                <h2 className="font-bold text-slate-900 text-base">Orden de Venta</h2>
              </div>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-red-500 hover:text-red-700 font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Vaciar
                </button>
              )}
            </div>

            {/* Error de Venta / Inventario */}
            {saleError && (
              <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{saleError}</span>
              </div>
            )}

            {/* Éxito de Venta */}
            {saleSuccess && (
              <div className="mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                <div className="flex items-center gap-1.5 font-bold mb-1 text-emerald-700">
                  <CheckCircle className="w-4 h-4" />
                  ¡Venta Registrada Exitosamente!
                </div>
                <p><b>Folio:</b> {saleSuccess.venta?.folio}</p>
                <p><b>Total:</b> ${saleSuccess.venta?.total?.toFixed(2)} MXN (${saleSuccess.venta?.totalUSD?.toFixed(2)} USD)</p>
                <p className="text-[10px] text-emerald-600 mt-1">Inventario descontado atómicamente en PostgreSQL.</p>
              </div>
            )}

            {/* Lista de Partidas en Carrito */}
            <div className="divide-y divide-slate-100 max-h-[320px] overflow-y-auto my-3">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-xs">El carrito está vacío</p>
                  <p className="text-[11px] text-slate-400">Selecciona productos del catálogo</p>
                </div>
              ) : (
                cart.map(item => {
                  const unidad = item.unidadMedida || 'pzas';
                  return (
                  <div key={item.productoId} className="py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 truncate">{item.nombre}</p>
                      <p className="text-[11px] text-slate-500">
                        ${item.precioUnitario.toFixed(2)}/{unidad} x {item.cantidad || 0} {unidad} = <span className="font-semibold text-slate-900">${item.subtotal.toFixed(2)}</span>
                      </p>
                    </div>

                    {/* Controles de Cantidad (Editable para kg, L o pzas) */}
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateQuantity(item.productoId, -1)}
                        className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors shrink-0"
                        title="Disminuir 1"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        step={unidad === 'pzas' ? '1' : '0.1'}
                        min={unidad === 'pzas' ? '1' : '0.01'}
                        max={item.stockMax}
                        value={item.cantidad}
                        onChange={(e) => handleDirectQuantity(item.productoId, e.target.value)}
                        onBlur={() => {
                          if (item.cantidad === '' || parseFloat(item.cantidad) <= 0) {
                            handleDirectQuantity(item.productoId, unidad === 'pzas' ? '1' : '0.5');
                          }
                        }}
                        className="w-12 text-center text-xs font-bold bg-slate-50 border border-slate-200 rounded-md py-0.5 px-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <span className="text-[10px] font-semibold text-slate-500 w-6">{unidad}</span>
                      <button
                        onClick={() => updateQuantity(item.productoId, 1)}
                        className="w-6 h-6 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 flex items-center justify-center transition-colors shrink-0"
                        title="Aumentar 1"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  );
                })
              )}
            </div>

            {/* Resumen de Totales y Conversión */}
            {cart.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Subtotal MXN:</span>
                  <span>${totalMXN.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Equivalente USD (Frankfurter):</span>
                  <span>${totalUSD.toFixed(2)} USD</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-100">
                  <span>Total a Pagar:</span>
                  <span className="text-blue-600">{displayTotal()}</span>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={processingSale}
                  className="w-full mt-4 py-3 bg-gradient-to-r from-blue-600 to-teal-500 hover:from-blue-700 hover:to-teal-600 disabled:opacity-50 text-white font-extrabold rounded-xl shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 text-sm transition-all"
                >
                  {processingSale ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Orquestando venta e inventario...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      Completar Venta ({displayTotal()})
                    </>
                  )}
                </button>
              </div>
            )}

          </div>
        </div>

      </div>

      {/* Botón flotante de Carrito SOLO para pantallas móviles/tablet (no modifica la web de PC) */}
      <button
        type="button"
        onClick={() => document.getElementById('vendia-mobile-cart')?.scrollIntoView({ behavior: 'smooth' })}
        className="lg:hidden fixed bottom-3 left-3 z-40 flex items-center gap-2 px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-full shadow-2xl border border-slate-700 active:scale-95 transition-all text-xs font-bold"
      >
        <ShoppingCart className="w-4 h-4 text-teal-400" />
        <span>Carrito ({cart.length})</span>
        {cart.length > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-extrabold">
            {displayTotal()}
          </span>
        )}
      </button>

    </div>
  );
}
