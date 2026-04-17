-- ==========================================
-- FERROPOS SAAS - ESQUEMA PROFESIONAL (CONTABLE Y SOPORTE)
-- ==========================================

-- 1. TENANTS (Empresas/Ferreterías)
-- Incluye datos legales para contabilidad y soporte físico
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  nit TEXT,                  -- NIT / RUT de la empresa
  address TEXT,              -- Dirección física para soporte técnico
  city TEXT,                 -- Ciudad
  phone TEXT,                -- Teléfono de contacto
  legal_representative TEXT, -- Representante Legal
  chamber_of_commerce_id TEXT, -- Registro de Cámara de Comercio
  logo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  owner_id UUID REFERENCES auth.users
);

-- 2. PERFILES DE USUARIO
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT CHECK (role IN ('admin', 'employee')) DEFAULT 'employee',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. PROVEEDORES
CREATE TABLE providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  nit TEXT,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. CLIENTES
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  nit_cc TEXT, -- NIT o Cédula
  phone TEXT,
  address TEXT,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PRODUCTOS
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  barcode TEXT,
  image_url TEXT,
  price_buy NUMERIC(15,2) NOT NULL DEFAULT 0,  -- Precio de compra para reporte de utilidades
  price_sell NUMERIC(15,2) NOT NULL DEFAULT 0, -- Precio de venta al público
  stock NUMERIC(15,2) NOT NULL DEFAULT 0,
  min_stock NUMERIC(15,2) DEFAULT 5,
  is_active BOOLEAN DEFAULT TRUE,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. COMPRAS (Entrada de mercancía)
CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  provider_id UUID REFERENCES providers(id) ON DELETE SET NULL,
  total NUMERIC(15,2) NOT NULL,
  invoice_number TEXT, -- Número de factura del proveedor
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users
);

-- 7. VENTAS (POS)
CREATE TABLE sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  total NUMERIC(15,2) NOT NULL,
  payment_method TEXT CHECK (payment_method IN ('cash', 'transfer', 'card')),
  invoice_status TEXT DEFAULT 'pending' CHECK (invoice_status IN ('pending', 'generated', 'error')),
  invoice_id TEXT,     -- ID de Facturación Electrónica (Siigo/Alegra)
  invoice_url TEXT,    -- Link al documento legal
  invoice_provider TEXT, -- Proveedor usado (Siigo, Alegra, etc)
  created_by UUID REFERENCES auth.users,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. DETALLE DE VENTAS
-- CRÍTICO: Guardamos el costo (price_buy) al momento de la venta para el contador
CREATE TABLE sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  sale_id UUID REFERENCES sales(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  name TEXT NOT NULL,
  quantity NUMERIC(15,2) NOT NULL,
  price_sell NUMERIC(15,2) NOT NULL,
  price_buy NUMERIC(15,2) NOT NULL -- Costo histórico para declaración de renta
);

-- ==========================================
-- POLÍTICAS DE SEGURIDAD (RLS)
-- ==========================================

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- POLÍTICAS PARA TENANTS Y PERFILES (Crítico para Onboarding)
-- ==========================================
CREATE POLICY "Users can create their own tenant" ON tenants FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can see their own tenant" ON tenants FOR SELECT USING (auth.uid() = owner_id OR id IN (SELECT tenant_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "Users can update their own tenant" ON tenants FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Users can create their own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can see their own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Administración Maestro (Superadmin)
CREATE POLICY "Superadmin can see all tenants" ON tenants FOR SELECT USING (auth.jwt() ->> 'email' = 'restrepojuanalhayashomestore@gmail.com');
CREATE POLICY "Superadmin can see all profiles" ON profiles FOR SELECT USING (auth.jwt() ->> 'email' = 'restrepojuanalhayashomestore@gmail.com');

-- Política General: Aislamiento por tenant_id (LECTURA)
CREATE POLICY "Tenant Isolation Select" ON products FOR SELECT USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "Tenant Isolation Insert" ON products FOR INSERT WITH CHECK (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "Tenant Isolation Update" ON products FOR UPDATE USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant Isolation Select Sales" ON sales FOR SELECT USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "Tenant Isolation Insert Sales" ON sales FOR INSERT WITH CHECK (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant Isolation Select Providers" ON providers FOR SELECT USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "Tenant Isolation Insert Providers" ON providers FOR INSERT WITH CHECK (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant Isolation Select Clients" ON clients FOR SELECT USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "Tenant Isolation Insert Clients" ON clients FOR INSERT WITH CHECK (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

-- ==========================================
-- AUTOMATIZACIÓN (TRIGGERS)
-- ==========================================

-- 1. Descontar Stock después de Venta
CREATE OR REPLACE FUNCTION update_stock_after_sale()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE products
  SET stock = stock - NEW.quantity
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_update_stock_sale
AFTER INSERT ON sale_items
FOR EACH ROW EXECUTE FUNCTION update_stock_after_sale();

-- 2. Aumentar Stock después de Compra (Lógica en SQL para seguridad)
CREATE OR REPLACE FUNCTION update_stock_after_purchase()
RETURNS TRIGGER AS $$
BEGIN
  -- Nota: En un sistema pro, tendríamos purchase_items. 
  -- Por ahora, como el MVP registra el bloque, actualizamos mediante el código 
  -- o podemos crear la tabla purchase_items para que sea igual de robusto que ventas.
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Para asegurar 100% funcionalidad del MVP, crearé purchase_items
CREATE TABLE purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  purchase_id UUID REFERENCES purchases(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  quantity NUMERIC(15,2) NOT NULL,
  price_buy NUMERIC(15,2) NOT NULL
);

CREATE OR REPLACE FUNCTION update_stock_after_purchase_item()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE products
  SET stock = stock + NEW.quantity,
      price_buy = NEW.price_buy -- Actualizamos el costo último
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- ÍNDICES DE RENDIMIENTO (SaaS Speed)
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_sales_tenant ON sales (tenant_id);
CREATE INDEX IF NOT EXISTS idx_products_tenant ON products (tenant_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_tenant ON sale_items (tenant_id);
CREATE INDEX IF NOT EXISTS idx_purchases_tenant ON purchases (tenant_id);
CREATE INDEX IF NOT EXISTS idx_purchase_items_tenant ON purchase_items (tenant_id);
CREATE INDEX IF NOT EXISTS idx_providers_tenant ON providers (tenant_id);
CREATE INDEX IF NOT EXISTS idx_clients_tenant ON clients (tenant_id);
CREATE INDEX IF NOT EXISTS idx_profiles_tenant ON profiles (tenant_id);
