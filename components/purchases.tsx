'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth-provider';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, ShoppingBag, X, Calendar, User, Package, CheckCircle2, ChevronRight } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price_buy: number;
}

interface Supplier {
  id: string;
  name: string;
}

interface PurchaseItem {
  product_id: string;
  name: string;
  quantity: number;
  price_buy: number;
}

export default function Purchases() {
  const { businessId } = useAuth();
  const [purchases, setPurchases] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  // Form states
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [cart, setCart] = useState<PurchaseItem[]>([]);
  const [searchProduct, setSearchProduct] = useState('');

  useEffect(() => {
    if (!businessId) return;
    fetchData();
  }, [businessId]);

  const fetchData = async () => {
    const { data: pData } = await supabase.from('products').select('*').eq('tenant_id', businessId);
    const { data: sData } = await supabase.from('providers').select('*').eq('tenant_id', businessId);
    const { data: purData } = await supabase.from('purchases').select('*, providers(name)').order('created_at', { ascending: false });

    setProducts(pData || []);
    setSuppliers(sData || []);
    setPurchases(purData || []);
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product_id === product.id);
      if (existing) return prev;
      return [...prev, { product_id: product.id, name: product.name, quantity: 1, price_buy: product.price_buy }];
    });
    setSearchProduct('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId || cart.length === 0) return;
    setLoading(true);

    try {
      const total = cart.reduce((acc, item) => acc + (item.price_buy * item.quantity), 0);
      
      // 1. Crear encabezado de compra
      const { data: purchase, error: purError } = await supabase
        .from('purchases')
        .insert({
          tenant_id: businessId,
          provider_id: selectedSupplier || null,
          total
        })
        .select()
        .single();

      if (purError) throw purError;

      // 2. Insertar items de compra (El Trigger tr_update_stock_purchase en SQL subirá el stock)
      const purchaseItems = cart.map(item => ({
        tenant_id: businessId,
        purchase_id: purchase.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price_buy: item.price_buy
      }));

      const { error: itemsError } = await supabase
        .from('purchase_items')
        .insert(purchaseItems);

      if (itemsError) throw itemsError;

      setIsModalOpen(false);
      setCart([]);
      setSelectedSupplier('');
      fetchData();
    } catch (error) {
      console.error(error);
      alert("Error al registrar la compra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 font-sans">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black text-slate-900">Historial de Compras</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 text-white px-6 h-12 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-blue-100"
        >
          <Plus className="w-5 h-5" /> Nueva Compra
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <tr>
              <th className="px-6 py-4">Fecha</th>
              <th className="px-6 py-4">Proveedor</th>
              <th className="px-6 py-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-slate-600">
            {purchases.map((pur) => (
              <tr key={pur.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 text-xs font-medium">{new Date(pur.created_at).toLocaleString()}</td>
                <td className="px-6 py-4 text-xs font-bold">{pur.providers?.name || 'Varios'}</td>
                <td className="px-6 py-4 text-right font-black text-slate-900">${Number(pur.total).toLocaleString()}</td>
              </tr>
            ))}
            {purchases.length === 0 && (
              <tr>
                <td colSpan={3} className="px-6 py-12 text-center text-slate-400 italic">No se han registrado compras aún</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white w-full max-w-2xl rounded-3xl p-8 shadow-2xl relative">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black text-slate-900">Registrar Nueva Compra</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600"><X /></button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Proveedor</label>
                    <select 
                      className="w-full h-12 px-4 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      value={selectedSupplier}
                      onChange={(e) => setSelectedSupplier(e.target.value)}
                    >
                      <option value="">Seleccionar Proveedor</option>
                      {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Buscar Producto</label>
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-4 h-4" />
                      <input 
                        type="text" 
                        placeholder="Nombre del producto..."
                        className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                        value={searchProduct}
                        onChange={(e) => setSearchProduct(e.target.value)}
                      />
                      {searchProduct && (
                        <div className="absolute top-full left-0 w-full bg-white border border-slate-100 rounded-xl shadow-xl mt-1 z-10 max-h-48 overflow-y-auto">
                          {products.filter(p => p.name.toLowerCase().includes(searchProduct.toLowerCase())).map(p => (
                            <button 
                              key={p.id} 
                              type="button"
                              onClick={() => addToCart(p)}
                              className="w-full text-left p-3 hover:bg-slate-50 text-xs font-bold flex justify-between items-center"
                            >
                              {p.name}
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border border-slate-100 rounded-2xl p-4 min-h-[150px] bg-slate-50/50">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Productos en la Compra</h3>
                  <div className="space-y-2">
                    {cart.map((item, idx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-3 p-3 bg-white rounded-xl shadow-sm border border-slate-100">
                        <span className="flex-1 text-xs font-bold text-slate-700 truncate">{item.name}</span>
                        <div className="flex items-center gap-2">
                          <label className="text-[9px] font-bold text-slate-400">Cant:</label>
                          <input 
                            type="number" 
                            className="w-16 h-8 border rounded-lg text-center text-xs font-black"
                            value={item.quantity}
                            onChange={(e) => {
                              const val = parseInt(e.target.value) || 1;
                              setCart(c => c.map((it, i) => i === idx ? {...it, quantity: val} : it));
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-[9px] font-bold text-slate-400">Costo:</label>
                          <input 
                            type="number" 
                            className="w-24 h-8 border rounded-lg text-center text-xs font-black"
                            value={item.price_buy}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              setCart(c => c.map((it, i) => i === idx ? {...it, price_buy: val} : it));
                            }}
                          />
                        </div>
                        <button type="button" onClick={() => setCart(c => c.filter((_, i) => i !== idx))} className="text-slate-300 hover:text-red-500">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {cart.length === 0 && <p className="text-center py-8 text-slate-300 text-xs italic">Agregue productos a la compra</p>}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase">Total Compra</p>
                    <p className="text-2xl font-black text-slate-900">${cart.reduce((a,c) => a + (c.price_buy * c.quantity), 0).toLocaleString()}</p>
                  </div>
                  <button type="submit" disabled={loading || cart.length === 0} className="h-14 bg-slate-900 text-white px-10 rounded-2xl font-black tracking-tight active:scale-95 transition-transform disabled:opacity-50">
                    {loading ? "PROCESANDO..." : "REGISTRAR COMPRA"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
