import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  X, 
  MessageSquare, 
  Sparkles, 
  Loader2, 
  RefreshCw, 
  ShoppingCart, 
  Check, 
  AlertTriangle, 
  TrendingUp, 
  CloudSun 
} from 'lucide-react';
import { api } from '../services/api';

export default function ChatAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [addedItem, setAddedItem] = useState(null);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: '¡Hola! Soy el **Asistente Virtual Inteligente de VendIA** 🤖\n\nPuedo consultar existencias en tiempo real de los 215 productos, verificar precios, alertar sobre stock bajo, darte métricas de venta y recomendar estrategias de venta cruzada con Inteligencia Artificial.',
      motor: 'VendIA Cognition Engine',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleSend = async (textToSend) => {
    const q = textToSend || input;
    if (!q.trim() || loading) return;

    const userMsg = {
      sender: 'user',
      text: q,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const ultimosMensajes = messages
      .filter(m => m.text && (m.sender === 'user' || m.sender === 'bot'))
      .slice(-6)
      .map(m => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.text
      }));

    try {
      const res = await api.ia.chat(q, ultimosMensajes);
      const botMsg = {
        sender: 'bot',
        text: res.data.respuesta,
        motor: res.data.motor,
        herramienta: res.data.herramienta_usada,
        productos: res.data.productos_relacionados || [],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          sender: 'bot',
          text: 'Disculpa, ocurrió un detalle al conectar con el motor de IA. Asegúrate de que el microservicio ms-ia esté activo.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (prod) => {
    // 1. Notificar a PosPage si está activa
    window.dispatchEvent(new CustomEvent('vendia:add-to-cart', { detail: { producto: prod } }));
    
    // 2. Persistir directamente en localStorage para que esté en el carrito aunque estés en otra pestaña
    try {
      const saved = localStorage.getItem('vendia_cart');
      const curCart = saved ? JSON.parse(saved) : [];
      const existing = curCart.find(item => item.productoId === prod.id);
      const unidad = prod.unidad_medida || 'pzas';
      const incremento = prod.stock >= 1 ? 1 : prod.stock;
      if (existing) {
        const nuevaCant = Math.min(prod.stock, Math.round(((parseFloat(existing.cantidad) || 0) + incremento) * 1000) / 1000);
        existing.cantidad = nuevaCant;
        existing.unidadMedida = unidad;
        existing.subtotal = nuevaCant * existing.precioUnitario;
      } else {
        curCart.push({
          productoId: prod.id,
          sku: prod.sku,
          nombre: prod.nombre,
          precioUnitario: parseFloat(prod.precio),
          cantidad: incremento,
          unidadMedida: unidad,
          subtotal: incremento * parseFloat(prod.precio),
          stockMax: prod.stock
        });
      }
      localStorage.setItem('vendia_cart', JSON.stringify(curCart));
    } catch (e) {}

    setAddedItem(prod.id);
    setTimeout(() => setAddedItem(null), 2000);
  };

  const resetChat = () => {
    setMessages([
      {
        sender: 'bot',
        text: '¡Conversación reiniciada! ¿En qué producto o reporte puedo ayudarte ahora?',
        motor: 'VendIA Cognition Engine',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const quickPrompts = [
    { label: "🛎️ Servicio al cliente", query: "¿Cuáles son sus horarios, formas de pago y política de devoluciones o garantías?" },
    { label: "🌮 Tacos de asada", query: "¿Qué me recomiendas comprar si quiero hacer tacos de asada?" },
    { label: "🍲 Pozole casero", query: "¿Qué me recomiendas comprar para un pozole y qué ingredientes tienen aquí?" },
    { label: "☕ ¿Hay café Legal?", query: "¿Tenemos café Legal en existencia y cuánto cuesta?" },
    { label: "💡 Aumentar ventas", query: "¿Qué consejos y estrategias me das para aumentar el ticket promedio de la tienda?" },
    { label: "📊 Ventas de hoy", query: "¿Cuánto hemos vendido hoy y cuál es el ticket promedio?" },
    { label: "⛅ Clima Pachuca", query: "¿Qué clima hace en Pachuca y qué estrategia de ventas recomiendas?" }
  ];

  // Formateador simple de markdown a texto enriquecido
  const renderFormattedText = (text) => {
    const lines = text.split('\n');
    return lines.map((line, lIdx) => {
      // Reemplazo básico de negritas **texto**
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <span key={lIdx} className="block mb-1">
          {parts.map((p, pIdx) => {
            if (p.startsWith('**') && p.endsWith('**')) {
              return <strong key={pIdx} className="font-semibold text-slate-900">{p.slice(2, -2)}</strong>;
            }
            if (p.startsWith('`') && p.endsWith('`')) {
              return <code key={pIdx} className="px-1 py-0.5 bg-slate-100 text-blue-700 font-mono text-[11px] rounded">{p.slice(1, -1)}</code>;
            }
            return p;
          })}
        </span>
      );
    });
  };

  return (
    <div className="fixed bottom-3 right-3 left-3 sm:left-auto sm:bottom-6 sm:right-6 z-50 flex justify-end">
      {/* Botón flotante para abrir el chat */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-500 hover:from-blue-700 hover:to-teal-600 text-white rounded-full shadow-2xl shadow-blue-500/40 hover:scale-105 active:scale-95 transition-all font-semibold text-sm cursor-pointer border border-white/20"
        >
          <Bot className="w-5 h-5 animate-pulse text-teal-200" />
          <span>Asistente IA Inteligente</span>
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-300 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-200"></span>
          </span>
        </button>
      )}

      {/* Ventana de Chat */}
      {isOpen && (
        <div className="w-full sm:w-[440px] h-[78vh] max-h-[580px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          
          {/* Header del Chat */}
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-900 text-white p-3.5 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center">
                <Bot className="w-5 h-5 text-teal-300" />
              </div>
              <div>
                <h4 className="font-bold text-sm flex items-center gap-1.5 text-white">
                  VendIA Cognition Assistant
                  <Sparkles className="w-3.5 h-3.5 text-teal-300" />
                </h4>
                <p className="text-[10px] text-teal-200/80 font-medium">RAG Dinámico • 215 Productos • Market Basket IA</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={resetChat}
                title="Reiniciar conversación"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Área de Mensajes */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/70">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed shadow-sm ${
                    m.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-br-xs'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                  }`}
                >
                  <div className={m.sender === 'user' ? 'text-white' : 'text-slate-800'}>
                    {m.sender === 'user' ? m.text : renderFormattedText(m.text)}
                  </div>

                  {/* Tarjetas de productos devueltas por la IA */}
                  {m.productos && m.productos.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <ShoppingCart className="w-3 h-3 text-blue-600" />
                        Acción Rápida en Punto de Venta:
                      </p>
                      {m.productos.map(p => (
                        <div key={p.id} className="p-2 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2 hover:bg-blue-50/50 transition-colors">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-slate-900 text-xs truncate">{p.nombre}</p>
                            <p className="text-[10px] text-slate-500">
                              SKU: <span className="font-mono text-blue-700">{p.sku}</span> • Stock: <span className={p.stock <= 10 ? 'text-amber-600 font-bold' : 'text-emerald-700 font-semibold'}>{p.stock} {p.unidad_medida || 'pzas'}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">${parseFloat(p.precio).toFixed(2)}<span className="text-[9px] font-normal text-slate-400">/{p.unidad_medida || 'pzas'}</span></span>
                            <button
                              onClick={() => handleAddToCart(p)}
                              disabled={p.stock <= 0}
                              className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 shadow-xs transition-all ${
                                addedItem === p.id 
                                  ? 'bg-emerald-600 text-white' 
                                  : 'bg-blue-600 hover:bg-blue-700 text-white active:scale-95 disabled:opacity-40'
                              }`}
                            >
                              {addedItem === p.id ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Agregado</span>
                                </>
                              ) : (
                                <>
                                  <span>+ Carrito</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Pie de mensaje con metadatos de herramienta y motor */}
                  {m.sender === 'bot' && (m.herramienta || m.motor) && (
                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                      {m.herramienta && (
                        <span className="flex items-center gap-1 text-teal-700 font-medium">
                          <Sparkles className="w-3 h-3" />
                          {m.herramienta}
                        </span>
                      )}
                      {m.motor && (
                        <span className="text-slate-400 font-mono text-[9px]">{m.motor}</span>
                      )}
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 mt-1 px-1">{m.time}</span>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2.5 text-xs text-slate-600 bg-white border border-slate-200 px-3.5 py-2.5 rounded-2xl w-fit shadow-xs animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>Analizando catálogo de 215 productos y métricas...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Sugerencias Rápidas Mejoradas */}
          <div className="px-3 py-2 bg-slate-100/80 border-t border-slate-200 flex gap-1.5 overflow-x-auto text-[11px] scrollbar-none">
            {quickPrompts.map((p, i) => (
              <button
                key={i}
                onClick={() => handleSend(p.query)}
                className="whitespace-nowrap px-2.5 py-1 bg-white hover:bg-blue-50 border border-slate-200 text-slate-700 hover:text-blue-700 font-medium rounded-full shadow-2xs transition-all active:scale-95"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Formulario de Entrada */}
          <form
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta por cualquier producto, stock, clima o ventas..."
              className="flex-1 bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl shadow-md transition-all cursor-pointer active:scale-95"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      )}
    </div>
  );
}
