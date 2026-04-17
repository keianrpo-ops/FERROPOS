'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth-provider';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Edit2, UserPlus, X, Phone, User as UserIcon } from 'lucide-react';

interface Client {
  id: string;
  name: string;
  phone: string;
}

export default function Clients() {
  const { businessId } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!businessId) return;
    fetchClients();
  }, [businessId]);

  const fetchClients = async () => {
    // Para simplificar el MVP, usaremos la tabla de clientes básica que creamos
    // Nota: El esquema SQL debe incluir la tabla 'clients'
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      if (error.code === '42P01') { // Tabla no existe, crearla si es necesario
         console.warn("Tabla 'clients' no detectada. Asegúrate de correr el script SQL de clientes.");
      }
      console.error(error);
    } else {
      setClients(data || []);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId) return;
    setLoading(true);

    try {
      const clientData = {
        name,
        phone,
        tenant_id: businessId,
      };

      if (editingClient) {
        const { error } = await supabase
          .from('clients')
          .update(clientData)
          .eq('id', editingClient.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('clients')
          .insert(clientData);
        if (error) throw error;
      }

      setIsModalOpen(false);
      setName('');
      setPhone('');
      fetchClients();
    } catch (error) {
      console.error(error);
      alert("Error al guardar el cliente");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar clientes..." 
            className="w-full h-12 pl-12 pr-4 bg-white rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-100"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button 
          onClick={() => { setEditingClient(null); setName(''); setPhone(''); setIsModalOpen(true); }}
          className="w-full md:w-auto bg-blue-600 text-white px-6 h-12 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-100"
        >
          <Plus className="w-5 h-5" /> Nuevo Cliente
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {clients.filter(c => c.name.toLowerCase().includes(search.toLowerCase())).map(client => (
          <motion.div 
            key={client.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 font-bold">
                {client.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-slate-800 truncate">{client.name}</h3>
                <p className="text-xs text-slate-400 font-medium">{client.phone || 'Sin teléfono'}</p>
              </div>
            </div>
            
            <div className="flex justify-end pt-4 border-t border-slate-50">
              <button 
                onClick={() => {
                  setEditingClient(client);
                  setName(client.name);
                  setPhone(client.phone);
                  setIsModalOpen(true);
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
        {clients.length === 0 && (
           <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-slate-50">
              <UserIcon className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-400 font-medium">No hay clientes registrados</p>
           </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white w-full max-w-lg rounded-3xl p-8 shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black text-slate-900">{editingClient ? 'Editar' : 'Nuevo'} Cliente</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600"><X /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Nombre del Cliente</label>
                  <input required placeholder="Ej: Francisco Restrepo" className="w-full h-12 px-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100" value={name} onChange={e => setName(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Teléfono / Celular</label>
                  <input placeholder="Ej: 310..." className="w-full h-12 px-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100" value={phone} onChange={e => setPhone(e.target.value)} />
                </div>
                <button type="submit" disabled={loading} className="w-full h-14 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100">
                  {loading ? "Guardando..." : (editingClient ? "Actualizar Cliente" : "Guardar Cliente")}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
