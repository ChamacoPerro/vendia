const axios = require('axios');

// Valores de respaldo por si el servicio externo no responde o no hay internet
const FALLBACK_RATES = {
  base: 'MXN',
  date: new Date().toISOString().split('T')[0],
  rates: {
    USD: 0.052, // 1 MXN = ~0.052 USD (~19.23 MXN/USD)
    EUR: 0.048  // 1 MXN = ~0.048 EUR (~20.83 MXN/EUR)
  },
  fuente: 'Respaldo local VendIA (Fallback)'
};

let cachedRates = { ...FALLBACK_RATES };
let lastFetchTime = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hora de caché

/**
 * Consulta la API pública Frankfurter para conversión de divisas en tiempo real
 * Documentado en Sección 3.5 del anteproyecto VendIA
 */
async function getExchangeRates() {
  const now = Date.now();
  if (now - lastFetchTime < CACHE_TTL_MS && cachedRates) {
    return cachedRates;
  }

  const url = process.env.FRANKFURTER_API_URL || 'https://api.frankfurter.app/latest';
  try {
    const response = await axios.get(url, {
      params: { from: 'MXN', to: 'USD,EUR' },
      timeout: 3000
    });

    if (response.data && response.data.rates) {
      cachedRates = {
        base: response.data.base || 'MXN',
        date: response.data.date,
        rates: response.data.rates,
        fuente: 'Frankfurter Public API (Live)'
      };
      lastFetchTime = now;
      return cachedRates;
    }
  } catch (err) {
    console.warn(`[ms-ventas] No se pudo conectar a Frankfurter API (${err.message}). Usando tasas de respaldo.`);
  }

  return FALLBACK_RATES;
}

module.exports = {
  getExchangeRates
};
