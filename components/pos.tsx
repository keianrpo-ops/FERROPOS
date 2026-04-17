'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth-provider';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  Banknote, 
  CheckCircle2, 
  Package, 
  X, 
  Hammer,
  FileText
} from 'lucide-react';
import Image from 'next/image';

interface Product {
  id: string;
  name: string;
  price_sell: number;
  price_buy: number;
  stock: number;
  stock_min: number;
  barcode: string;
  image_url?: string;
}

interface CartItem extends Product {
  quantity: number;
}

export default function POS() {
  const { businessId, user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'card'>('cash');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successSale, setSuccessSale] = useState<{id: string} | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    if (!businessId) return;

    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, price_sell, price_buy, stock, stock_min, barcode, image_url') // Seleccionamos campos específicos para reducir peso
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) console.error(error);
      else setProducts(data || []);
    };

    fetchProducts();

    // Tiempo real para inventario
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
        fetchProducts();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [businessId]);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    (p.barcode && p.barcode.includes(search))
  );

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, Math.min(item.stock, item.quantity + delta));
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const total = cart.reduce((acc, item) => acc + (item.price_sell * item.quantity), 0);

  const handleSale = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);
    setError(null);

    try {
      // LLAMADA A BACKEND (REGLA PROFESIONAL: Lógica en servidor)
      const response = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cart,
          paymentMethod,
          total
        })
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error);

      setCart([]);
      setSuccessSale({ id: result.saleId });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const generateInvoice = async (saleId: string) => {
    try {
      const response = await fetch('/api/invoice/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ saleId })
      });
      const result = await response.json();
      if (result.success) {
        alert(`¡Factura generada!: ${result.invoice.id}`);
        setSuccessSale(null);
      }
    } catch (err) {
      alert("Error generating invoice");
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-140px)] gap-6 p-2 lg:p-0 font-sans">
      {/* Catálogo de Productos */}
      <div className="flex-1 flex flex-col gap-6 overflow-hidden">
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre o código..."
            className="w-full h-14 pl-12 pr-4 bg-white rounded-2xl border border-slate-100 shadow-sm focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all text-lg font-medium outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pb-4 scrollbar-hide">
          {filteredProducts.map(product => (
            <motion.button
              key={product.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => addToCart(product)}
              disabled={product.stock <= 0}
              className={`flex flex-col text-left bg-white p-3 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group ${product.stock <= 0 ? 'opacity-50 grayscale' : ''}`}
            >
              <div className="relative w-full aspect-square mb-3 bg-slate-50 rounded-xl overflow-hidden">
                {product.image_url ? (
                  <Image src={product.image_url} alt={product.name} fill className="object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="flex items-center justify-center h-full text-slate-300"><Hammer className="w-10 h-10" /></div>
                )}
                {product.stock <= product.stock_min && product.stock > 0 && (
                  <div className="absolute top-2 right-2 bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">BAJO STOCK</div>
                )}
              </div>
              <h3 className="font-bold text-slate-800 line-clamp-2 leading-tight mb-2 h-10">{product.name}</h3>
              <div className="flex items-center justify-between mt-auto">
                <span className="text-blue-600 font-bold text-lg">${Number(product.price_sell).toLocaleString()}</span>
                <span className="text-[10px] bg-slate-100 px-2 py-1 rounded-md text-slate-500 font-bold">Stock: {product.stock}</span>
              </div>
            </motion.button>
          ))}
          {filteredProducts.length === 0 && products.length > 0 && (
             <div className="col-span-full py-20 text-center">
                <Search className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                <p className="text-slate-400 font-medium">No se encontraron productos con ese nombre.</p>
             </div>
          )}
          {products.length === 0 && (
             <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
                <Package className="w-16 h-16 text-blue-200 mx-auto mb-4" />
                <h3 className="text-xl font-black text-slate-900 mb-2">Tu Ferretería está vacía</h3>
                <p className="text-slate-500 mb-6 max-w-xs mx-auto">Primero debes agregar productos en la sección de Inventario para poder vender.</p>
                <button className="bg-blue-600 text-white px-8 h-12 rounded-xl font-bold shadow-lg shadow-blue-100">
                  Ir a Productos Ahora
                </button>
             </div>
          )}
        </div>
      </div>

      {/* Panel de Carrito */}
      <div className="w-full lg:w-[400px] flex flex-col bg-white border border-slate-200 rounded-[32px] overflow-hidden shadow-2xl">
        <div className="p-6 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-200">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <h2 className="font-black text-slate-900">RESUMEN</h2>
          </div>
          <span className="bg-slate-900 text-white text-[10px] px-3 py-1.5 rounded-full font-black uppercase tracking-widest">
            {cart.length} ITEMS
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 min-h-[300px]">
          {error && <div className="p-3 bg-red-50 text-red-600 text-xs rounded-xl font-bold border border-red-100 flex gap-2"><X className="w-4 h-4" /> {error}</div>}
          
          <AnimatePresence mode="popLayout">
            {cart.map((item) => (
              <motion.div key={item.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 truncate">{item.name}</h4>
                  <span className="text-xs text-blue-600 font-black">${Number(item.price_sell).toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-2 py-1 rounded-xl shadow-sm">
                  <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:text-blue-600"><Minus className="w-3 h-3" /></button>
                  <span className="w-6 text-center text-xs font-black">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.id, 1)} disabled={item.quantity >= item.stock} className="p-1 hover:text-blue-600"><Plus className="w-3 h-3" /></button>
                </div>
                <button onClick={() => setCart(c => c.filter(i => i.id !== item.id))} className="text-slate-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="p-6 bg-slate-50/50 border-t border-slate-200 space-y-6">
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'cash', icon: Banknote, label: 'Efectivo' },
              { id: 'transfer', icon: CreditCard, label: 'Transf.' },
              { id: 'card', icon: CreditCard, label: 'Tarjeta' }
            ].map(method => (
              <button 
                key={method.id}
                onClick={() => setPaymentMethod(method.id as any)}
                className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all font-bold text-[10px] ${
                  paymentMethod === method.id ? 'border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-200' : 'border-white bg-white text-slate-400 hover:border-slate-200'
                }`}
              >
                <method.icon className="w-5 h-5" />
                {method.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between px-2">
            <span className="text-slate-400 font-bold text-sm uppercase">Total</span>
            <span className="text-4xl font-black text-slate-900 tracking-tighter">${total.toLocaleString()}</span>
          </div>

          <button
            onClick={handleSale}
            disabled={cart.length === 0 || isProcessing}
            className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-50 shadow-xl shadow-blue-100"
          >
            {isProcessing ? <div className="animate-spin w-6 h-6 border-4 border-white/30 border-t-white rounded-full" /> : "FINALIZAR VENTA"}
          </button>
        </div>
      </div>

      {/* Modal de Éxito y Facturación */}
      <AnimatePresence>
        {successSale && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-white rounded-[40px] p-10 max-w-sm w-full text-center shadow-2xl">
              <div className="w-20 h-20 bg-green-100 text-green-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 mb-2">¡VENTA EXITOSA!</h2>
              <p className="text-slate-500 mb-8 font-medium">La transacción se ha guardado y el inventario fue actualizado.</p>
              
              <div className="space-y-3">
                <button 
                  onClick={() => generateInvoice(successSale.id)}
                  className="w-full h-14 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-3"
                >
                  <FileText className="w-5 h-5" /> Generar Factura Electrónica
                </button>
                <button 
                  onClick={() => setSuccessSale(null)}
                  className="w-full h-14 bg-slate-100 text-slate-600 rounded-2xl font-bold"
                >
                  Nueva Venta
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
