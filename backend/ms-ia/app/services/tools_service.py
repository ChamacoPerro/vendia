import os
import json
import httpx
import logging

logger = logging.getLogger("ms-ia.tools")

MS_PRODUCTOS_URL = os.getenv("MS_PRODUCTOS_URL", "http://localhost:3002")
MS_VENTAS_URL = os.getenv("MS_VENTAS_URL", "http://localhost:3003")

# Catálogo local de emergencia para herramientas en caso de fallo de red
LOCAL_PRODUCTS_CACHE = [
    {"id": 20, "sku": "ABA-020", "nombre": "Café Tostado y Molido Legal 400g", "precio": 72.0, "stock": 32, "categoria": "Abarrotes y Despensa"},
    {"id": 17, "sku": "ABA-017", "nombre": "Azúcar Estándar Morena 1kg", "precio": 33.0, "stock": 65, "categoria": "Abarrotes y Despensa"},
    {"id": 31, "sku": "BEB-001", "nombre": "Coca-Cola Original 600ml", "precio": 19.0, "stock": 95, "categoria": "Bebidas y Refrescos"},
    {"id": 151, "sku": "SNK-001", "nombre": "Papas Sabritas Sal 45g", "precio": 22.0, "stock": 75, "categoria": "Snacks y Confitería"},
    {"id": 91, "sku": "PAP-001", "nombre": "Cuaderno Profesional Raya Scribe 100 Hojas", "precio": 32.5, "stock": 75, "categoria": "Papelería y Oficina"},
    {"id": 97, "sku": "PAP-007", "nombre": "Bolígrafo Bic Cristal Punto Mediano Negro 4 pzas", "precio": 24.0, "stock": 65, "categoria": "Papelería y Oficina"},
    {"id": 61, "sku": "LIM-001", "nombre": "Detergente en Polvo Ariel Doble Poder 1kg", "precio": 48.0, "stock": 40, "categoria": "Limpieza del Hogar"},
    {"id": 201, "sku": "ELE-001", "nombre": "Cable USB Tipo C Carga Rápida 1m 3A", "precio": 65.0, "stock": 35, "categoria": "Electrónica y Accesorios"}
]

async def tool_consultar_disponibilidad(termino: str):
    """Herramienta 1: Consulta existencias, precio y categoría de un producto por nombre o SKU."""
    clean_term = termino.strip().lower()
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            resp = await client.get(f"{MS_PRODUCTOS_URL}/productos", params={"busqueda": termino, "limit": 5})
            if resp.status_code == 200:
                prods = resp.json().get("productos", [])
                if prods:
                    p = prods[0]
                    return {
                        "encontrado": True,
                        "id": p.get("id"),
                        "sku": p.get("sku"),
                        "nombre": p.get("nombre"),
                        "precio": float(p.get("precio", 0)),
                        "stock": int(p.get("stock", 0)),
                        "categoria": p.get("categoria_nombre", "General"),
                        "disponible": int(p.get("stock", 0)) > 0
                    }
    except Exception as e:
        logger.warning(f"Error consultando ms-productos: {e}")

    # Fallback local
    for p in LOCAL_PRODUCTS_CACHE:
        if clean_term in p["nombre"].lower() or clean_term in p["sku"].lower():
            return {
                "encontrado": True,
                "id": p["id"],
                "sku": p["sku"],
                "nombre": p["nombre"],
                "precio": p["precio"],
                "stock": p["stock"],
                "categoria": p["categoria"],
                "disponible": p["stock"] > 0
            }

    return {
        "encontrado": False,
        "mensaje": f"No se encontró ningún producto con el término '{termino}'. Por favor verifica el nombre o SKU."
    }

async def tool_buscar_por_categoria(categoria: str):
    """Herramienta 2: Lista breve de productos con existencias en una categoría dada."""
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            resp = await client.get(f"{MS_PRODUCTOS_URL}/productos", params={"busqueda": categoria, "limit": 6})
            if resp.status_code == 200:
                prods = resp.json().get("productos", [])
                resultado = [
                    {"id": p["id"], "nombre": p["nombre"], "precio": float(p["precio"]), "stock": int(p["stock"])}
                    for p in prods if int(p.get("stock", 0)) > 0
                ]
                return {"categoria": categoria, "productos": resultado[:5]}
    except Exception as e:
        logger.warning(f"Error buscando por categoría: {e}")

    return {
        "categoria": categoria,
        "productos": [p for p in LOCAL_PRODUCTS_CACHE if p["stock"] > 0][:4]
    }

async def tool_sugerir_venta_cruzada(producto_id: int):
    """Herramienta 3: Sugiere hasta 3 productos complementarios que suelen comprarse juntos."""
    # Matriz conocida de cross-selling basada en reglas de asociación de la tienda
    REGLAS_CROSS_SELLING = {
        20: [ # Café Legal -> Azúcar Morena, Leche Lala
            {"id": 17, "sku": "ABA-017", "nombre": "Azúcar Estándar Morena 1kg", "precio": 33.0, "stock": 65},
            {"id": 181, "sku": "LAC-001", "nombre": "Leche Entera Lala 1L Tetra Brik", "precio": 29.5, "stock": 60}
        ],
        91: [ # Cuaderno Profesional -> Bolígrafo Bic, Marcatextos Sharpie
            {"id": 97, "sku": "PAP-007", "nombre": "Bolígrafo Bic Cristal Punto Mediano Negro 4 pzas", "precio": 24.0, "stock": 65},
            {"id": 101, "sku": "PAP-011", "nombre": "Marcatextos Sharpie Tank Amarillo Fluorescente", "precio": 19.5, "stock": 50}
        ],
        31: [ # Coca-Cola 600ml -> Papas Sabritas, Chocolate Carlos V
            {"id": 151, "sku": "SNK-001", "nombre": "Papas Sabritas Sal 45g", "precio": 22.0, "stock": 75},
            {"id": 169, "sku": "SNK-019", "nombre": "Chocolate Carlos V Nestlé Barra 18g", "precio": 13.0, "stock": 90}
        ],
        61: [ # Detergente Ariel -> Suavizante Suavitel, Cloro Cloralex
            {"id": 64, "sku": "LIM-004", "nombre": "Suavizante de Telas Suavitel Fresca Primavera 1.3L", "precio": 44.0, "stock": 35},
            {"id": 66, "sku": "LIM-006", "nombre": "Cloro Blanqueador Cloralex El Rendidor 950ml", "precio": 19.5, "stock": 70}
        ],
        201: [ # Cable USB C -> Cargador de Pared USB Doble
            {"id": 203, "sku": "ELE-003", "nombre": "Cargador de Pared USB Doble Puerto 2.4A", "precio": 95.0, "stock": 25}
        ]
    }

    sugerencias = REGLAS_CROSS_SELLING.get(int(producto_id), [])
    if not sugerencias:
        # Sugerencias por defecto si el ID no está explícito en la matriz fija
        sugerencias = [
            {"id": 17, "sku": "ABA-017", "nombre": "Azúcar Estándar Morena 1kg", "precio": 33.0, "stock": 65},
            {"id": 31, "sku": "BEB-001", "nombre": "Coca-Cola Original 600ml", "precio": 19.0, "stock": 95}
        ]

    return {
        "producto_origen_id": producto_id,
        "sugerencias_venta_cruzada": sugerencias[:3]
    }
