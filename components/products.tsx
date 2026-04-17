'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth-provider';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Search, 
  Edit2, 
  Package, 
  Image as ImageIcon, 
  X, 
  AlertTriangle, 
  Camera, 
  CheckCircle,
  Hash,
  ShoppingBag,
  DollarSign
} from 'lucide-react';
import Image from 'next/image';

interface Product {
  id: string;
  name: string;
  price_buy: number;
  price_sell: number;
  stock: number;
  min_stock: number;
  image_url?: string;
  barcode?: string;
  is_active: boolean;
  category?: string;
}

export default function Products() {
  const { businessId } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  // Form states
  const [name, setName] = useState('');
  const [priceBuy, setPriceBuy] = useState('0');
  const [priceSell, setPriceSell] = useState('0');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    if (!businessId) return;
    fetchProducts();
  }, [businessId]);

  const fetchProducts = async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('tenant_id', businessId)
      .order('name', { ascending: true });

    if (error) console.error(error);
    else setProducts(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId) return;
    setLoading(true);

    try {
      let imageUrl = editingProduct?.image_url || '';

      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${businessId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('products')
          .upload(filePath, imageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('products')
          .getPublicUrl(filePath);
        
        imageUrl = publicUrl;
      }

      const productData = {
        name,
        price_buy: parseFloat(priceBuy),
        price_sell: parseFloat(priceSell),
        stock: parseFloat(stock),
        min_stock: parseFloat(minStock),
        barcode,
        category,
        image_url: imageUrl,
        tenant_id: businessId,
      };

      if (editingProduct) {
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingProduct.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('products')
          .insert(productData);
        if (error) throw error;
      }

      setIsModalOpen(false);
      resetForm();
      fetchProducts();
    } catch (error) {
      console.error(error);
      alert("Error al guardar el producto");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingProduct(null);
    setName('');
    setPriceBuy('0');
    setPriceSell('0');
    setStock('0');
    setMinStock('5');
    setBarcode('');
    setCategory('');
    setImageFile(null);
  };

  return (
    <div className="flex flex-col gap-8 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="relative w-full md:w-[500px]">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Buscar por nombre o código de barras..." 
            className="w-full h-14 pl-14 pr-6 bg-white rounded-2xl border border-slate-100 shadow-sm outline-none focus:ring-4 focus:ring-blue-100 font-medium transition-all"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="w-full md:w-auto bg-slate-900 text-white px-8 h-14 rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-transform"
        >
          <Plus className="w-6 h-6" /> CREAR PRODUCTO
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || (p.barcode?.includes(search))).map(product => (
          <motion.div 
            key={product.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-5 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl transition-all group overflow-hidden relative"
          >
            <div className="aspect-square relative mb-5 bg-slate-50 rounded-2xl overflow-hidden">
              {product.image_url ? (
                <Image src={product.image_url} alt={product.name} fill className="object-cover group-hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" />
              ) : (
                <div className="flex items-center justify-center h-full text-slate-200"><Package className="w-16 h-16" /></div>
              )}
              {product.stock <= product.min_stock && (
                <div className="absolute top-4 left-4 bg-amber-500 text-white text-[10px] px-3 py-1 rounded-full font-black flex items-center gap-2 shadow-lg">
                  <AlertTriangle className="w-3 h-3" /> BAJO STOCK
                </div>
              )}
            </div>
            
            <div className="space-y-3">
               <div>
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{product.category || 'General'}</p>
                 <h3 className="font-black text-slate-900 text-lg leading-tight line-clamp-1">{product.name}</h3>
               </div>
               
               <div className="flex justify-between items-center text-sm font-bold">
                 <div>
                   <p className="text-xs text-slate-400 mb-1">P. Venta</p>
                   <p className="text-blue-600 text-xl font-black">${Number(product.price_sell).toLocaleString()}</p>
                 </div>
                 <div className="text-right">
                   <p className="text-xs text-slate-400 mb-1">Existencias</p>
                   <p className={`text-xl font-black ${product.stock <= product.min_stock ? 'text-amber-500' : 'text-slate-900'}`}>{product.stock}</p>
                 </div>
               </div>
            </div>

            <div className="mt-5 pt-5 border-t border-slate-50 flex justify-between items-center">
              <span className="text-[10px] font-mono text-slate-300 font-bold tracking-tight">#{product.barcode || 'SIN-CODE'}</span>
              <button 
                onClick={() => {
                  setEditingProduct(product);
                  setName(product.name);
                  setPriceBuy(product.price_buy.toString());
                  setPriceSell(product.price_sell.toString());
                  setStock(product.stock.toString());
                  setMinStock(product.min_stock.toString());
                  setBarcode(product.barcode || '');
                  setCategory(product.category || '');
                  setIsModalOpen(true);
                }}
                className="p-3 bg-slate-50 hover:bg-slate-900 hover:text-white rounded-xl transition-all"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white w-full max-w-2xl rounded-[40px] p-10 shadow-3xl overflow-y-auto max-h-[90vh]">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">{editingProduct ? 'Editar' : 'Nuevo'} Producto</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-3 bg-slate-50 rounded-full hover:bg-slate-100"><X /></button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Nombre del Artículo</label>
                    <input required className="w-full h-14 px-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 font-bold" value={name} onChange={e => setName(e.target.value)} placeholder="Ej: Martillo Cabo de Goma 16oz" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Código de Barras</label>
                      <input className="w-full h-14 px-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 font-bold" value={barcode} onChange={e => setBarcode(e.target.value)} placeholder="770..." />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Categoría</label>
                      <input className="w-full h-14 px-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 font-bold" value={category} onChange={e => setCategory(e.target.value)} placeholder="Ej: Herramientas" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-3xl">
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Precio Compra (Costo)</label>
                    <div className="relative">
                       <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                       <input required type="number" className="w-full h-14 pl-12 pr-4 bg-white border border-slate-200 rounded-2xl outline-none font-black text-slate-900" value={priceBuy} onChange={e => setPriceBuy(e.target.value)} />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2">Dato vital para el contador.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Precio Venta (Público)</label>
                    <div className="relative">
                       <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400 w-5 h-5" />
                       <input required type="number" className="w-full h-14 pl-12 pr-4 bg-white border border-slate-200 rounded-2xl outline-none font-black text-blue-600 text-xl" value={priceSell} onChange={e => setPriceSell(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Stock Inicial</label>
                    <input required type="number" className="w-full h-14 px-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" value={stock} onChange={e => setStock(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Stock Alerta (Mínimo)</label>
                    <input required type="number" className="w-full h-14 px-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" value={minStock} onChange={e => setMinStock(e.target.value)} />
                  </div>
                </div>

                <div className="pt-4">
                  <button disabled={loading} type="submit" className="w-full h-16 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-2xl active:scale-[0.98] transition-all">
                    {loading ? "PROCESANDO..." : "GUARDAR EN INVENTARIO"}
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
