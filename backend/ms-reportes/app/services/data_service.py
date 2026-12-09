import os
import json
import httpx
import logging

logger = logging.getLogger("ms-reportes.data")

def _norm_url(raw: str, default: str) -> str:
    val = (raw or default).strip().rstrip("/")
    if val.startswith(("http://", "https://")):
        return val
    host_only = val.split(":")[0]
    return f"https://{val}" if "." in host_only else f"https://{host_only}.onrender.com"

MS_VENTAS_URL = _norm_url(os.getenv("MS_VENTAS_URL", ""), "http://localhost:3003")
MS_PRODUCTOS_URL = _norm_url(os.getenv("MS_PRODUCTOS_URL", ""), "http://localhost:3002")

async def fetch_sales_data(vendedor_id=None, limit=100):
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            params = {"limit": limit}
            if vendedor_id:
                params["vendedorId"] = vendedor_id
            resp = await client.get(f"{MS_VENTAS_URL}/ventas", params=params)
            if resp.status_code == 200:
                data = resp.json()
                return data.get("ventas", [])
    except Exception as e:
        logger.warning(f"Error consultando ms-ventas ({str(e)}), utilizando ventas en memoria...")

    # Respaldo en memoria local si ms-ventas no está disponible
    return [
        {
            "folio": "V-000101",
            "vendedorNombre": "Ana López",
            "fecha": "2026-11-01T10:15:00Z",
            "total": 177.00,
            "totalUSD": 9.20,
            "items": [{"nombre": "Café Legal 400g", "cantidad": 2}, {"nombre": "Azúcar Morena 1kg", "cantidad": 1}]
        },
        {
            "folio": "V-000102",
            "vendedorNombre": "Ana López",
            "fecha": "2026-11-02T11:40:00Z",
            "total": 141.00,
            "totalUSD": 7.33,
            "items": [{"nombre": "Cuaderno Profesional", "cantidad": 3}, {"nombre": "Bolígrafo Bic", "cantidad": 1}]
        },
        {
            "folio": "V-000103",
            "vendedorNombre": "Ana López",
            "fecha": "2026-11-03T14:20:00Z",
            "total": 82.00,
            "totalUSD": 4.26,
            "items": [{"nombre": "Coca-Cola 600ml", "cantidad": 2}, {"nombre": "Papas Sabritas", "cantidad": 2}]
        },
        {
            "folio": "V-000104",
            "vendedorNombre": "Kenneth Morán Gómez",
            "fecha": "2026-11-04T16:05:00Z",
            "total": 131.00,
            "totalUSD": 6.81,
            "items": [{"nombre": "Detergente Ariel 1kg", "cantidad": 1}, {"nombre": "Cloro Cloralex", "cantidad": 2}]
        },
        {
            "folio": "V-000105",
            "vendedorNombre": "Ana López",
            "fecha": "2026-11-05T09:10:00Z",
            "total": 164.00,
            "totalUSD": 8.53,
            "items": [{"nombre": "Café Legal 400g", "cantidad": 1}, {"nombre": "Leche Lala 1L", "cantidad": 2}]
        }
    ]

async def fetch_products_summary():
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(f"{MS_PRODUCTOS_URL}/productos", params={"limit": 100})
            if resp.status_code == 200:
                data = resp.json()
                return data.get("productos", [])
    except Exception as e:
        logger.warning(f"Error consultando ms-productos ({str(e)}), utilizando catálogo básico")
    return []
