import os
import httpx
import logging

logger = logging.getLogger("ms-reportes.weather")

WMO_WEATHER_CODES = {
    0: ("Despejado", "☀️"),
    1: ("Mayormente despejado", "🌤️"),
    2: ("Parcialmente nublado", "⛅"),
    3: ("Nublado", "☁️"),
    45: ("Niebla", "🌫️"),
    48: ("Niebla con escarcha", "🌫️"),
    51: ("Llovizna ligera", "🌦️"),
    53: ("Llovizna moderada", "🌦️"),
    55: ("Llovizna densa", "🌧️"),
    61: ("Lluvia ligera", "🌧️"),
    63: ("Lluvia moderada", "🌧️"),
    65: ("Lluvia fuerte", "⛈️"),
    80: ("Chubascos ligeros", "🌦️"),
    81: ("Chubascos moderados", "🌧️"),
    82: ("Chubascos violentos", "⛈️"),
    95: ("Tormenta eléctrica", "🌩️")
}

FALLBACK_WEATHER = {
    "temperatura": 21.5,
    "sensacion_termica": 21.0,
    "humedad": 45,
    "precipitacion": 0.0,
    "viento_kmh": 12.4,
    "codigo_wmo": 1,
    "descripcion": "Mayormente despejado",
    "icono": "🌤️",
    "ciudad": "Pachuca de Soto, Hidalgo",
    "sucursal": "Sucursal Central UPP",
    "fuente": "Open-Meteo Cache / Respaldo"
}

async def get_current_weather():
    lat = float(os.getenv("STORE_LATITUDE", "20.10"))
    lon = float(os.getenv("STORE_LONGITUDE", "-98.75"))
    base_url = os.getenv("OPEN_METEO_API_URL", "https://api.open-meteo.com/v1/forecast")

    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            resp = await client.get(
                base_url,
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",
                    "timezone": "America/Mexico_City"
                }
            )
            if resp.status_code == 200:
                data = resp.json()
                current = data.get("current", {})
                w_code = current.get("weather_code", 0)
                desc, icon = WMO_WEATHER_CODES.get(w_code, ("Tiempo variable", "🌤️"))
                return {
                    "temperatura": current.get("temperature_2m", 21.0),
                    "sensacion_termica": current.get("apparent_temperature", 21.0),
                    "humedad": current.get("relative_humidity_2m", 50),
                    "precipitacion": current.get("precipitation", 0.0),
                    "viento_kmh": current.get("wind_speed_10m", 10.0),
                    "codigo_wmo": w_code,
                    "descripcion": desc,
                    "icono": icon,
                    "ciudad": "Pachuca de Soto, Hidalgo",
                    "sucursal": os.getenv("STORE_NAME", "VendIA Sucursal Central Pachuca"),
                    "fuente": "Open-Meteo API en Vivo"
                }
    except Exception as e:
        logger.warning(f"No se pudo consultar Open-Meteo ({str(e)}), utilizando valores de respaldo.")

    return FALLBACK_WEATHER
