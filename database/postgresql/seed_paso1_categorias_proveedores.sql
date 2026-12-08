-- =============================================================================
-- PASO 1: Categorías y Proveedores
-- =============================================================================
TRUNCATE TABLE movimientos_inventario, productos, categorias, proveedores RESTART IDENTITY CASCADE;

INSERT INTO categorias (id, nombre, descripcion) VALUES
(1, 'Abarrotes y Despensa', 'Granos, pastas, aceites, enlatados y condimentos'),
(2, 'Bebidas y Refrescos', 'Jugos, refrescos, aguas, café y tés'),
(3, 'Limpieza del Hogar', 'Detergentes, desinfectantes, jabones y suavizantes'),
(4, 'Papelería y Oficina', 'Cuadernos, bolígrafos, hojas, carpetas y accesorios'),
(5, 'Cuidado Personal', 'Champús, desodorantes, cremas y cuidado oral'),
(6, 'Snacks y Confitería', 'Galletas, botanas, chocolates y dulces'),
(7, 'Lácteos y Derivados', 'Leches, quesos, yogures y mantequillas'),
(8, 'Electrónica y Accesorios', 'Cables, cargadores, audífonos, memorias USB');

INSERT INTO proveedores (id, nombre, contacto, telefono, correo, direccion) VALUES
(1, 'Distribuidora Central de Abarrotes SA de CV', 'Roberto Morales', '771-123-4567', 'ventas@distribuidoracentral.mx', 'Central de Abastos Nave B, Pachuca, Hgo.'),
(2, 'Comercializadora de Bebidas del Altiplano', 'Mariana Sánchez', '771-234-5678', 'contacto@bebidasaltiplano.com', 'Parque Industrial Canacintra, Mineral de la Reforma, Hgo.'),
(3, 'Productos Químicos y Limpieza Express', 'Jorge Vargas', '771-345-6789', 'pedidos@limpiezaexpress.com', 'Av. Universidad 402, Pachuca, Hgo.'),
(4, 'Papelera y Suministros Escolares Hidalgo', 'Lucía Fernández', '771-456-7890', 'lucia@papelerahidalgo.com', 'Blvd. Colosio 1200, Pachuca, Hgo.'),
(5, 'Distribuciones de Higiene y Belleza MX', 'Carlos Mendoza', '771-567-8901', 'ventas@higienebelleza.mx', 'Zona Industrial La Paz, Pachuca, Hgo.'),
(6, 'Botanas y Dulces del Centro', 'Patricia Ruiz', '771-678-9012', 'patricia@botanasdelcentro.mx', 'Calle Matamoros 310, Pachuca, Hgo.'),
(7, 'Lácteos y Alimentos de la Montaña', 'Fernando Ortiz', '771-789-0123', 'ventas@lacteosmontana.mx', 'Carretera Tulancingo Km 5, Pachuca, Hgo.'),
(8, 'TecnoAccesorios y Suministros Digitales', 'Guillermo Luna', '771-890-1234', 'gluna@tecnoaccesorios.mx', 'Plaza Bella Local 45, Pachuca, Hgo.');
