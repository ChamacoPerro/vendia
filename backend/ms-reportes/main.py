import os
from datetime import datetime
from fastapi import FastAPI, Query, Response, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from app.services.weather_service import get_current_weather
from app.services.data_service import fetch_sales_data, fetch_products_summary
from app.services.pdf_service import generate_sales_pdf
from app.services.excel_service import generate_sales_excel

app = FastAPI(
    title="VendIA - Microservicio de Reportes y Analítica",
    description="Generador de reportes profesionales en PDF (ReportLab) con diseño institucional y Excel (openpyxl). Integración con servicio REST de clima Open-Meteo.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

start_time = datetime.now()

# -----------------------------------------------------------------------------
# Health Check Obligatorio (/health)
# -----------------------------------------------------------------------------
@app.get("/health", tags=["Salud"])
async def health_check():
    weather = await get_current_weather()
    return {
        "servicio": "ms-reportes",
        "lenguaje": "Python 3 + FastAPI",
        "status": "OK",
        "uptime_segundos": (datetime.now() - start_time).total_seconds(),
        "reportes": {
            "motor_pdf": "ReportLab 4.x",
            "motor_excel": "openpyxl 3.x"
        },
        "servicio_externo": {
            "nombre": "Open-Meteo (Clima)",
            "estado": "Conectado" if weather.get("fuente") != "Respaldo" else "Modo Respaldo",
            "datos_recientes": weather
        }
    }

# -----------------------------------------------------------------------------
# Descarga de Reporte PDF (CU5 / HU-10)
# -----------------------------------------------------------------------------
@app.get("/reportes/ventas/pdf", tags=["Reportes"])
async def download_pdf(vendedor_id: str = Query(None, description="Filtrar por vendedor específico")):
    try:
        ventas = await fetch_sales_data(vendedor_id=vendedor_id)
        clima = await get_current_weather()
        pdf_bytes = generate_sales_pdf(ventas, clima_info=clima)

        filename = f"reporte_ventas_vendia_{datetime.now().strftime('%Y%m%d_%H%M')}.pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generando reporte PDF: {str(e)}")

# -----------------------------------------------------------------------------
# Descarga de Reporte Excel (CU5 / HU-10)
# -----------------------------------------------------------------------------
@app.get("/reportes/ventas/excel", tags=["Reportes"])
async def download_excel(vendedor_id: str = Query(None, description="Filtrar por vendedor específico")):
    try:
        ventas = await fetch_sales_data(vendedor_id=vendedor_id)
        productos = await fetch_products_summary()
        excel_bytes = generate_sales_excel(ventas, productos)

        filename = f"reporte_ventas_vendia_{datetime.now().strftime('%Y%m%d_%H%M')}.xlsx"
        return Response(
            content=excel_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generando reporte Excel: {str(e)}")

# -----------------------------------------------------------------------------
# Reporte Analítico en JSON (para dashboards web y móviles)
# -----------------------------------------------------------------------------
@app.get("/reportes/analitico", tags=["Analítica"])
async def get_analytical_report():
    try:
        ventas = await fetch_sales_data(limit=500)
        productos = await fetch_products_summary()
        clima = await get_current_weather()

        total_ventas_mxn = sum(float(v.get("total", 0)) for v in ventas)
        total_ventas_usd = sum(float(v.get("totalUSD", 0)) for v in ventas)
        transacciones = len(ventas)
        ticket_promedio = total_ventas_mxn / transacciones if transacciones > 0 else 0

        # Ventas agrupadas por vendedor
        por_vendedor = {}
        for v in ventas:
            nom = v.get("vendedorNombre", "Otros")
            por_vendedor[nom] = por_vendedor.get(nom, 0.0) + float(v.get("total", 0))

        # Productos más vendidos
        ranking_productos = {}
        for v in ventas:
            for it in v.get("items", []):
                p_nom = it.get("nombre", "Producto")
                cant = int(it.get("cantidad", 1))
                subt = float(it.get("subtotal", it.get("precioUnitario", 0) * cant))
                if p_nom not in ranking_productos:
                    ranking_productos[p_nom] = {"cantidad": 0, "ingresos": 0.0}
                ranking_productos[p_nom]["cantidad"] += cant
                ranking_productos[p_nom]["ingresos"] += subt

        top_productos = sorted(
            [{"nombre": k, **v} for k, v in ranking_productos.items()],
            key=lambda x: x["cantidad"],
            reverse=True
        )[:8]

        return {
            "resumen": {
                "totalVentasMXN": round(total_ventas_mxn, 2),
                "totalVentasUSD": round(total_ventas_usd, 2),
                "numeroTransacciones": transacciones,
                "ticketPromedioMXN": round(ticket_promedio, 2)
            },
            "ventasPorVendedor": por_vendedor,
            "topProductosMasVendidos": top_productos,
            "climaSucursal": clima,
            "generadoEn": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al calcular analítica: {str(e)}")

# -----------------------------------------------------------------------------
# Consulta de Clima en tiempo real (Open-Meteo) (CU5 / HU-14)
# -----------------------------------------------------------------------------
@app.get("/reportes/clima", tags=["Servicios REST Externos"])
async def get_weather():
    return await get_current_weather()

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8001"))
    host = os.getenv("HOST", "0.0.0.0")
    print(f"Iniciando ms-reportes en http://{host}:{port}")
    uvicorn.run("main:app", host=host, port=port, reload=True)
