import os
from datetime import datetime
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from app.services.gemini_service import chat_with_assistant, generate_executive_summary
from app.services.predictive_service import calculate_demand_and_patterns

app = FastAPI(
    title="VendIA - Microservicio de Inteligencia Artificial y Analítica Predictiva",
    description="Agente conversacional de ventas con Google Gemini y Function Calling (CU6) y Agente predictivo de demanda con scikit-learn y reglas de asociación (CU7).",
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

class ChatRequest(BaseModel):
    mensaje: str
    historial: Optional[List[Dict[str, Any]]] = None

# -----------------------------------------------------------------------------
# Health Check Obligatorio (/health)
# -----------------------------------------------------------------------------
@app.get("/health", tags=["Salud"])
async def health_check():
    api_key = os.getenv("GEMINI_API_KEY", "")
    has_gemini = bool(api_key and not api_key.startswith("AIzaSyExample") and len(api_key) > 20)

    return {
        "servicio": "ms-ia",
        "lenguaje": "Python 3 + FastAPI",
        "status": "OK",
        "uptime_segundos": (datetime.now() - start_time).total_seconds(),
        "agentes": {
            "conversacional": {
                "modelo": os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
                "llave_configurada": has_gemini,
                "function_calling": "Habilitado (consultar_disponibilidad, buscar_por_categoria, sugerir_venta_cruzada)"
            },
            "predictivo": {
                "bibliotecas": ["scikit-learn", "pandas", "numpy"],
                "algoritmos": ["Media móvil ponderada", "Regresión de demanda", "Reglas de asociación (Canasta de compras)"]
            }
        }
    }

# -----------------------------------------------------------------------------
# Agente Conversacional (Chatbot para Vendedor) (CU6 / HU-11 / HU-12)
# -----------------------------------------------------------------------------
@app.post("/ia/chat", tags=["Agente Conversacional"])
async def chat_endpoint(request: ChatRequest):
    if not request.mensaje or not request.mensaje.strip():
        raise HTTPException(status_code=400, detail="El mensaje no puede estar vacío")

    try:
        resultado = await chat_with_assistant(request.mensaje, request.historial)
        return resultado
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en el asistente virtual: {str(e)}")

# -----------------------------------------------------------------------------
# Agente Predictivo / Analítico para Administrador (CU7 / HU-13)
# Salida exacta JSON especificada en la Página 9 del Anteproyecto
# -----------------------------------------------------------------------------
@app.get("/ia/prediccion-demanda", tags=["Agente Predictivo"])
async def get_demand_predictions():
    try:
        resultado = await calculate_demand_and_patterns()
        return resultado
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error calculando predicción de demanda: {str(e)}")

# -----------------------------------------------------------------------------
# Resumen Ejecutivo en Lenguaje Natural (CU7 / Sección 5.2)
# -----------------------------------------------------------------------------
@app.get("/ia/resumen-ejecutivo", tags=["Agente Predictivo"])
async def get_executive_summary():
    try:
        demanda = await calculate_demand_and_patterns()
        return await generate_executive_summary(demanda)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generando resumen ejecutivo: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8002"))
    host = os.getenv("HOST", "0.0.0.0")
    print(f"Iniciando ms-ia en http://{host}:{port}")
    uvicorn.run("main:app", host=host, port=port, reload=True)
