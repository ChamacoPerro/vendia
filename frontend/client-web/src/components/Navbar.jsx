import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  ShoppingCart, 
  Package, 
  BarChart3, 
  BrainCircuit, 
  Users, 
  LogOut,
  Sparkles,
  ShieldCheck
} from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, logout, hasRole } = useAuth();

  const navItems = [
    { id: 'pos', label: user?.rol === 'Comprador' ? 'Tienda / Comprar' : 'Punto de Venta', icon: ShoppingCart, roles: ['Administrador', 'Vendedor', 'Comprador'] },
    { id: 'catalog', label: 'Catálogo e Inventario', icon: Package, roles: ['Administrador', 'Vendedor', 'Consultor', 'Comprador'] },
    { id: 'reports', label: 'Reportes y Clima', icon: BarChart3, roles: ['Administrador', 'Consultor', 'Vendedor'] },
    { id: 'ai', label: 'IA Predictiva', icon: BrainCircuit, roles: ['Administrador', 'Consultor'] },
    { id: 'users', label: 'Usuarios y Roles', icon: Users, roles: ['Administrador'] },
  ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        
        {/* Logo & Marca */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-teal-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-blue-200 bg-clip-text text-transparent">
              VendIA
            </span>
            <span className="hidden sm:inline-block ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
              SOA + Nube
            </span>
          </div>
        </div>

        {/* Navegación por Roles (RBAC) */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map(item => {
            if (!hasRole(...item.roles)) return null;
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold' 
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {item.label}
                {item.id === 'users' && (
                  <span className="text-[10px] bg-purple-500/30 text-purple-200 border border-purple-500/40 px-1.5 py-0.5 rounded-md font-bold">
                    Admin
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Perfil del Usuario & Logout */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold text-slate-100 truncate max-w-[150px]">{user?.nombre}</p>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-400">
              <ShieldCheck className="w-3 h-3" />
              {user?.rol}
            </span>
          </div>

          <button
            onClick={logout}
            title="Cerrar Sesión"
            className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

      </div>

      {/* Navegación Móvil */}
      <div className="md:hidden flex overflow-x-auto px-2 py-2 gap-1 border-t border-slate-800 bg-slate-900/90">
        {navItems.map(item => {
          if (!hasRole(...item.roles)) return null;
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs whitespace-nowrap ${
                isActive ? 'bg-blue-600 text-white font-semibold' : 'text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
