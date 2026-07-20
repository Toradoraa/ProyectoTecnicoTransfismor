-- ==========================================
-- TRANSFISMOR S.A. - ESQUEMA SUPABASE
-- Sistema de bodega para inventario de repuestos pesados
-- Tablas principales: profiles, parts, cabezales, part_usages, part_restocks
-- ==========================================

-- 1. Perfiles de usuario
CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'Consulta'
);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS username TEXT UNIQUE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS password TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role TEXT;

INSERT INTO profiles (id, username, password, full_name, role)
VALUES 
    ('u_1', 'aaron', 'transfismor2026', 'Aaróm Abel Cevallos', 'Administrador'),
    ('u_2', 'admin', 'admin123', 'Administrador General', 'Administrador'),
    ('u_3', 'bodega', 'bodega123', 'Lucas Torres (Bodeguero)', 'Bodeguero'),
    ('u_4', 'taller', 'taller123', 'Mario Briones (Jefe de Taller)', 'Jefe de Taller'),
    ('u_5', 'consulta', 'consulta123', 'Roberto Alarcón (Auditor)', 'Consulta')
ON CONFLICT (username) DO NOTHING;

-- 2. Repuestos
CREATE TABLE IF NOT EXISTS parts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    category TEXT,
    stock NUMERIC NOT NULL DEFAULT 0,
    min_stock NUMERIC NOT NULL DEFAULT 0,
    unit TEXT,
    unit_cost NUMERIC NOT NULL DEFAULT 0
);

-- 3. Cabezales de transporte pesado
CREATE TABLE IF NOT EXISTS cabezales (
    id TEXT PRIMARY KEY,
    placa TEXT UNIQUE NOT NULL,
    brand TEXT,
    model TEXT,
    year INTEGER,
    driver TEXT,
    odometer NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Activo'
);

-- 4. Historial de salidas / consumos de repuestos
CREATE TABLE IF NOT EXISTS part_usages (
    id TEXT PRIMARY KEY,
    part_id TEXT REFERENCES parts(id) ON DELETE SET NULL,
    part_name TEXT,
    sku TEXT,
    quantity NUMERIC NOT NULL DEFAULT 1,
    placa_cabezal TEXT,
    driver_name TEXT,
    date DATE NOT NULL,
    odometer NUMERIC DEFAULT 0,
    unit_cost NUMERIC DEFAULT 0
);

-- 5. Historial de entradas de stock
CREATE TABLE IF NOT EXISTS part_restocks (
    id TEXT PRIMARY KEY,
    part_id TEXT REFERENCES parts(id) ON DELETE SET NULL,
    part_name TEXT,
    sku TEXT,
    quantity NUMERIC NOT NULL DEFAULT 1,
    date DATE NOT NULL,
    user_full_name TEXT,
    origen_entrada TEXT
);

-- Compatibilidad si la tabla ya existía con el campo anterior
ALTER TABLE part_restocks ADD COLUMN IF NOT EXISTS origen_entrada TEXT;

-- ==========================================
-- DATOS INICIALES DE PRUEBA
-- ==========================================

INSERT INTO parts (id, name, sku, category, stock, min_stock, unit, unit_cost)
VALUES 
    ('part_1', 'Neumático Michelin 295/80 R22.5', 'MIC-295-80', 'Llantas', 6, 4, 'Unidades', 450),
    ('part_2', 'Filtro de Aceite Original Volvo D13', 'FIL-VOL-FH13', 'Filtros', 14, 6, 'Unidades', 45),
    ('part_3', 'Filtro de Aire Camión Scania', 'FIL-SCA-R', 'Filtros', 2, 6, 'Unidades', 60),
    ('part_4', 'Pastillas de Freno Premium Delanteras', 'FRE-SCA-VOL', 'Frenos', 8, 4, 'Juegos', 150),
    ('part_5', 'Aceite de Motor Sintético 15W40', 'LUB-SYN-15W40', 'Lubricantes', 35, 50, 'Galones', 38),
    ('part_6', 'Alternador Bosch 24V 80A', 'EL-BOS-24V', 'Sistema Eléctrico', 1, 2, 'Unidades', 320),
    ('part_7', 'Batería Heavy Duty 12V 180Ah', 'BAT-HD-180', 'Sistema Eléctrico', 4, 2, 'Unidades', 180),
    ('part_8', 'Kit Embrague Completo LUK', 'EMB-LUK-SCA', 'Motor', 2, 1, 'Kits', 950)
ON CONFLICT (id) DO NOTHING;

INSERT INTO cabezales (id, placa, brand, model, year, driver, odometer, status)
VALUES 
    ('cab_1', 'GBA-3081', 'Volvo', 'FH16 Heavy Cabin', 2021, 'Carlos Martínez', 324500, 'Activo'),
    ('cab_2', 'GBA-4921', 'Scania', 'R500 V8 Streamline', 2022, 'Alejandro Pérez', 189230, 'Activo'),
    ('cab_3', 'GBA-9022', 'Iveco', 'Hi-Way Stralis 460', 2019, 'Juan Benítez', 441090, 'Taller'),
    ('cab_4', 'GBA-7104', 'Kenworth', 'T680 Tractocamión', 2020, 'Héctor Villón', 280450, 'En Ruta')
ON CONFLICT (id) DO NOTHING;

INSERT INTO part_usages (id, part_id, part_name, sku, quantity, placa_cabezal, driver_name, date, odometer, unit_cost)
VALUES 
    ('usage_1', 'part_2', 'Filtro de Aceite Original Volvo D13', 'FIL-VOL-FH13', 2, 'GBA-3081', 'Mec. Luis Falconí', '2026-05-17', 322100, 45),
    ('usage_2', 'part_4', 'Pastillas de Freno Premium Delanteras', 'FRE-SCA-VOL', 1, 'GBA-4921', 'Mec. Lucas Torres', '2026-05-19', 188400, 150)
ON CONFLICT (id) DO NOTHING;

INSERT INTO part_restocks (id, part_id, part_name, sku, quantity, date, user_full_name, origen_entrada)
VALUES 
    ('restock_1', 'part_2', 'Filtro de Aceite Original Volvo D13', 'FIL-VOL-FH13', 10, '2026-05-15', 'Lucas Torres (Bodeguero)', 'Ingreso inicial de bodega'),
    ('restock_2', 'part_5', 'Aceite de Motor Sintético 15W40', 'LUB-SYN-15W40', 15, '2026-05-16', 'Lucas Torres (Bodeguero)', 'Ingreso inicial de bodega')
ON CONFLICT (id) DO NOTHING;
