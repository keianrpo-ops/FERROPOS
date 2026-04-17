'use client';

import React, { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/components/auth-provider';
import { motion, AnimatePresence } from 'framer-motion';
import { Hammer, LogIn, Store, Mail, Lock, PlusCircle, UserPlus, MapPin, FileText, Phone, Building2 } from 'lucide-react';

export default function LoginPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Registro/Login States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  
  // Onboarding (SaaS Pro) States
  const [businessName, setBusinessName] = useState('');
  const [nit, setNit] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [chamberOfCommerce, setChamberOfCommerce] = useState('');

  const supabase = createClient();

  const needsOnboarding = user && !profile;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (err: any) {
      setError(err.message || "Error al iniciar sesión.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase.auth.signUp({ 
        email, 
        password,
        options: { data: { display_name: displayName } }
      });
      if (error) throw error;
      if (data.user) {
        setSuccess("Registro exitoso. Revisa tu correo.");
        setIsRegistering(false);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      // 1. Crear Tenant con datos legales y físicos
      const { data: tenant, error: tError } = await supabase
        .from('tenants')
        .insert({ 
          name: businessName,
          nit,
          address,
          phone,
          chamber_of_commerce_id: chamberOfCommerce,
          owner_id: user.id
        })
        .select()
        .single();
      
      if (tError) throw tError;

      // 2. Crear Perfil Admin
      const { error: pError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          tenant_id: tenant.id,
          display_name: displayName || user.email?.split('@')[0] || 'Admin',
          email: user.email!,
          role: 'admin'
        });
      
      if (pError) throw pError;

      await refreshProfile();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (needsOnboarding) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-2xl bg-white rounded-[40px] shadow-2xl p-10 border border-slate-100">
          <div className="text-center mb-10">
            <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-200">
              <Building2 className="text-white w-10 h-10" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Alta de Ferretería (SaaS)</h1>
            <p className="text-slate-500 font-medium mt-2">Completa los datos legales para contabilidad y soporte físico.</p>
          </div>

          <form onSubmit={handleOnboarding} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Nombre Comercial del Negocio</label>
              <input required className="w-full h-14 px-6 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none font-bold" value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="Ferretería Centro" />
            </div>
            <div>
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">NIT / RUT</label>
              <div className="relative">
                <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
                <input required className="w-full h-14 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none font-bold" value={nit} onChange={e => setNit(e.target.value)} placeholder="000.000.000-0" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Cámara de Comercio (C.P.)</label>
              <input required className="w-full h-14 px-6 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none font-bold" value={chamberOfCommerce} onChange={e => setChamberOfCommerce(e.target.value)} placeholder="H-000000" />
            </div>
            <div>
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Dirección Física (Soporte)</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
                <input required className="w-full h-14 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none font-bold" value={address} onChange={e => setAddress(e.target.value)} placeholder="Calle 123 #45-67" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Teléfono de Negocio</label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
                <input required className="w-full h-14 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none font-bold" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+57 ..." />
              </div>
            </div>
            
            <div className="md:col-span-2 pt-4">
              <button disabled={loading} type="submit" className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-100 transition-all flex items-center justify-center">
                {loading ? <div className="animate-spin w-6 h-6 border-4 border-white/30 border-t-white rounded-full" /> : "ACTIVAR SISTEMA POS"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md bg-white rounded-[40px] shadow-2xl p-10 border border-slate-100">
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-200">
            <Hammer className="text-white w-10 h-10" />
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter">FerroPOS</h1>
          <p className="text-slate-400 font-bold mt-2 uppercase tracking-widest text-[10px]">Sistema Contable para Ferreterías</p>
        </div>

        {error && <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-xs font-bold border border-red-100">{error}</div>}
        {success && <div className="mb-6 p-4 bg-green-50 text-green-600 rounded-2xl text-xs font-bold border border-green-100">{success}</div>}

        <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
          {isRegistering && (
            <div>
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Nombre de Usuario</label>
              <input required className="w-full h-14 px-6 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 font-bold" value={displayName} onChange={e => setDisplayName(e.target.value)} />
            </div>
          )}
          <div>
            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Email Profesional</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
              <input type="email" required className="w-full h-14 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 font-bold" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Contraseña</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
              <input type="password" required className="w-full h-14 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 font-bold" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          </div>
          <button disabled={loading} type="submit" className="w-full h-16 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-lg transition-all flex items-center justify-center shadow-2xl">
            {loading ? <div className="animate-spin w-6 h-6 border-4 border-white/30 border-t-white rounded-full" /> : (isRegistering ? 'Crear Cuenta Pro' : 'Acceder')}
          </button>
        </form>

        <div className="mt-10 pt-8 border-t border-slate-50 flex items-center justify-center">
          <button onClick={() => setIsRegistering(!isRegistering)} className="text-blue-600 font-black text-sm uppercase tracking-wide flex items-center gap-2">
            {isRegistering ? 'Volver al Inicio' : '¿Eres nuevo? Registra tu Negocio'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
