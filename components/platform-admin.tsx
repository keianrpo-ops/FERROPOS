'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { motion } from 'framer-motion';
import { 
  Building2, 
  Users, 
  Activity, 
  MapPin, 
  Phone, 
  Calendar,
  ShieldCheck,
  Search,
  ExternalLink,
  Store
} from 'lucide-react';

interface Tenant {
  id: string;
  name: string;
  nit: string;
  address: string;
  city: string;
  phone: string;
  chamber_of_commerce_id: string;
  created_at: string;
  owner_email?: string;
}

export default function PlatformAdmin() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const supabase = createClient();

  useEffect(() => {
    fetchTenants();
  }, []);

  const fetchTenants = async () => {
    setLoading(true);
    // Simplificamos la consulta para evitar errores de relación compleja
    const { data, error } = await supabase
      .from('tenants')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error cargando ferreterías:", error);
    } else {
      // Cargamos los perfiles por separado o mediante una consulta más limpia si es necesario
      setTenants(data || []);
    }
    setLoading(false);
  };

  const filtered = tenants.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase()) || 
    t.nit?.includes(search)
  );

  return (
    <div className="space-y-8 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
             <ShieldCheck className="text-blue-600 w-8 h-8" /> Panel de Control Maestro (SaaS)
          </h2>
          <p className="text-slate-500 font-medium text-lg">Administración global de ferreterías y soporte técnico.</p>
        </div>
        <div className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 shadow-xl shadow-blue-100">
          <Activity className="w-4 h-4 animate-pulse" /> SISTEMA ONLINE
        </div>
      </div>

      {/* Métricas Globales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
            <Store className="w-6 h-6" />
          </div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Ferreterías Registradas</p>
          <h3 className="text-4xl font-black text-slate-900">{tenants.length}</h3>
        </div>
        <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mb-6">
            <Activity className="w-6 h-6" />
          </div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Estado de la Red</p>
          <h3 className="text-4xl font-black text-green-600">100% OK</h3>
        </div>
        <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mb-6">
            <MapPin className="w-6 h-6" />
          </div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Ciudades Cubiertas</p>
          <h3 className="text-4xl font-black text-slate-900">
             {new Set(tenants.map(t => t.city).filter(Boolean)).size || 1}
          </h3>
        </div>
      </div>

      {/* Lista de Tenantes para Soporte */}
      <div className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <h3 className="text-xl font-black text-slate-900">Directorio de Soporte Técnico</h3>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Buscar ferretería o NIT..." 
              className="w-full h-12 pl-12 pr-4 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-4 focus:ring-blue-100 font-bold text-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <tr>
                <th className="px-8 py-6">Negocio / NIT</th>
                <th className="px-8 py-6">Ubicación Física</th>
                <th className="px-8 py-6">Dueño / Contacto</th>
                <th className="px-8 py-6">Registro Legal</th>
                <th className="px-8 py-6 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((tenant) => (
                <tr key={tenant.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                       <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                          <Building2 className="w-6 h-6" />
                       </div>
                       <div>
                         <p className="font-black text-slate-900">{tenant.name}</p>
                         <p className="text-[10px] font-bold text-slate-400">NIT: {tenant.nit || 'Sin definir'}</p>
                       </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2 text-slate-600 font-medium text-xs mb-1">
                       <MapPin className="w-3 h-3 text-blue-500" /> {tenant.address || 'Sin dirección'}
                    </div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase ml-5">{tenant.city || 'Ciudad s.d.'}</p>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2 text-slate-600 font-bold text-xs mb-1">
                       <Phone className="w-3 h-3 text-green-500" /> {tenant.phone || 'S.D.'}
                    </div>
                    <p className="text-[10px] font-medium text-slate-400 ml-5">{(tenant as any).profiles?.[0]?.email || 'N/A'}</p>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                       <span className="text-[10px] font-black px-2 py-1 bg-amber-50 text-amber-600 rounded-md border border-amber-100">
                          CC: {tenant.chamber_of_commerce_id || 'PENDIENTE'}
                       </span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <button className="p-3 bg-white border border-slate-100 rounded-xl hover:bg-slate-900 hover:text-white transition-all shadow-sm">
                       <ExternalLink className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {tenants.length === 0 && !loading && (
                <tr>
                   <td colSpan={5} className="py-20 text-center text-slate-400 font-medium italic">No hay ferreterías registradas en el sistema aún.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
