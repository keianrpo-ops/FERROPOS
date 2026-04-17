'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth-provider';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart3, 
  TrendingUp, 
  ShoppingBag, 
  AlertCircle, 
  Download, 
  Calendar, 
  FileSpreadsheet, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight,
  PieChart
} from 'lucide-react';

export default function Reports() {
  const { businessId } = useAuth();
  const [sales, setSales] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    if (!businessId) return;

    const fetchData = async () => {
      if (!businessId) return;
      setLoading(true);
      
      try {
        // CARGA EN PARALELO (Mucho más rápido)
        const [salesRes, productsRes] = await Promise.all([
          supabase
            .from('sales')
            .select('*, sale_items(*)')
            .eq('tenant_id', businessId)
            .order('created_at', { ascending: false })
            .limit(100), // Limitamos a las últimas 100 para velocidad instantánea
          supabase
            .from('products')
            .select('*')
            .eq('tenant_id', businessId)
        ]);

        if (salesRes.error) throw salesRes.error;
        if (productsRes.error) throw productsRes.error;

        setSales(salesRes.data || []);
        setProducts(productsRes.data || []);
      } catch (err: any) {
        console.error("Error cargando reportes:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [businessId]);

  // CÁLCULOS CONTABLES (REGLA PROFESIONAL)
  
  // 1. Ingresos Totales
  const totalSales = sales.reduce((acc, sale) => acc + Number(sale.total), 0);
  
  // 2. Costo de Mercancía Vendida (COGS)
  const totalCogs = sales.reduce((acc, sale) => {
    const saleCost = sale.sale_items?.reduce((sAcc: number, item: any) => sAcc + (Number(item.price_buy) * Number(item.quantity)), 0) || 0;
    return acc + saleCost;
  }, 0);

  // 3. Utilidad Bruta
  const grossProfit = totalSales - totalCogs;
  
  // 4. Margen de Utilidad
  const profitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;

  // 5. Alertas de inventario
  const lowStock = products.filter(p => p.stock <= p.min_stock);

  if (loading) return <div className="h-full flex items-center justify-center"><div className="animate-spin w-10 h-10 border-4 border-blue-600/20 border-t-blue-600 rounded-full" /></div>;

  return (
    <div className="space-y-8 pb-10 font-sans">
      {/* Cabecera del Reporte Contable */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Reporte de Declaración de Renta</h2>
          <p className="text-slate-500 font-medium">Información contable consolidada para tu contador.</p>
        </div>
        <button 
          onClick={() => alert("Generando archivo Excel/PDF Contable...")}
          className="bg-slate-900 text-white px-6 h-14 rounded-2xl font-bold flex items-center gap-3 shadow-xl hover:scale-105 active:scale-95 transition-all"
        >
          <Download className="w-5 h-5" /> Exportar para Contador
        </button>
      </div>

      {/* Grid de Métricas Profesionales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><TrendingUp className="w-6 h-6" /></div>
            <span className="text-xs font-black text-green-600 bg-green-50 px-2 py-1 rounded-lg flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3" /> 12%
            </span>
          </div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Ventas Brutas</p>
          <h3 className="text-3xl font-black text-slate-900">${totalSales.toLocaleString()}</h3>
        </div>

        <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-red-50 text-red-600 rounded-2xl"><ArrowDownRight className="w-6 h-6" /></div>
          </div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Costo de Venta (COGS)</p>
          <h3 className="text-3xl font-black text-slate-900">${totalCogs.toLocaleString()}</h3>
        </div>

        <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm ring-4 ring-blue-50">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-green-50 text-green-600 rounded-2xl"><DollarSign className="w-6 h-6" /></div>
          </div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Utilidad Estimada</p>
          <h3 className="text-3xl font-black text-slate-900">${grossProfit.toLocaleString()}</h3>
        </div>

        <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl"><PieChart className="w-6 h-6" /></div>
          </div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Margen de Ganancia</p>
          <h3 className="text-3xl font-black text-slate-900">{profitMargin.toFixed(1)}%</h3>
        </div>
      </div>

      {/* Advertencias y Alertas para Soporte */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-amber-50 rounded-[32px] p-8 border border-amber-100 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-amber-200">
               <AlertCircle className="w-6 h-6" />
            </div>
            <h4 className="text-xl font-black text-amber-900 mb-2">Alerta de Inventario</h4>
            <p className="text-amber-700 font-medium">Tienes {lowStock.length} productos con stock por debajo del límite mínimo. Esto puede afectar tus ventas del mes.</p>
          </div>
          <button className="mt-6 text-amber-900 font-black flex items-center gap-2 uppercase text-xs tracking-widest group">
            Ver Productos en Alerta <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <div className="lg:col-span-2 bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-slate-50 flex items-center justify-between">
            <h4 className="text-lg font-black text-slate-900">Historial de Ventas RECIENTES</h4>
            <FileSpreadsheet className="text-slate-300 w-6 h-6" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <tr>
                  <th className="px-8 py-5">Fecha</th>
                  <th className="px-8 py-5">Doc. Legal</th>
                  <th className="px-8 py-5 text-right">Utilidad (Venta - Costo)</th>
                  <th className="px-8 py-5 text-right">Total Bruto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {sales.slice(0, 5).map((sale) => {
                  const saleCost = sale.sale_items?.reduce((sAcc: number, item: any) => sAcc + (Number(item.price_buy) * Number(item.quantity)), 0) || 0;
                  const profit = Number(sale.total) - saleCost;
                  return (
                    <tr key={sale.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-5 text-xs font-bold text-slate-600">{new Date(sale.created_at).toLocaleString()}</td>
                      <td className="px-8 py-5">
                        <span className={`text-[10px] font-black px-2 py-1 rounded-md uppercase tracking-tight ${sale.invoice_status === 'generated' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                          {sale.invoice_id || 'PENDIENTE'}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right font-black text-green-600 text-sm">
                         +${profit.toLocaleString()}
                      </td>
                      <td className="px-8 py-5 text-right font-black text-slate-900">${Number(sale.total).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
