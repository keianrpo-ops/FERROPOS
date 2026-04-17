'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth-provider';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Edit2, Users, X, Phone, User as UserIcon } from 'lucide-react';

interface Supplier {
  id: string;
  name: string;
  phone: string;
  created_at: string;
}

export default function Suppliers() {
  const { businessId } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!businessId) return;
    fetchSuppliers();
  }, [businessId]);

  const fetchSuppliers = async () => {
    const { data, error } = await supabase
      .from('providers')
      .select('*')
      .order('name', { ascending: true });

    if (error) console.error(error);
    else setSuppliers(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId) return;
    setLoading(true);

    try {
      const supplierData = {
        name,
        phone,
        tenant_id: businessId,
      };

      if (editingSupplier) {
        const { error } = await supabase
          .from('providers')
          .update(supplierData)
          .eq('id', editingSupplier.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('providers')
          .insert(supplierData);
        if (error) throw error;
      }

      setIsModalOpen(false);
      setName('');
      setPhone('');
      fetchSuppliers();
    } catch (error) {
      console.error(error);
      alert("Error al guardar el proveedor");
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
            placeholder="Buscar proveedores..." 
            className="w-full h-12 pl-12 pr-4 bg-white rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-100"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button 
          onClick={() => { setEditingSupplier(null); setName(''); setPhone(''); setIsModalOpen(true); }}
          className="w-full md:w-auto bg-slate-900 text-white px-6 h-12 rounded-xl font-bold flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" /> Nuevo Proveedor
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {suppliers.filter(s => s.name.toLowerCase().includes(search.toLowerCase())).map(supplier => (
          <motion.div 
            key={supplier.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative group"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                <Users className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-slate-800 truncate">{supplier.name}</h3>
                <p className="text-xs text-slate-400 font-medium">Proveedor de Ferretería</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 text-slate-500 mb-6">
              <Phone className="w-4 h-4" />
              <span className="text-sm font-medium">{supplier.phone || 'Sin teléfono'}</span>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-50">
              <button 
                onClick={() => {
                  setEditingSupplier(supplier);
                  setName(supplier.name);
                  setPhone(supplier.phone);
                  setIsModalOpen(true);
                }}
                className="p-2 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-slate-400"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white w-full max-w-lg rounded-3xl p-8 shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black text-slate-900">{editingSupplier ? 'Editar' : 'Nuevo'} Proveedor</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600"><X /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Nombre de la Empresa / Contacto</label>
                  <input required placeholder="Ej: Aceros S.A." className="w-full h-12 px-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 placeholder:text-slate-300" value={name} onChange={e => setName(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Teléfono de Contacto</label>
                  <input placeholder="Ej: +57 300..." className="w-full h-12 px-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 placeholder:text-slate-300" value={phone} onChange={e => setPhone(e.target.value)} />
                </div>
                <button type="submit" disabled={loading} className="w-full h-14 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100 flex items-center justify-center gap-2">
                  {loading && <div className="animate-spin w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />}
                  {editingSupplier ? "Actualizar Proveedor" : "Guardar Proveedor"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
