/**
 * VendIA: Inicialización y Seed para MongoDB Atlas
 * Inicializa las colecciones: roles, usuarios y ventas históricas.
 */
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

async function generateMongoSeed() {
  const salt = bcrypt.genSaltSync(10);
  const hashAdmin = bcrypt.hashSync("Admin123!", salt);
  const hashVendedor = bcrypt.hashSync("Vendedor123!", salt);
  const hashConsultor = bcrypt.hashSync("Consultor123!", salt);

  const roles = [
    {
      _id: "673900000000000000000001",
      nombre: "Administrador",
      descripcion: "Control total del sistema, catálogo, usuarios, reportes e IA",
      permisos: [
        "usuarios:gestionar",
        "roles:gestionar",
        "productos:crear",
        "productos:editar",
        "productos:eliminar",
        "productos:leer",
        "ventas:crear",
        "ventas:leer",
        "reportes:avanzados",
        "reportes:exportar",
        "ia:chat",
        "ia:predicciones"
      ]
    },
    {
      _id: "673900000000000000000002",
      nombre: "Vendedor",
      descripcion: "Registro de ventas, consulta de inventario y asistente virtual",
      permisos: [
        "productos:leer",
        "ventas:crear",
        "ventas:leer_propias",
        "ia:chat"
      ]
    },
    {
      _id: "673900000000000000000003",
      nombre: "Consultor",
      descripcion: "Acceso de lectura a catálogos, reportes analíticos y predicciones",
      permisos: [
        "productos:leer",
        "ventas:leer",
        "reportes:avanzados",
        "ia:predicciones_lectura"
      ]
    }
  ];

  const usuarios = [
    {
      _id: "673900000000000000000010",
      nombre: "Kenneth Morán Gómez (Admin)",
      correo: "admin@vendia.mx",
      passwordHash: hashAdmin,
      rolId: "673900000000000000000001",
      rolNombre: "Administrador",
      activo: true,
      createdAt: new Date("2026-10-01T08:00:00Z")
    },
    {
      _id: "673900000000000000000020",
      nombre: "Ana López (Vendedora)",
      correo: "vendedor@vendia.mx",
      passwordHash: hashVendedor,
      rolId: "673900000000000000000002",
      rolNombre: "Vendedor",
      activo: true,
      createdAt: new Date("2026-10-05T09:30:00Z")
    },
    {
      _id: "673900000000000000000030",
      nombre: "Carlos Ramírez (Consultor)",
      correo: "consultor@vendia.mx",
      passwordHash: hashConsultor,
      rolId: "673900000000000000000003",
      rolNombre: "Consultor",
      activo: true,
      createdAt: new Date("2026-10-10T11:00:00Z")
    }
  ];

  // Ventas simuladas realistas con co-ocurrencia para patrones de compra conjunta:
  // Patrón 1: Café Legal (20) + Azúcar Morena (17) -> confianza alta
  // Patrón 2: Cuaderno Profesional (91) + Bolígrafo Bic (97) -> confianza alta
  // Patrón 3: Coca-Cola 600ml (31) + Papas Sabritas (151) -> confianza alta
  const ventas = [
    {
      folio: "V-000101",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-01T10:15:00Z"),
      items: [
        { productoId: 20, sku: "ABA-020", nombre: "Café Tostado y Molido Legal 400g", cantidad: 2, precioUnitario: 72.00, subtotal: 144.00 },
        { productoId: 17, sku: "ABA-017", nombre: "Azúcar Estándar Morena 1kg", cantidad: 1, precioUnitario: 33.00, subtotal: 33.00 }
      ],
      total: 177.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 9.20,
      estado: "completada"
    },
    {
      folio: "V-000102",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-02T11:40:00Z"),
      items: [
        { productoId: 91, sku: "PAP-001", nombre: "Cuaderno Profesional Raya Scribe 100 Hojas", cantidad: 3, precioUnitario: 32.50, subtotal: 97.50 },
        { productoId: 97, sku: "PAP-007", nombre: "Bolígrafo Bic Cristal Punto Mediano Negro 4 pzas", cantidad: 1, precioUnitario: 24.00, subtotal: 24.00 },
        { productoId: 101, sku: "PAP-011", nombre: "Marcatextos Sharpie Tank Amarillo Fluorescente", cantidad: 1, precioUnitario: 19.50, subtotal: 19.50 }
      ],
      total: 141.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 7.33,
      estado: "completada"
    },
    {
      folio: "V-000103",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-03T14:20:00Z"),
      items: [
        { productoId: 31, sku: "BEB-001", nombre: "Coca-Cola Original 600ml", cantidad: 2, precioUnitario: 19.00, subtotal: 38.00 },
        { productoId: 151, sku: "SNK-001", nombre: "Papas Sabritas Sal 45g", cantidad: 2, precioUnitario: 22.00, subtotal: 44.00 }
      ],
      total: 82.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 4.26,
      estado: "completada"
    },
    {
      folio: "V-000104",
      vendedorId: "673900000000000000000010",
      vendedorNombre: "Kenneth Morán Gómez",
      fecha: new Date("2026-11-04T16:05:00Z"),
      items: [
        { productoId: 61, sku: "LIM-001", nombre: "Detergente en Polvo Ariel Doble Poder 1kg", cantidad: 1, precioUnitario: 48.00, subtotal: 48.00 },
        { productoId: 64, sku: "LIM-004", nombre: "Suavizante de Telas Suavitel Fresca Primavera 1.3L", cantidad: 1, precioUnitario: 44.00, subtotal: 44.00 },
        { productoId: 66, sku: "LIM-006", nombre: "Cloro Blanqueador Cloralex El Rendidor 950ml", cantidad: 2, precioUnitario: 19.50, subtotal: 39.00 }
      ],
      total: 131.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 6.81,
      estado: "completada"
    },
    {
      folio: "V-000105",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-05T09:10:00Z"),
      items: [
        { productoId: 20, sku: "ABA-020", nombre: "Café Tostado y Molido Legal 400g", cantidad: 1, precioUnitario: 72.00, subtotal: 72.00 },
        { productoId: 17, sku: "ABA-017", nombre: "Azúcar Estándar Morena 1kg", cantidad: 1, precioUnitario: 33.00, subtotal: 33.00 },
        { productoId: 181, sku: "LAC-001", nombre: "Leche Entera Lala 1L Tetra Brik", cantidad: 2, precioUnitario: 29.50, subtotal: 59.00 }
      ],
      total: 164.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 8.53,
      estado: "completada"
    },
    {
      folio: "V-000106",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-06T12:30:00Z"),
      items: [
        { productoId: 91, sku: "PAP-001", nombre: "Cuaderno Profesional Raya Scribe 100 Hojas", cantidad: 2, precioUnitario: 32.50, subtotal: 65.00 },
        { productoId: 97, sku: "PAP-007", nombre: "Bolígrafo Bic Cristal Punto Mediano Negro 4 pzas", cantidad: 1, precioUnitario: 24.00, subtotal: 24.00 }
      ],
      total: 89.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 4.63,
      estado: "completada"
    },
    {
      folio: "V-000107",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-07T15:50:00Z"),
      items: [
        { productoId: 31, sku: "BEB-001", nombre: "Coca-Cola Original 600ml", cantidad: 1, precioUnitario: 19.00, subtotal: 19.00 },
        { productoId: 151, sku: "SNK-001", nombre: "Papas Sabritas Sal 45g", cantidad: 1, precioUnitario: 22.00, subtotal: 22.00 },
        { productoId: 169, sku: "SNK-019", nombre: "Chocolate Carlos V Nestlé Barra 18g", cantidad: 2, precioUnitario: 13.00, subtotal: 26.00 }
      ],
      total: 67.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 3.48,
      estado: "completada"
    },
    {
      folio: "V-000108",
      vendedorId: "673900000000000000000010",
      vendedorNombre: "Kenneth Morán Gómez",
      fecha: new Date("2026-11-08T18:10:00Z"),
      items: [
        { productoId: 201, sku: "ELE-001", nombre: "Cable USB Tipo C Carga Rápida 1m 3A", cantidad: 1, precioUnitario: 65.00, subtotal: 65.00 },
        { productoId: 203, sku: "ELE-003", nombre: "Cargador de Pared USB Doble Puerto 2.4A", cantidad: 1, precioUnitario: 95.00, subtotal: 95.00 }
      ],
      total: 160.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 8.32,
      estado: "completada"
    },
    {
      folio: "V-000109",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-09T10:00:00Z"),
      items: [
        { productoId: 20, sku: "ABA-020", nombre: "Café Tostado y Molido Legal 400g", cantidad: 1, precioUnitario: 72.00, subtotal: 72.00 },
        { productoId: 17, sku: "ABA-017", nombre: "Azúcar Estándar Morena 1kg", cantidad: 2, precioUnitario: 33.00, subtotal: 66.00 }
      ],
      total: 138.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 7.18,
      estado: "completada"
    },
    {
      folio: "V-000110",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-10T11:20:00Z"),
      items: [
        { productoId: 1, sku: "ABA-001", nombre: "Arroz Grano Grueso Verde Valle 900g", cantidad: 2, precioUnitario: 36.50, subtotal: 73.00 },
        { productoId: 2, sku: "ABA-002", nombre: "Frijol Negro Jamapa Verde Valle 900g", cantidad: 2, precioUnitario: 42.00, subtotal: 84.00 },
        { productoId: 3, sku: "ABA-003", nombre: "Aceite Vegetal Nutrioli 850ml", cantidad: 1, precioUnitario: 46.50, subtotal: 46.50 }
      ],
      total: 203.50,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 10.58,
      estado: "completada"
    },
    {
      folio: "V-000111",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-11T13:45:00Z"),
      items: [
        { productoId: 31, sku: "BEB-001", nombre: "Coca-Cola Original 600ml", cantidad: 3, precioUnitario: 19.00, subtotal: 57.00 },
        { productoId: 151, sku: "SNK-001", nombre: "Papas Sabritas Sal 45g", cantidad: 2, precioUnitario: 22.00, subtotal: 44.00 },
        { productoId: 152, sku: "SNK-002", nombre: "Doritos Nacho 58g", cantidad: 1, precioUnitario: 22.00, subtotal: 22.00 }
      ],
      total: 123.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 6.40,
      estado: "completada"
    },
    {
      folio: "V-000112",
      vendedorId: "673900000000000000000010",
      vendedorNombre: "Kenneth Morán Gómez",
      fecha: new Date("2026-11-12T16:15:00Z"),
      items: [
        { productoId: 91, sku: "PAP-001", nombre: "Cuaderno Profesional Raya Scribe 100 Hojas", cantidad: 4, precioUnitario: 32.50, subtotal: 130.00 },
        { productoId: 97, sku: "PAP-007", nombre: "Bolígrafo Bic Cristal Punto Mediano Negro 4 pzas", cantidad: 2, precioUnitario: 24.00, subtotal: 48.00 },
        { productoId: 95, sku: "PAP-005", nombre: "Paquete Hojas Blancas Carta Facia Bond 500 Hojas", cantidad: 1, precioUnitario: 125.00, subtotal: 125.00 }
      ],
      total: 303.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 15.76,
      estado: "completada"
    },
    {
      folio: "V-000113",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-13T10:30:00Z"),
      items: [
        { productoId: 121, sku: "PER-001", nombre: "Champú Head & Shoulders Limpieza Renovadora 375ml", cantidad: 1, precioUnitario: 78.00, subtotal: 78.00 },
        { productoId: 131, sku: "PER-011", nombre: "Pasta Dental Colgate Triple Acción 100ml", cantidad: 2, precioUnitario: 28.50, subtotal: 57.00 },
        { productoId: 126, sku: "PER-006", nombre: "Desodorante Antitranspirante Rexona Men Aerosol 150ml", cantidad: 1, precioUnitario: 58.00, subtotal: 58.00 }
      ],
      total: 193.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 10.04,
      estado: "completada"
    },
    {
      folio: "V-000114",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-14T12:00:00Z"),
      items: [
        { productoId: 20, sku: "ABA-020", nombre: "Café Tostado y Molido Legal 400g", cantidad: 2, precioUnitario: 72.00, subtotal: 144.00 },
        { productoId: 17, sku: "ABA-017", nombre: "Azúcar Estándar Morena 1kg", cantidad: 1, precioUnitario: 33.00, subtotal: 33.00 }
      ],
      total: 177.00,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 9.20,
      estado: "completada"
    },
    {
      folio: "V-000115",
      vendedorId: "673900000000000000000020",
      vendedorNombre: "Ana López",
      fecha: new Date("2026-11-15T15:20:00Z"),
      items: [
        { productoId: 31, sku: "BEB-001", nombre: "Coca-Cola Original 600ml", cantidad: 2, precioUnitario: 19.00, subtotal: 38.00 },
        { productoId: 151, sku: "SNK-001", nombre: "Papas Sabritas Sal 45g", cantidad: 1, precioUnitario: 22.00, subtotal: 22.00 },
        { productoId: 154, sku: "SNK-004", nombre: "Cheetos Torciditos 55g", cantidad: 1, precioUnitario: 18.50, subtotal: 18.50 }
      ],
      total: 78.50,
      moneda: "MXN",
      tipoCambioUSD: 0.052,
      totalUSD: 4.08,
      estado: "completada"
    }
  ];

  const mongoData = {
    roles,
    usuarios,
    ventas
  };

  fs.writeFileSync(path.join(__dirname, 'mongo_seed.json'), JSON.stringify(mongoData, null, 2), 'utf-8');
  console.log('MongoDB seed data generated: mongo_seed.json');
}

generateMongoSeed();
