const fs = require('fs');
const path = require('path');

const categorias = [
  { id: 1, nombre: "Abarrotes y Despensa", descripcion: "Granos, pastas, aceites, enlatados y condimentos" },
  { id: 2, nombre: "Bebidas y Refrescos", descripcion: "Jugos, refrescos, aguas, café y tés" },
  { id: 3, nombre: "Limpieza del Hogar", descripcion: "Detergentes, desinfectantes, jabones y suavizantes" },
  { id: 4, nombre: "Papelería y Oficina", descripcion: "Cuadernos, bolígrafos, hojas, carpetas y accesorios" },
  { id: 5, nombre: "Cuidado Personal", descripcion: "Champús, desodorantes, cremas y cuidado oral" },
  { id: 6, nombre: "Snacks y Confitería", descripcion: "Galletas, botanas, chocolates y dulces" },
  { id: 7, nombre: "Lácteos y Derivados", descripcion: "Leches, quesos, yogures y mantequillas" },
  { id: 8, nombre: "Electrónica y Accesorios", descripcion: "Cables, cargadores, audífonos, memorias USB" }
];

const proveedores = [
  { id: 1, nombre: "Distribuidora Central de Abarrotes SA de CV", contacto: "Roberto Morales", telefono: "771-123-4567", correo: "ventas@distribuidoracentral.mx", direccion: "Central de Abastos Nave B, Pachuca, Hgo." },
  { id: 2, nombre: "Comercializadora de Bebidas del Altiplano", contacto: "Mariana Sánchez", telefono: "771-234-5678", correo: "contacto@bebidasaltiplano.com", direccion: "Parque Industrial Canacintra, Mineral de la Reforma, Hgo." },
  { id: 3, nombre: "Productos Químicos y Limpieza Express", contacto: "Jorge Vargas", telefono: "771-345-6789", correo: "pedidos@limpiezaexpress.com", direccion: "Av. Universidad 402, Pachuca, Hgo." },
  { id: 4, nombre: "Papelera y Suministros Escolares Hidalgo", contacto: "Lucía Fernández", telefono: "771-456-7890", correo: "lucia@papelerahidalgo.com", direccion: "Blvd. Colosio 1200, Pachuca, Hgo." },
  { id: 5, nombre: "Distribuciones de Higiene y Belleza MX", contacto: "Carlos Mendoza", telefono: "771-567-8901", correo: "ventas@higienebelleza.mx", direccion: "Zona Industrial La Paz, Pachuca, Hgo." },
  { id: 6, nombre: "Botanas y Dulces del Centro", contacto: "Patricia Ruiz", telefono: "771-678-9012", correo: "patricia@botanasdelcentro.mx", direccion: "Calle Matamoros 310, Pachuca, Hgo." },
  { id: 7, nombre: "Lácteos y Alimentos de la Montaña", contacto: "Fernando Ortiz", telefono: "771-789-0123", correo: "ventas@lacteosmontana.mx", direccion: "Carretera Tulancingo Km 5, Pachuca, Hgo." },
  { id: 8, nombre: "TecnoAccesorios y Suministros Digitales", contacto: "Guillermo Luna", telefono: "771-890-1234", correo: "gluna@tecnoaccesorios.mx", direccion: "Plaza Bella Local 45, Pachuca, Hgo." }
];

// Generar 210 productos bien clasificados y realistas
const productos = [];
let idCounter = 1;

function addProd(catId, provId, sku, nombre, desc, precio, stock, stockMin) {
  productos.push({
    id: idCounter++,
    sku,
    nombre,
    descripcion: desc,
    precio: parseFloat(precio.toFixed(2)),
    stock: parseInt(stock, 10),
    stock_minimo: parseInt(stockMin, 10),
    categoria_id: catId,
    proveedor_id: provId,
    activo: true
  });
}

// 1. Abarrotes (1..30)
const abarrotesData = [
  ["Arroz Grano Grueso Verde Valle 900g", "Arroz super extra seleccionado", 36.50, 45, 10],
  ["Frijol Negro Jamapa Verde Valle 900g", "Frijol negro limpio para cocer", 42.00, 38, 10],
  ["Aceite Vegetal Nutrioli 850ml", "Aceite puro de soya 100% natural", 46.50, 50, 12],
  ["Aceite de Canola Capullo 845ml", "Aceite con omega 3 y 6", 54.00, 30, 8],
  ["Atún Aleta Amarilla en Agua Dolores 140g", "Lomo compacto de atún", 24.50, 60, 15],
  ["Atún Aleta Amarilla en Aceite Tuny 140g", "Atún en trozos con aceite vegetal", 22.00, 55, 15],
  ["Pasta Espagueti La Moderna 200g", "Pasta de sémola de trigo duro", 11.50, 80, 20],
  ["Pasta Codo No. 2 La Moderna 200g", "Pasta corta para sopa", 11.50, 75, 20],
  ["Puré de Tomate Condimentado Del Fuerte 1kg", "Puré sazonado con especias", 32.00, 40, 10],
  ["Mayonesa con Jugo de Limones McCormick 725g", "Mayonesa clásica tradicional", 68.00, 35, 8],
  ["Mostaza Clásica French's 226g", "Mostaza amarilla natural", 28.50, 25, 5],
  ["Salsa Picante Valentina Amarilla 370ml", "Salsa picante de mesa", 17.50, 60, 12],
  ["Salsa Botanera Clásica 370ml", "Salsa picante para botanas", 16.00, 45, 10],
  ["Chiles Jalapeños en Escabeche La Costeña 220g", "Chiles picados en vinagre y verduras", 19.50, 40, 10],
  ["Harina de Maíz Nixtamalizado Maseca 1kg", "Harina para tortillas y antojitos", 23.50, 70, 15],
  ["Harina de Trigo Selecta 1kg", "Harina multiusos para repostería", 26.00, 50, 10],
  ["Azúcar Estándar Morena 1kg", "Azúcar de caña granulada", 33.00, 65, 15],
  ["Sal Fina de Mesa La Fina 1kg", "Sal yodada y fluorurada", 18.00, 55, 12],
  ["Café Soluble Clásico Nescafé 200g", "Café 100% puro soluble frasco", 115.00, 28, 6],
  ["Café Tostado y Molido Legal 400g", "Café de grano con caramelo", 72.00, 32, 8],
  ["Cereal Zucaritas Kellogg's 710g", "Hojuelas de maíz escarchadas", 84.00, 24, 6],
  ["Cereal Choco Krispis 660g", "Arroz inflado sabor chocolate", 82.50, 22, 6],
  ["Avena en Hojuelas Quaker 475g", "Avena de grano entero natural", 31.00, 40, 10],
  ["Consomé de Pollo en Polvo Knorr 450g", "Sazonador para caldos y guisados", 58.00, 30, 8],
  ["Sopa Instantánea Maruchan Pollo 64g", "Fideos ramen con verduras", 17.00, 90, 25],
  ["Sopa Instantánea Maruchan Camarón Habanero 64g", "Fideos picantes instantáneos", 17.00, 85, 25],
  ["Sardinas en Tomate Guaymex 425g", "Sardinas enteras en salsa", 38.00, 26, 8],
  ["Frijoles Refritos Bayos La Costeña 400g", "Frijoles refritos en lata fácil apertura", 19.50, 50, 12],
  ["Vinagre Blanco Clemente Jacques 1L", "Vinagre de caña destilado", 18.50, 35, 10],
  ["Miel de Abeja 100% Pura Carlota 300g", "Miel pura multifloral", 64.00, 20, 5]
];
abarrotesData.forEach((item, idx) => {
  addProd(1, 1, `ABA-${String(idx + 1).padStart(3, '0')}`, item[0], item[1], item[2], item[3], item[4]);
});

// 2. Bebidas (31..60)
const bebidasData = [
  ["Coca-Cola Original 600ml", "Refresco de cola en botella PET", 19.00, 95, 20],
  ["Coca-Cola Sin Azúcar 600ml", "Refresco de cola cero calorías", 19.00, 70, 15],
  ["Coca-Cola Original 2.5L", "Refresco familiar no retornable", 43.00, 48, 10],
  ["Sprite Lima-Limón 600ml", "Refresco sabor lima limón", 18.00, 50, 12],
  ["Fanta Sabor Naranja 600ml", "Refresco con jugo de naranja", 18.00, 45, 10],
  ["Sidral Mundet Manzana 600ml", "Refresco sabor manzana tradicional", 18.00, 40, 10],
  ["Peñafiel Agua Mineral 600ml", "Agua mineral de manantial", 16.50, 60, 15],
  ["Peñafiel Sabor Limón 600ml", "Agua mineralizada sabor limón", 17.50, 40, 10],
  ["Agua Purificada Bonafont 1L", "Agua ligera natural sin sodio", 15.00, 80, 20],
  ["Agua Purificada Ciel 1L", "Agua purificada adicionada de minerales", 14.50, 75, 20],
  ["Agua Purificada Bonafont Garrafón 20L", "Garrafón de agua para recarga", 48.00, 30, 8],
  ["Jugo del Valle Manzana 413ml", "Jugo pasteurizado clarificado", 21.00, 35, 8],
  ["Jugo del Valle Néctar Durazno 413ml", "Néctar con pulpa natural", 21.00, 35, 8],
  ["Jugo Jumex Mango Lata 335ml", "Néctar en lata tradicional", 17.00, 45, 10],
  ["Jugo Jumex Tomate El Pato 335ml", "Jugo de verduras y tomate", 18.50, 30, 8],
  ["Boing Sabor Guayaba Brick 500ml", "Bebida con fruta natural tetrapack", 16.00, 55, 12],
  ["Boing Sabor Mango Brick 500ml", "Bebida con pulpa de mango", 16.00, 50, 12],
  ["Bebida Isotónica Gatorade Mora Azul 600ml", "Bebida rehidratante para deportistas", 28.00, 40, 10],
  ["Bebida Isotónica Powerade Frutas 600ml", "Bebida deportiva con electrolitos", 26.50, 38, 10],
  ["Bebida Energética Red Bull 250ml", "Bebida energetizante con cafeína y taurina", 49.00, 25, 6],
  ["Bebida Energética Monster Energy 473ml", "Bebida energética original lata verde", 46.00, 30, 8],
  ["Té Helado Arizona Sabor Mango 680ml", "Té verde con jugo de fruta en lata grande", 22.00, 40, 10],
  ["Té Helado Lipton Limón 600ml", "Té negro infusionado con toque de limón", 19.50, 35, 8],
  ["Leche con Chocolate Hershey's 236ml", "Bebida de leche sabor chocolate tetrapack", 16.50, 45, 12],
  ["Leche con Fresa Santa Clara 200ml", "Leche semidescremada saborizada fresa", 16.00, 40, 10],
  ["Jumex Único Fresco Naranja 1L", "Jugo 100% de naranja recién exprimida", 36.00, 25, 6],
  ["Electrolit Suero Fresa Kiwi 625ml", "Solución electrolítica rehidratante", 32.50, 60, 15],
  ["Electrolit Suero Lima Limón 625ml", "Suero oral grado farmacéutico", 32.50, 55, 15],
  ["Agua de Coco Calahua 330ml", "Agua pura de coco natural sin conservadores", 28.00, 28, 8],
  ["Jarrito Sabor Tamarindo 600ml", "Refresco mexicano tradicional", 15.00, 40, 10]
];
bebidasData.forEach((item, idx) => {
  addProd(2, 2, `BEB-${String(idx + 1).padStart(3, '0')}`, item[0], item[1], item[2], item[3], item[4]);
});

// 3. Limpieza del Hogar (61..90)
const limpiezaData = [
  ["Detergente en Polvo Ariel Doble Poder 1kg", "Detergente concentrado para ropa blanca y de color", 48.00, 40, 10],
  ["Detergente en Polvo Ace Blancos 900g", "Detergente multiusos económico", 38.50, 45, 10],
  ["Detergente Líquido Mas Color 1.83L", "Jabón líquido para ropa fina oscura y color", 95.00, 25, 6],
  ["Suavizante de Telas Suavitel Fresca Primavera 1.3L", "Acondicionador de fibras aroma duradero", 44.00, 35, 8],
  ["Suavizante Downy Libre Enjuague 1.4L", "Suavizante de telas aroma floral intenso", 52.00, 30, 8],
  ["Cloro Blanqueador Cloralex El Rendidor 950ml", "Desinfectante concentrado de agua y superficies", 19.50, 70, 15],
  ["Limpiador Multiusos Fabuloso Lavanda 1L", "Limpiador aromatizante líquido para pisos", 24.00, 65, 15],
  ["Limpiador Multiusos Pinol El Original 1L", "Limpiador con aceite de pino desengrasante", 29.50, 60, 12],
  ["Lavavajillas Líquido Axion Limón 750ml", "Detergente lavatrastes arranca grasa", 38.00, 45, 10],
  ["Lavavajillas en Crema Axion 450g", "Pasta limpiadora de trastes y sartenes", 22.00, 50, 12],
  ["Jabón de Barra para Lavar Zote Blanco 400g", "Jabón tradicional de lavandería de sebo puro", 24.50, 80, 20],
  ["Jabón de Barra Zote Rosa 400g", "Jabón clásico aroma suave lavandería", 24.50, 75, 20],
  ["Limpiador de Vidrios Windex Atomizador 500ml", "Limpia vidrios sin dejar marcas", 42.00, 22, 6],
  ["Desinfectante en Aerosol Lysol Crisantemo 354g", "Aerosol elimina el 99.9% de virus y bacterias", 89.00, 20, 5],
  ["Insecticida Raid Casa y Jardín 400ml", "Aerosol mata moscas, mosquitos y hormigas", 58.00, 25, 6],
  ["Pastillas para Inodoro Harpic Power Plus 2 pzas", "Canastilla desinfectante y aromatizante", 36.00, 30, 8],
  ["Ácido Muriático Sulfam 1L", "Desincrustante sarro pesado para baños", 25.00, 20, 5],
  ["Fibras Limpiadoras Scotch-Brite Verde 3 pzas", "Esponja abrasiva para trabajo pesado", 28.50, 50, 12],
  ["Esponja Cero Rayas Scotch-Brite 2 pzas", "Esponja suave para teflón y cerámica", 27.00, 40, 10],
  ["Bolsas para Basura Medianas 50x70cm 20 pzas", "Bolsas de plástico reciclado con jareta", 34.00, 45, 10],
  ["Bolsas para Basura Jumbo 90x120cm 10 pzas", "Bolsas calibre grueso para jardín o negocio", 46.00, 30, 8],
  ["Guantes de Látex para Limpieza Talla Mediana", "Guantes amarillos antideslizantes", 23.00, 35, 10],
  ["Mechudo de Hilo Microfibra para Trapeador", "Repuesto de trapeador absorbente", 38.00, 25, 6],
  ["Escoba de Cerdas Suaves con Mango Metálico", "Escoba de interiores atrapapolvo", 55.00, 18, 5],
  ["Recogedor de Basura Plástico con Bastón", "Recogedor con filo de goma", 42.00, 15, 5],
  ["Papel Higiénico Pétalo Rendimax 4 rollos", "Papel higiénico grabado hoja doble", 36.00, 60, 15],
  ["Papel Higiénico Regio Rinde Más 4 rollos", "Papel suave de máxima resistencia", 42.00, 55, 15],
  ["Servilletas de Papel Delsey 400 pzas", "Paquete de servilletas blancas de mesa", 39.50, 48, 12],
  ["Toallas de Cocina Absorbentes Kleenex 2 rollos", "Papel toalla absorbente para grasa", 35.00, 40, 10],
  ["Aromatizante de Ambiente Glade Lavanda 275g", "Aerosol refrescante de habitaciones", 36.50, 32, 8]
];
limpiezaData.forEach((item, idx) => {
  addProd(3, 3, `LIM-${String(idx + 1).padStart(3, '0')}`, item[0], item[1], item[2], item[3], item[4]);
});

// 4. Papelería y Oficina (91..120)
const papeleriaData = [
  ["Cuaderno Profesional Raya Scribe 100 Hojas", "Cuaderno espiral pasta semirrígida", 32.50, 75, 15],
  ["Cuaderno Profesional Cuadro Chico Scribe 100 Hojas", "Cuaderno espiral cuadriculado 5mm", 32.50, 70, 15],
  ["Cuaderno Profesional Cuadro Grande Scribe 100 Hojas", "Cuaderno espiral cuadriculado 7mm", 32.50, 68, 15],
  ["Cuaderno Profesional Blanco Dibujo 100 Hojas", "Hojas bond blancas sin rayas", 34.00, 40, 10],
  ["Paquete Hojas Blancas Carta Facia Bond 500 Hojas", "Papel bond 75g blancura 95% para impresora", 125.00, 30, 8],
  ["Paquete Hojas Blancas Oficio Facia Bond 500 Hojas", "Papel bond para copias tamaño oficio", 148.00, 20, 5],
  ["Bolígrafo Bic Cristal Punto Mediano Negro 4 pzas", "Plumas de tinta clásica secado rápido", 24.00, 65, 15],
  ["Bolígrafo Bic Cristal Punto Mediano Azul 4 pzas", "Plumas azules indelebles", 24.00, 60, 15],
  ["Bolígrafo Bic Cristal Punto Mediano Rojo 4 pzas", "Plumas rojas para revisión escolar", 24.00, 50, 12],
  ["Bolígrafo Gel Pentel Energel 0.7mm Negro", "Bolígrafo tinta gel ultra fluido", 42.00, 35, 8],
  ["Marcatextos Sharpie Tank Amarillo Fluorescente", "Resaltador punta cincel indeleble", 19.50, 50, 12],
  ["Marcatextos Pastel Pelikan Set 4 Colores", "Resaltadores tonos pastel suaves", 68.00, 25, 6],
  ["Marcador Permanente Sharpie Negro Punta Fina", "Marcador indeleble sobre plástico y metal", 26.00, 45, 10],
  ["Marcadores para Pizarrón Blanco Expo Set 4", "Marcadores borrado en seco varios colores", 92.00, 20, 5],
  ["Lápices de Grafito Dixon No. 2 HB 5 pzas", "Lápices hexagonales de madera con goma", 28.00, 55, 12],
  ["Goma de Borrar Factis Migajón 2 pzas", "Goma suave que no maltrata el papel", 16.00, 70, 15],
  ["Sacapuntas Metálico Maped Doble Entrada", "Afilalápices de aluminio resistente", 18.00, 48, 10],
  ["Juego de Geometría Flexible Maped 4 piezas", "Regla 30cm, escuadras y transportador irrompible", 58.00, 30, 8],
  ["Compás Escolar de Precisión Maped", "Compás con adaptador universal para lápiz", 48.00, 24, 6],
  ["Tijeras Escolares Punta Roma Barrilito 5 Pulgadas", "Tijeras seguras con hoja de acero inox", 22.00, 42, 10],
  ["Pegamento en Barra Pritt 22g", "Adhesivo limpio sin solventes para papel y cartón", 32.00, 55, 12],
  ["Pegamento Blanco Líquido Resistol 850 110g", "Pegamento escolar y carpintería fuerte", 24.50, 40, 10],
  ["Cinta Adhesiva Transparente Janel 18mm x 33m", "Diurex adherente para oficina y regalos", 16.50, 60, 15],
  ["Cinta Canela para Empaque Tuk 48mm x 50m", "Cinta resistente sellado de cajas de cartón", 38.00, 35, 8],
  ["Caja de Clips Metálicos Baco No. 1 100 pzas", "Clips niquelados anticorrosión", 19.00, 45, 10],
  ["Engrapadora Metálica de Escritorio Pilot 20 Hojas", "Engrapadora standard usa grapas 26/6", 98.00, 18, 5],
  ["Caja de Grapas Standard 26/6 Bostitch 5000 pzas", "Grapas galvanizadas punta afilada", 36.00, 30, 8],
  ["Corrector Líquido Tipo Pluma Bic 7ml", "Corrector con válvula dosificadora", 25.00, 45, 10],
  ["Notas Adhesivas Post-it Amarillas 76x76mm", "Bloc de 100 hojas adhesivas reposicionables", 34.00, 40, 10],
  ["Carpeta de 3 Argollas 1 Pulgada Blanca", "Carpeta con fundas exteriores para personalizar", 62.00, 22, 6]
];
papeleriaData.forEach((item, idx) => {
  addProd(4, 4, `PAP-${String(idx + 1).padStart(3, '0')}`, item[0], item[1], item[2], item[3], item[4]);
});

// 5. Cuidado Personal (121..150)
const personalData = [
  ["Champú Head & Shoulders Limpieza Renovadora 375ml", "Champú anticaspa hidratación profunda", 78.00, 32, 8],
  ["Champú Pantene Restauración 400ml", "Pro-vitaminas para cabello maltratado", 72.00, 30, 8],
  ["Acondicionador Sedal Ceramidas 340ml", "Fórmula brillo y desenredo fácil", 46.00, 28, 6],
  ["Jabón de Tocador Palmolive Clásico Oliva 4x100g", "Multipack de jabón con aceites humectantes", 54.00, 40, 10],
  ["Jabón de Tocador Dove Blanco Original 90g", "1/4 de crema humectante neutro", 26.00, 50, 12],
  ["Desodorante Antitranspirante Rexona Men Aerosol 150ml", "Protección antitranspirante 72 horas", 58.00, 35, 8],
  ["Desodorante Rexona Clinical Mujer Roll On 50ml", "Máxima eficacia contra sudoración", 64.00, 25, 6],
  ["Desodorante Axe Dark Temptation Body Spray 150ml", "Fragancia fresca chocolate y ámbar", 56.00, 30, 8],
  ["Crema Corporal Nivea Milk Nutritiva 400ml", "Piel seca a muy seca con aceite de almendras", 79.00, 26, 6],
  ["Crema Hinds Clásica Hidratante 250ml", "Crema ligera con vitamina A para manos y cuerpo", 45.00, 30, 8],
  ["Pasta Dental Colgate Triple Acción 100ml", "Protección anticaries, blancura y aliento fresco", 28.50, 65, 15],
  ["Pasta Dental Colgate Total 12 Clean Mint 75ml", "Protección antibacterial 12 horas", 42.00, 45, 10],
  ["Cepillo Dental Oral-B Pro-Salud Medio 2 pzas", "Cerdas cruzadas limpiadoras interdentales", 52.00, 38, 10],
  ["Enjuague Bucal Listerine Cool Mint 500ml", "Antiséptico bucal sabor menta refrescante", 74.00, 28, 6],
  ["Rastrillos Desechables Gillette Prestobarba 3 (4 pzas)", "3 hojas montadas sobre resortes para afeitado suave", 89.00, 32, 8],
  ["Espuma para Afeitar Gillette Foamy Regular 312g", "Espuma cremosa emoliente tradicional", 62.00, 22, 6],
  ["Toallas Femeninas Saba Buenas Noches con Alas 10 pzas", "Protección extendida para flujo super abundante", 42.00, 40, 10],
  ["Toallas Femeninas Kotex Anatómica con Alas 10 pzas", "Toallas normales con canales antifugas", 32.00, 45, 10],
  ["Protectores Diarios Carefree Respirables 40 pzas", "Cubierta suave y fresca para uso diario", 38.00, 35, 8],
  ["Bloqueador Solar Nivea Sun Protect & Refresh FPS 50 200ml", "Protección UVA/UVB resistente al agua", 185.00, 18, 5],
  ["Gel Fijador para Cabello Xtreme Firmeza Extrema 250g", "Gel fijación 10 sin residuos ni alcohol", 22.00, 50, 12],
  ["Talco Desodorante para Pies Ting 150g", "Antimicótico y control de mal olor", 46.00, 25, 6],
  ["Toallitas Húmedas Huggies Cuidado Puro 80 pzas", "Sin alcohol ni fragancias artificiales", 48.00, 36, 10],
  ["Pañales Etapa 4 Huggies Supreme Niño 36 pzas", "Para bebés de 9 a 13 kg absorción premium", 210.00, 15, 4],
  ["Hisopos de Algodón Johnson's 150 pzas", "Puntas de algodón 100% puro puntas seguras", 31.00, 40, 10],
  ["Algodón Plisado Jaloma 50g", "Algodón absorbente esterilizado multiusos", 18.00, 45, 10],
  ["Esmalte para Uñas Bissú Tono Rojo Pasión 15ml", "Esmalte secado rápido larga duración", 20.00, 35, 8],
  ["Quitaesmalte con Acetona Jaloma 120ml", "Removedor de barniz con acondicionador", 22.50, 30, 8],
  ["Cortaúñas Metálico Trim Grande con Lima", "Cortaúñas de acero templado", 29.00, 35, 8],
  ["Lima de Uñas Profesional Revlon 2 caras", "Lima esmeril suave para modelado", 18.50, 40, 10]
];
personalData.forEach((item, idx) => {
  addProd(5, 5, `PER-${String(idx + 1).padStart(3, '0')}`, item[0], item[1], item[2], item[3], item[4]);
});

// 6. Snacks y Confitería (151..180)
const snacksData = [
  ["Papas Sabritas Sal 45g", "Botana de papa natural con sal", 22.00, 75, 20],
  ["Doritos Nacho 58g", "Totopos de maíz sabor queso especiado", 22.00, 80, 20],
  ["Ruffles Queso 50g", "Papas onduladas sazonadas con queso", 22.00, 70, 18],
  ["Cheetos Torciditos 55g", "Botana de maíz horneada sabor queso", 18.50, 75, 18],
  ["Fritos Sal y Limón 60g", "Tiras de maíz fritas con limón y sal", 17.50, 60, 15],
  ["Cacahuates Japoneses Karate 150g", "Cacahuates con cubierta crujiente de soya", 21.00, 50, 12],
  ["Cacahuates Salados Mafer 65g", "Cacahuate tostado seleccionado", 24.00, 45, 10],
  ["Semillas de Girasol Bitz Tostadas 70g", "Semillas con cáscara tostadas y saladas", 16.00, 35, 8],
  ["Galletas Emperador Chocolate Gamesa 101g", "Galletas tipo sándwich con relleno de crema de chocolate", 21.50, 60, 15],
  ["Galletas Chokis Clásicas Gamesa 84g", "Galletas con chispas sabor chocolate", 22.00, 55, 15],
  ["Galletas Marías Gamesa Paquete 170g", "Galletas tradicionales de harina de trigo", 19.00, 70, 18],
  ["Galletas Oreo Original 114g", "Galletas de cacao con relleno de crema de vainilla", 23.00, 65, 15],
  ["Galletas Príncipe Marínela 106g", "Galletas rellenas sabor chocolate intenso", 22.00, 50, 12],
  ["Barra de Panqué Bimbo Casero 255g", "Panqué esponjoso con toque de mantequilla", 42.00, 28, 6],
  ["Donas Azucaradas Bimbo 4 pzas 105g", "Donas tradicionales espolvoreadas", 25.00, 35, 8],
  ["Submarinos Sabor Chocolate Marínela 3 pzas", "Pastelitos esponjosos rellenos", 24.00, 40, 10],
  ["Gansito Marínela 50g", "Pastelito cubierto de chocolate relleno de crema y mermelada", 19.50, 65, 15],
  ["Chocoroles Marínela 2 pzas 80g", "Pastelitos con mermelada de piña y crema", 24.00, 48, 12],
  ["Chocolate Carlos V Nestlé Barra 18g", "Chocolate con leche estilo suizo", 13.00, 90, 25],
  ["Chocolate Snickers Barra 48g", "Turrón, caramelo y cacahuate con chocolate", 26.00, 50, 12],
  ["Paleta Payaso Ricolino 45g", "Bombón cubierto de chocolate con gomitas", 21.00, 45, 10],
  ["Gomitas Panditas Ricolino 65g", "Gomitas sabor frutas clásicas", 18.00, 60, 15],
  ["Gomitas Gusanos Ácidos Trolli 100g", "Gomitas aciditas masticables", 23.50, 40, 10],
  ["Mazapán de Cacahuate De La Rosa 28g", "Dulce mexicano tradicional de cacahuate molido", 8.50, 110, 30],
  ["Paleta Vero Elote con Chile 16g", "Paleta sabor fresa con cubierta de chile en polvo", 7.00, 100, 25],
  ["Pulparindo Dulce de Tamarindo De La Rosa 14g", "Barrita de tamarindo agridulce y picante", 6.50, 120, 30],
  ["Chicles Trident Menta 18 pastillas", "Goma de mascar sin azúcar sabor duradero", 16.00, 60, 15],
  ["Chicles Bubbaloo Fresa 5 pzas", "Chicles rellenos de líquido sabor fresa", 10.00, 75, 20],
  ["Barra de Cereal Special K Fresa Kellogg's 23g", "Barra horneada de arroz integral y fruta", 14.50, 45, 10],
  ["Palomitas ACT II Mantequilla para Microondas 80g", "Maíz palomero sabor mantequilla intensa", 21.00, 50, 12]
];
snacksData.forEach((item, idx) => {
  addProd(6, 6, `SNK-${String(idx + 1).padStart(3, '0')}`, item[0], item[1], item[2], item[3], item[4]);
});

// 7. Lácteos y Derivados (181..200)
const lacteosData = [
  ["Leche Entera Lala 1L Tetra Brik", "Leche 100% pura de vaca pasteurizada", 29.50, 60, 15],
  ["Leche Deslactosada Lala 1L", "Leche de fácil digestión con vitaminas A y D", 31.00, 55, 15],
  ["Leche Semidescremada Alpura Clásica 1L", "Leche pasteurizada reducida en grasa", 30.00, 45, 12],
  ["Queso Panela Fud 400g", "Queso fresco bajo en grasa y sodio", 68.00, 25, 6],
  ["Queso Oaxaca La Villita 400g", "Queso para deshebrar y fundir tradicional", 78.00, 22, 6],
  ["Queso Manchego Nochebuena Rebanado 400g", "Queso madurado rebanado para emparedados", 92.00, 20, 5],
  ["Yogurt Griego Fage Natural 150g", "Yogurt espeso alto en proteína sin azúcar", 38.00, 30, 8],
  ["Yogurt para Beber Danone Fresa 220g", "Yogurt con probióticos lácteos", 15.50, 45, 10],
  ["Yogurt Batido Yoplait Durazno 125g", "Yogurt cremoso con trozos de fruta", 12.00, 40, 10],
  ["Mantequilla con Sal Gloria 90g", "Mantequilla pura de leche de vaca", 26.50, 35, 8],
  ["Margarina Iberia Barra 90g", "Margarina vegetal para cocinar y untar", 14.00, 40, 10],
  ["Crema Entera Alpura 450ml", "Crema de leche pasteurizada ácida mexicana", 37.00, 32, 8],
  ["Leche Condensada La Lechera Nestlé 387g", "Leche azucarada especial para postres", 31.50, 40, 10],
  ["Leche Evaporada Carnation Clavel 360g", "Leche concentrada esterilizada", 24.50, 50, 12],
  ["Media Crema Nestlé 225g", "Crema esterilizada de consistencia media", 18.50, 45, 10],
  ["Gelatina de Agua D'Gari Sabor Fresa 120g", "Polvo para preparar postre de gelatina", 13.50, 60, 15],
  ["Flan en Polvo Pronto con Caramelo 84g", "Mezcla lista para postre con jarabe incluido", 19.00, 35, 8],
  ["Huevos Blancos Calvario Cono con 12 pzas", "Huevo fresco seleccionado grande", 46.00, 40, 10],
  ["Jamón de Pavo Virginia Fud 250g", "Jamón fino bajo en grasa rebanado", 44.00, 30, 8],
  ["Salchicha de Pavo San Rafael 500g", "Salchichas cocidas de pavo empacadas al vacío", 52.00, 28, 8]
];
lacteosData.forEach((item, idx) => {
  addProd(7, 7, `LAC-${String(idx + 1).padStart(3, '0')}`, item[0], item[1], item[2], item[3], item[4]);
});

// 8. Electrónica y Accesorios (201..215)
const electronicaData = [
  ["Cable USB Tipo C Carga Rápida 1m 3A", "Cable reforzado con nylon trenzado", 65.00, 35, 8],
  ["Cable Lightning para iPhone 1m Certificado", "Cable de datos y sincronización para iOS", 79.00, 30, 8],
  ["Cargador de Pared USB Doble Puerto 2.4A", "Adaptador clavija retráctil protección sobrecarga", 95.00, 25, 6],
  ["Audífonos In-Ear con Micrófono Entrada 3.5mm", "Audífonos ergonómicos con manos libres", 55.00, 40, 10],
  ["Audífonos Inalámbricos Bluetooth 5.3 TWS", "Estuche de carga batería 24h sonido estéreo", 220.00, 18, 5],
  ["Memoria USB Kingston 32GB USB 3.2", "Pendrive de alta velocidad para documentos", 110.00, 24, 6],
  ["Memoria MicroSD Kingston 64GB Clase 10 con Adaptador", "Memoria flash para smartphones y cámaras", 145.00, 22, 6],
  ["Pilas Alcalinas AA Duracell Paquete 4 pzas", "Baterías larga duración 1.5V", 88.00, 40, 10],
  ["Pilas Alcalinas AAA Energizer Paquete 4 pzas", "Baterías para controles y aparatos de precisión", 85.00, 38, 10],
  ["Mouse Óptico Inalámbrico USB 1600 DPI", "Ratón ergonómico nano receptor 2.4GHz", 140.00, 20, 5],
  ["Soporte Universal para Celular de Escritorio", "Base metálica plegable multiposición", 75.00, 25, 6],
  ["Lámpara LED USB Flexible para Laptop", "Luz blanca brillante para teclado", 45.00, 30, 8],
  ["Adaptador OTG USB a Tipo C Metálico", "Conector plug & play para leer memorias en celular", 35.00, 40, 10],
  ["Funda Protectora Universal Tableta 10 Pulgadas", "Funda tipo libro soporte ajustable", 160.00, 15, 4],
  ["Power Bank Batería Portátil 10000mAh", "Batería externa con doble salida USB y display", 280.00, 16, 4]
];
electronicaData.forEach((item, idx) => {
  addProd(8, 8, `ELE-${String(idx + 1).padStart(3, '0')}`, item[0], item[1], item[2], item[3], item[4]);
});

console.log(`Total productos generados: ${productos.length}`);

// Guardar archivo JSON
const jsonOutput = {
  categorias,
  proveedores,
  productos
};
fs.writeFileSync(path.join(__dirname, 'seed_data.json'), JSON.stringify(jsonOutput, null, 2), 'utf-8');

// Generar SQL para Supabase
let sql = `-- =============================================================================
-- VendIA: Seed de Datos Iniciales (Supabase PostgreSQL)
-- 8 Categorías, 8 Proveedores, y ${productos.length} Productos Reales
-- =============================================================================

-- Limpiar tablas si existen (respetando orden de FK)
TRUNCATE TABLE movimientos_inventario, productos, categorias, proveedores RESTART IDENTITY CASCADE;

-- 1. Insertar Categorias
INSERT INTO categorias (id, nombre, descripcion) VALUES
`;

sql += categorias.map(c => `(${c.id}, '${c.nombre.replace(/'/g, "''")}', '${c.descripcion.replace(/'/g, "''")}')`).join(',\n') + ';\n\n';

sql += `-- 2. Insertar Proveedores\nINSERT INTO proveedores (id, nombre, contacto, telefono, correo, direccion) VALUES\n`;
sql += proveedores.map(p => `(${p.id}, '${p.nombre.replace(/'/g, "''")}', '${p.contacto.replace(/'/g, "''")}', '${p.telefono}', '${p.correo}', '${p.direccion.replace(/'/g, "''")}')`).join(',\n') + ';\n\n';

sql += `-- 3. Insertar Productos (${productos.length} productos verificados)\nINSERT INTO productos (id, sku, nombre, descripcion, precio, stock, stock_minimo, categoria_id, proveedor_id, activo) VALUES\n`;
sql += productos.map(p => `(${p.id}, '${p.sku}', '${p.nombre.replace(/'/g, "''")}', '${p.descripcion.replace(/'/g, "''")}', ${p.precio.toFixed(2)}, ${p.stock}, ${p.stock_minimo}, ${p.categoria_id}, ${p.proveedor_id}, TRUE)`).join(',\n') + ';\n\n';

sql += `-- Sincronizar secuencias de IDs para autoincrementales
SELECT setval('categorias_id_seq', (SELECT MAX(id) FROM categorias));
SELECT setval('proveedores_id_seq', (SELECT MAX(id) FROM proveedores));
SELECT setval('productos_id_seq', (SELECT MAX(id) FROM productos));

-- Registrar inventario inicial en bitácora de movimientos_inventario
INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, stock_anterior, stock_posterior, motivo, usuario_ref)
SELECT id, 'entrada', stock, 0, stock, 'Carga inicial de catálogo (anteproyecto AWOS)', 'sistema_seed'
FROM productos;
`;

fs.writeFileSync(path.join(__dirname, 'seed_200_productos.sql'), sql, 'utf-8');
console.log('Archivos generados con éxito: seed_data.json y seed_200_productos.sql');
