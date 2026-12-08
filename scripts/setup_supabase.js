const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const password = process.argv[2] || 'U9CXUD7NCCizDGk6';
const projectRef = 'hxupriixrfikmkawusjn';

// Probar primero conexión directa y luego pooler
const connectionCandidates = [
  `postgresql://postgres:${password}@db.${projectRef}.supabase.co:5432/postgres`,
  `postgresql://postgres.${projectRef}:${password}@aws-0-us-east-1.pooler.supabase.com:6543/postgres`,
  `postgresql://postgres.${projectRef}:${password}@aws-0-us-east-2.pooler.supabase.com:6543/postgres`,
  `postgresql://postgres.${projectRef}:${password}@aws-0-us-west-1.pooler.supabase.com:6543/postgres`,
  `postgresql://postgres.${projectRef}:${password}@aws-0-sa-east-1.pooler.supabase.com:6543/postgres`
];

async function run() {
  console.log('Intentando conectar con Supabase project:', projectRef);
  let workingUrl = null;
  let client = null;

  for (const url of connectionCandidates) {
    const masked = url.replace(password, '******');
    console.log(`Probando conexión: ${masked}`);
    const c = new Client({
      connectionString: url,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 5000
    });
    try {
      await c.connect();
      const res = await c.query('SELECT NOW()');
      console.log('¡Conexión exitosa a Supabase!', res.rows[0].now);
      workingUrl = url;
      client = c;
      break;
    } catch (err) {
      console.log(`Fallo con ${masked}: ${err.message}`);
      try { await c.end(); } catch (e) {}
    }
  }

  if (!workingUrl || !client) {
    console.error('No se pudo conectar a Supabase con los endpoints estándar. Por favor verifica la cadena completa.');
    process.exit(1);
  }

  try {
    // 1. Ejecutar Schema
    console.log('Ejecutando schema.sql en Supabase...');
    const schemaSql = fs.readFileSync(path.join(__dirname, '../database/postgresql/schema.sql'), 'utf-8');
    await client.query(schemaSql);
    console.log('✅ schema.sql ejecutado con éxito.');

    // 2. Ejecutar Seed de 215 productos
    console.log('Insertando catálogo de 215 productos reales (seed_200_productos.sql)...');
    const seedSql = fs.readFileSync(path.join(__dirname, '../database/postgresql/seed_200_productos.sql'), 'utf-8');
    await client.query(seedSql);
    console.log('✅ Catálogo de 215 productos cargado con éxito en Supabase.');

    // 3. Verificar conteo
    const countRes = await client.query('SELECT COUNT(*) FROM productos');
    console.log(`🎉 Total de productos en la base de datos de Supabase: ${countRes.rows[0].count}`);

    // 4. Actualizar .env de ms-productos
    const envPath = path.join(__dirname, '../backend/ms-productos/.env');
    const envContent = `PORT=3002\nNODE_ENV=development\nDATABASE_URL=${workingUrl}\nUSE_FALLBACK_IF_DISCONNECTED=true\n`;
    fs.writeFileSync(envPath, envContent, 'utf-8');
    console.log('✅ Archivo backend/ms-productos/.env actualizado con la conexión a Supabase.');

    await client.end();
  } catch (e) {
    console.error('Error aplicando scripts en Supabase:', e.message);
    try { await client.end(); } catch (err) {}
    process.exit(1);
  }
}

run();
