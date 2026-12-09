import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ChatAssistant from './components/ChatAssistant';
import LoginPage from './pages/LoginPage';
import PosPage from './pages/PosPage';
import CatalogPage from './pages/CatalogPage';
import ReportsPage from './pages/ReportsPage';
import AiPredictivePage from './pages/AiPredictivePage';
import UsersPage from './pages/UsersPage';
import { Loader2 } from 'lucide-react';

export default function App() {
  const { user, loading, hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('pos');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
          <p className="text-sm font-semibold text-slate-300">Iniciando plataforma VendIA...</p>
        </div>
      </div>
    );
  }

  // Si no hay usuario autenticado, mostrar login
  if (!user) {
    return <LoginPage />;
  }

  // Ajustar tab inicial según rol si el usuario no tiene acceso a 'pos'
  const effectiveTab = (!hasRole('Administrador', 'Vendedor', 'Comprador') && activeTab === 'pos')
    ? 'catalog'
    : activeTab;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar activeTab={effectiveTab} setActiveTab={setActiveTab} />

      <main className="flex-1">
        {effectiveTab === 'pos' && hasRole('Administrador', 'Vendedor', 'Comprador') && <PosPage />}
        {effectiveTab === 'catalog' && <CatalogPage />}
        {effectiveTab === 'reports' && <ReportsPage />}
        {effectiveTab === 'ai' && hasRole('Administrador', 'Consultor') && <AiPredictivePage />}
        {effectiveTab === 'users' && hasRole('Administrador') && <UsersPage />}
      </main>

      {/* Asistente Virtual Flotante para Compradores, Vendedores y Administradores */}
      {hasRole('Administrador', 'Vendedor', 'Comprador') && <ChatAssistant />}
    </div>
  );
}
