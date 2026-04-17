'use client';

import React, { useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import LoginPage from '@/components/login-page';
import POS from '@/components/pos';
import Products from '@/components/products';
import Reports from '@/components/reports';
import Suppliers from '@/components/suppliers';
import Purchases from '@/components/purchases';
import Clients from '@/components/clients';
import PlatformAdmin from '@/components/platform-admin';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingBag, 
  Package, 
  BarChart3, 
  LogOut, 
  Settings, 
  Hammer, 
  Menu, 
  X, 
  User as UserIcon,
  Truck,
  ShoppingCart as ShoppingCartIcon,
  Users,
  ShieldCheck
} from 'lucide-react';

type View = 'pos' | 'products' | 'reports' | 'suppliers' | 'purchases' | 'clients' | 'master_admin';

export default function AppContent() {
  const { user, profile, loading } = useAuth();
  const [activeView, setActiveView] = useState<View>('pos');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const supabase = createClient();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-slate-400 font-medium">Conectando a Supabase...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const navItems = [
    { id: 'pos', label: 'Ventas (POS)', icon: ShoppingBag, color: 'text-blue-600', bg: 'bg-blue-50' },
    { id: 'products', label: 'Productos', icon: Package, color: 'text-amber-600', bg: 'bg-amber-50' },
    { id: 'purchases', label: 'Compras', icon: ShoppingCartIcon, color: 'text-green-600', bg: 'bg-green-50' },
    { id: 'suppliers', label: 'Proveedores', icon: Truck, color: 'text-slate-600', bg: 'bg-slate-50' },
    { id: 'clients', label: 'Clientes', icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { id: 'reports', label: 'Reportes', icon: BarChart3, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  // Si eres el administrador principal, verás el panel de control maestro
  const isSuperAdmin = user?.email === 'restrepojuanalhayashomestore@gmail.com';
  
  if (isSuperAdmin) {
    navItems.push({ id: 'master_admin', label: 'Admin Maestro', icon: ShieldCheck, color: 'text-red-600', bg: 'bg-red-50' });
  }

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const CurrentIcon = navItems.find(i => i.id === activeView)?.icon || ShoppingBag;

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-hidden">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex flex-col w-72 bg-white border-r border-slate-200">
        <div className="p-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200 flex-shrink-0">
            <Hammer className="text-white w-5 h-5" />
          </div>
          <span className="text-xl font-display font-black text-slate-900 tracking-tight">FerroPOS</span>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id as View)}
                className={`w-full flex items-center gap-3 p-4 rounded-2xl transition-all duration-200 group ${
                  isActive 
                    ? `${item.bg} ${item.color} font-bold shadow-sm` 
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
                {isActive && (
                  <motion.div layoutId="nav-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-current" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 mt-auto">
          <div className="bg-slate-50 rounded-2xl p-4 mb-4 border border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-200 shadow-sm">
              <UserIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{profile?.display_name || user.email}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-black">{profile?.role || 'User'}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 p-4 rounded-2xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all group"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-bold">Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header Mobile / Title Area */}
        <header className="h-20 bg-white border-b border-slate-200 px-6 lg:px-10 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-50 rounded-xl"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-3 text-slate-900">
              <CurrentIcon className="w-6 h-6 text-slate-400" />
              <h1 className="text-xl font-display font-bold">
                {navItems.find(i => i.id === activeView)?.label}
              </h1>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button className="p-3 bg-slate-50 text-slate-400 hover:text-slate-600 rounded-xl transition-colors border border-slate-100">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* View Viewport */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {activeView === 'pos' && <POS />}
            {activeView === 'products' && <Products />}
            {activeView === 'purchases' && <Purchases />}
            {activeView === 'suppliers' && <Suppliers />}
            {activeView === 'clients' && <Clients />}
            {activeView === 'reports' && <Reports />}
            {activeView === 'master_admin' && <PlatformAdmin />}
          </motion.div>
        </div>
      </main>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              className="fixed inset-y-0 left-0 w-80 bg-white z-50 lg:hidden flex flex-col shadow-2xl"
            >
              <div className="p-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                    <Hammer className="text-white w-5 h-5" />
                  </div>
                  <span className="text-xl font-display font-black text-slate-900">FerroPOS</span>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} className="p-2 text-slate-400">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 px-4 space-y-2">
                {navItems.map((item) => {
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => { setActiveView(item.id as View); setIsSidebarOpen(false); }}
                      className={`w-full flex items-center gap-3 p-4 rounded-2xl transition-all ${
                        isActive ? `${item.bg} ${item.color} font-bold` : 'text-slate-500'
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-6 border-t border-slate-100">
                <button onClick={handleLogout} className="flex items-center gap-3 text-red-600 font-bold p-2">
                  <LogOut className="w-5 h-5" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
