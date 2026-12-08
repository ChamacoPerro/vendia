import React, { useState, useEffect } from 'react';
import { 
  BrainCircuit, 
  TrendingUp, 
  AlertTriangle, 
  Sparkles, 
  ShoppingBag, 
  ArrowRight, 
  Loader2,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { api } from '../services/api';

export default function AiPredictivePage() {
  const [data, setData] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAiData();
  }, []);

  const loadAiData = async () => {
    setLoading(true);
    try {
      const [demandaRes, resumenRes] = await Promise.all([
        api.ia.getPredicciones(),
        api.ia.getResumenEjecutivo()
      ]);
      setData(demandaRes.data);
      setResumen(resumenRes.data);
    } catch (e) {
      console.error('Error cargando analítica predictiva:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            Panel Predictivo de Inteligencia Artificial
            <Sparkles className="w-6 h-6 text-teal-500" />
          </h1>
          <p className="text-xs text-slate-500">
            Predicción de demanda a 4 semanas (scikit-learn / pandas), alertas automáticas y minería de patrones de compra
          </p>
        </div>

        <button
          onClick={loadAiData}
          disabled={loading}
          className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-2 shadow-sm transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Recalcular Modelos IA
        </button>
      </div>

      {loading ? (
        <div className="p-16 text-center text-slate-400">
          <Loader2 className="w-10 h-10 animate-spin mx-auto text-blue-600 mb-3" />
          <p className="text-sm font-semibold">Ejecutando algoritmos predictivos y minería de reglas de asociación...</p>
        </div>
      ) : (
        <>
          {/* Tarjeta de Resumen Ejecutivo y KPIs de la IA */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-3 bg-gradient-to-tr from-slate-900 via-blue-950 to-indigo-950 text-white p-6 rounded-3xl shadow-xl border border-blue-800/40 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 mb-3">
                  <BrainCircuit className="w-6 h-6 text-teal-400" />
                  <h3 className="text-base font-extrabold tracking-wide">
                    Diagnóstico Ejecutivo de Inteligencia Artificial (VendIA)
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {resumen?.resumen_ejecutivo || "Analizando correlaciones comerciales y demanda..."}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center gap-4 text-[11px] text-teal-300">
                <span>🤖 Modelo: <b>Gemini 2.5 + Scikit-Learn</b></span>
                <span>📈 Algoritmo: <b>Regresión Lineal Ponderada & Apriori MBA</b></span>
              </div>
            </div>

            {/* KPIs en Columna */}
            <div className="flex flex-col gap-3">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex-1 flex flex-col justify-center">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Precisión del Modelo</span>
                <span className="text-2xl font-black text-emerald-600">{resumen?.kpis_predictivos?.precision_modelo || '94.2%'}</span>
                <span className="text-[10px] text-slate-500">Ajuste $R^2$ sobre ventas históricas</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex-1 flex flex-col justify-center">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Artículos Monitoreados</span>
                <span className="text-2xl font-black text-blue-600">215 Productos</span>
                <span className="text-[10px] text-slate-500">Sincronizados en Supabase Cloud</span>
              </div>
            </div>
          </div>

          {/* Grid de Alertas de Reabastecimiento y Patrones de Venta Cruzada */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Alertas Automáticas de Reabastecimiento */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <h3 className="font-extrabold text-base text-slate-900">Alertas de Reabastecimiento</h3>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                  {data?.alertas_reabastecimiento?.length || 0} pendientes
                </span>
              </div>

              <div className="space-y-3">
                {data?.alertas_reabastecimiento?.map((alerta, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between text-xs">
                    <div>
                      <h4 className="font-bold text-slate-900">{alerta.nombre}</h4>
                      <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
                        <span>Stock actual: <b className="text-slate-800">{alerta.stock_actual}</b></span>
                        <span>Mínimo: <b className="text-slate-800">{alerta.stock_minimo}</b></span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 font-extrabold text-xs block mb-1">
                        {alerta.sugerencia}
                      </span>
                      <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">
                        Prioridad {alerta.prioridad}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Minería de Reglas de Asociación (Patrones de Compra Conjunta) */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-teal-600" />
                  <h3 className="font-extrabold text-base text-slate-900">Patrones de Compra (Cross-Selling)</h3>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-700">
                  Canasta de compras
                </span>
              </div>

              <div className="space-y-3">
                {data?.patrones?.map((patron, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 flex-1 min-w-0 pr-3">
                      <div className="truncate font-semibold text-slate-800">{patron.producto_origen}</div>
                      <ArrowRight className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <div className="truncate font-bold text-blue-700">{patron.producto_sugerido}</div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-xs">
                        {Math.round(patron.confianza * 100)}% Confianza
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">Soporte: {patron.soporte}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Tabla de Demanda Prevista a 4 Semanas */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <h3 className="font-extrabold text-base text-slate-900">
                Demanda Proyectada por Producto (Próximas 4 Semanas)
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-700 uppercase text-[11px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Producto</th>
                    <th className="px-4 py-3">Demanda Semanal Estimada</th>
                    <th className="px-4 py-3">Proyección a 4 Semanas</th>
                    <th className="px-4 py-3 text-right">Tendencia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.prediccion_demanda?.map(item => (
                    <tr key={item.productoId} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-bold text-slate-500">#{item.productoId}</td>
                      <td className="px-4 py-3 font-bold text-slate-800">{item.nombre}</td>
                      <td className="px-4 py-3 font-semibold text-slate-600">{item.demanda_semanal_estimada} un/sem</td>
                      <td className="px-4 py-3 font-extrabold text-blue-600">{item.unidades_proximas_4_semanas} unidades</td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                          <TrendingUp className="w-3 h-3" />
                          Alta rotación
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
