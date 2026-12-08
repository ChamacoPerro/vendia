-- =============================================================================
-- VendIA: Sistema de Gestión de Ventas Multiplataforma
-- Base de Datos Relacional: PostgreSQL (Supabase)
-- Normalización: 3FN (Tercera Forma Normal)
-- =============================================================================

-- Habilitar extensiones útiles
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------------------------------------
-- 1. Tabla: categorias
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. Tabla: proveedores
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS proveedores (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    contacto VARCHAR(100),
    telefono VARCHAR(20),
    correo VARCHAR(100),
    direccion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. Tabla: productos (Control estricto de inventario)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS productos (
    id SERIAL PRIMARY KEY,
    sku VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    precio NUMERIC(10, 2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    stock_minimo INT NOT NULL DEFAULT 5,
    categoria_id INT NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    proveedor_id INT NOT NULL REFERENCES proveedores(id) ON DELETE RESTRICT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Restricciones de integridad de negocio
    CONSTRAINT check_precio_positivo CHECK (precio > 0),
    CONSTRAINT check_stock_no_negativo CHECK (stock >= 0),
    CONSTRAINT check_stock_minimo_valido CHECK (stock_minimo >= 0)
);

-- Índices para búsqueda rápida en catálogo
CREATE INDEX IF NOT EXISTS idx_productos_sku ON productos(sku);
CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_productos_activo ON productos(activo);
CREATE INDEX IF NOT EXISTS idx_productos_nombre ON productos(nombre);

-- -----------------------------------------------------------------------------
-- 4. Tabla: movimientos_inventario (Bitácora de auditoría estricta)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movimientos_inventario (
    id SERIAL PRIMARY KEY,
    producto_id INT NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    tipo VARCHAR(30) NOT NULL,
    cantidad INT NOT NULL,
    stock_anterior INT NOT NULL,
    stock_posterior INT NOT NULL,
    venta_ref VARCHAR(100),
    motivo TEXT,
    usuario_ref VARCHAR(100),
    fecha TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Tipos válidos de movimiento
    CONSTRAINT check_tipo_movimiento CHECK (
        tipo IN ('entrada', 'venta', 'ajuste', 'compensacion', 'merma')
    )
);

CREATE INDEX IF NOT EXISTS idx_mov_producto_id ON movimientos_inventario(producto_id);
CREATE INDEX IF NOT EXISTS idx_mov_fecha ON movimientos_inventario(fecha);
CREATE INDEX IF NOT EXISTS idx_mov_venta_ref ON movimientos_inventario(venta_ref);

-- -----------------------------------------------------------------------------
-- 5. Trigger para actualizar el campo updated_at automáticamente
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION actualizar_timestamp_producto()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_actualizar_producto ON productos;
CREATE TRIGGER trg_actualizar_producto
    BEFORE UPDATE ON productos
    FOR EACH ROW
    EXECUTE FUNCTION actualizar_timestamp_producto();
