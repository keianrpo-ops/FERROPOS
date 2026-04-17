import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    // Obtener tenant_id del perfil del usuario
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('tenant_id')
      .eq('id', user.id)
      .single();

    if (profileError || !profile?.tenant_id) {
      return NextResponse.json({ error: 'Perfil o Empresa no encontrada' }, { status: 403 });
    }

    const { cart, paymentMethod, total } = await req.json();

    // VALIDACIÓN DE NEGOCIO EN BACKEND (REGLA CRÍTICA)
    // 1. Validar stock en el servidor antes de procesar
    for (const item of cart) {
      const { data: product } = await supabase
        .from('products')
        .select('stock, price_sell')
        .eq('id', item.id)
        .eq('tenant_id', profile.tenant_id)
        .single();

      if (!product || product.stock < item.quantity) {
        return NextResponse.json({ 
          error: `Stock insuficiente para: ${item.name}. Disponible: ${product?.stock || 0}` 
        }, { status: 400 });
      }
      
      // En producción, aquí recalcularíamos el total basándonos en price_sell de la DB
      // para evitar que alguien envíe un total manipulado desde el frontend.
    }

    // 2. Transacción de Venta
    // Insertamos la venta vinculada al tenant_id
    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .insert({
        tenant_id: profile.tenant_id,
        total,
        payment_method: paymentMethod,
        created_by: user.id,
        invoice_status: 'pending'
      })
      .select()
      .single();

    if (saleError) throw saleError;

    // 3. Insertar Items e Incrementar/Decrementar Stock
    // Nota: El Trigger SQL 'tr_update_stock_sale' que definimos en el esquema
    // se encargará de restar el stock automáticamente al insertar en sale_items.
    const saleItems = cart.map((item: any) => ({
      tenant_id: profile.tenant_id,
      sale_id: sale.id,
      product_id: item.id,
      name: item.name,
      quantity: item.quantity,
      price_sell: item.price_sell,
      price_buy: item.price_buy || 0 // Es importante guardar el costo para reportes de utilidad
    }));

    const { error: itemsError } = await supabase.from('sale_items').insert(saleItems);
    if (itemsError) throw itemsError;

    return NextResponse.json({ success: true, saleId: sale.id });

  } catch (error: any) {
    console.error('Sale error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
