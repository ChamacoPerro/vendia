import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  FileSpreadsheet, 
  CloudSun, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Package, 
  Download,
  Loader2,
  Calendar,
  Thermometer,
  Wind,
  Droplets
} from 'lucide-react';
import { api } from '../services/api';

export default function ReportsPage() {
  const [analitica, setAnalitica] = useState(null);
  const [clima, setClima] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);

  useEffect(() => {
    loadReportsData();
  }, []);

  const loadReportsData = async () => {
    setLoading(true);
    try {
      const [resAnalitico, resClima] = await Promise.all([
        api.reportes.getAnalitico(),
        api.reportes.getClima()
      ]);
      setAnalitica(resAnalitico.data);
      setClima(resClima.data);
    } catch (e) {
      console.error('Error cargando reportes:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await api.reportes.downloadPdf();
    } catch (e) {
      alert('Error descargando reporte PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadExcel = async () => {
    setDownloadingExcel(true);
    try {
      await api.reportes.downloadExcel();
    } catch (e) {
      alert('Error descargando reporte Excel');
    } finally {
      setDownloadingExcel(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Header y Botones de Descarga */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Reportes y Analítica</h1>
          <p className="text-xs text-slate-500">
            Generación de reportes profesionales en PDF y Excel con logotipo y consumo de REST de clima
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-red-500/20 transition-all"
          >
            {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            Exportar PDF
          </button>

          <button
            onClick={handleDownloadExcel}
            disabled={downloadingExcel}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-emerald-500/20 transition-all"
          >
            {downloadingExcel ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
            Exportar Excel
          </button>
        </div>
      </div>

      {/* Tarjeta de Clima en Vivo (Open-Meteo REST API - CU5 / HU-14) */}
      {clima && (
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-5 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-blue-800/40">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-3xl shadow-inner">
              {clima.icono || '🌤️'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-white">Clima en Sucursal Central</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-400/20 text-teal-300 border border-teal-400/30">
                  Open-Meteo Live API
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {clima.ciudad} · {clima.descripcion}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 text-center border-t md:border-t-0 md:border-l border-white/10 pt-3 md:pt-0 md:pl-6">
            <div>
              <div className="flex items-center justify-center gap-1 text-slate-300 text-xs">
                <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                <span>Temp.</span>
              </div>
              <p className="text-lg font-black text-white">{clima.temperatura}°C</p>
            </div>

            <div>
              <div className="flex items-center justify-center gap-1 text-slate-300 text-xs">
                <Droplets className="w-3.5 h-3.5 text-blue-400" />
                <span>Humedad</span>
              </div>
              <p className="text-lg font-black text-white">{clima.humedad}%</p>
            </div>

            <div>
              <div className="flex items-center justify-center gap-1 text-slate-300 text-xs">
                <Wind className="w-3.5 h-3.5 text-teal-400" />
                <span>Viento</span>
              </div>
              <p className="text-lg font-black text-white">{clima.viento_kmh} km/h</p>
            </div>
          </div>
        </div>
      )}

      {/* Tarjetas de Métricas Clave (KPIs) */}
      {analitica?.resumen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 block mb-1">Ventas Brutas Totales</span>
            <span className="text-2xl font-black text-slate-900">
              ${analitica.resumen.totalVentasMXN.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-slate-400 ml-1">MXN</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 block mb-1">Total en Moneda Extranjera</span>
            <span className="text-2xl font-black text-blue-600">
              ${analitica.resumen.totalVentasUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-slate-400 ml-1">USD (Frankfurter)</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 block mb-1">Total de Transacciones</span>
            <span className="text-2xl font-black text-slate-900">
              {analitica.resumen.numeroTransacciones}
            </span>
            <span className="text-xs text-emerald-600 font-semibold ml-2">Operaciones</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 block mb-1">Ticket Promedio</span>
            <span className="text-2xl font-black text-teal-600">
              ${analitica.resumen.ticketPromedioMXN.toFixed(2)}
            </span>
            <span className="text-xs text-slate-400 ml-1">MXN / Venta</span>
          </div>
        </div>
      )}

      {/* Tablas de Análisis: Por Vendedor y Top Productos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Ventas por Vendedor */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-blue-600" />
            <h3 className="font-extrabold text-base text-slate-900">Ventas por Vendedor</h3>
          </div>

          <div className="space-y-3">
            {analitica?.ventasPorVendedor && Object.entries(analitica.ventasPorVendedor).map(([vendedor, total]) => (
              <div key={vendedor} className="p-3 bg-slate-50 rounded-xl flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">{vendedor}</span>
                <span className="font-extrabold text-blue-600 text-sm">
                  ${parseFloat(total).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Productos más vendidos */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Package className="w-5 h-5 text-teal-600" />
            <h3 className="font-extrabold text-base text-slate-900">Top Productos Vendidos</h3>
          </div>

          <div className="space-y-2.5">
            {analitica?.topProductosMasVendidos?.map((prod, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 text-xs transition-colors">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-blue-100 text-blue-700 font-extrabold flex items-center justify-center text-[10px] shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-medium text-slate-800 truncate">{prod.nombre}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-extrabold text-slate-900">{prod.cantidad} unidades</span>
                  <span className="text-[11px] text-slate-400 block">${prod.ingresos.toFixed(2)} MXN</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
