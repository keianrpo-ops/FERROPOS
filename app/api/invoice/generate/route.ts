import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { saleId } = await req.json();

    // 1. Obtener datos de la venta para el payload
    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .select('*, sale_items(*)')
      .eq('id', saleId)
      .single();

    if (saleError || !sale) {
      return NextResponse.json({ error: 'Venta no encontrada' }, { status: 404 });
    }

    // SIMULACIÓN DE INTEGRACIÓN CON SIIGO / ALEGRA
    // En una integración real, aquí se enviarían los datos vía POST a la API del proveedor
    
    const mockInvoiceId = `FE-${Math.floor(Math.random() * 90000) + 10000}`;
    const mockInvoiceUrl = `https://factura-simulada.com/doc/${mockInvoiceId}`;

    // 2. Actualizar la venta con los datos de la factura
    const { error: updateError } = await supabase
      .from('sales')
      .update({
        invoice_status: 'generated',
        invoice_id: mockInvoiceId,
        invoice_url: mockInvoiceUrl,
        invoice_provider: 'siigo_simulated'
      })
      .eq('id', saleId);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      message: 'Factura electrónica generada (Simulación)',
      invoice: {
        id: mockInvoiceId,
        url: mockInvoiceUrl,
        provider: 'siigo_simulated'
      }
    });

  } catch (error: any) {
    console.error('Error in invoice generation:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
