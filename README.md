# VendIA: Sistema de Gestión de Ventas Multiplataforma con SOA, Nube e Inteligencia Artificial

[![Materia](https://img.shields.io/badge/Materia-AWOS-blue.svg)](https://www.upp.edu.mx/)
[![Institución](https://img.shields.io/badge/Universidad-Politécnica%20de%20Pachuca-1E3A8A.svg)](https://www.upp.edu.mx/)
[![Backend 1](https://img.shields.io/badge/Backend%201-Node.js%20%2B%20Express-green.svg)](https://nodejs.org/)
[![Backend 2](https://img.shields.io/badge/Backend%202-Python%20%2B%20FastAPI-0D9488.svg)](https://fastapi.tiangolo.com/)
[![Web](https://img.shields.io/badge/Frontend%20Web-React%20%2B%20Tailwind-61DAFB.svg)](https://react.dev/)
[![Móvil](https://img.shields.io/badge/Frontend%20Móvil-Flutter%20%28Android%29-02569B.svg)](https://flutter.dev/)
[![IA](https://img.shields.io/badge/IA-Google%20Gemini%20%2B%20scikit--learn-orange.svg)](https://aistudio.google.com/)

> **Proyecto Académico de Arquitectura Web Orientada a Servicios (AWOS)**  
> **Alumno:** Kenneth Morán Gómez  
> **Fecha:** Noviembre de 2026  
> **Universidad Politécnica de Pachuca (UPP)** · Ingeniería en Software  

---

## 1. Resumen y Objetivos del Sistema

Las pequeñas y medianas tiendas suelen llevar su inventario y sus ventas en hojas de cálculo o cuadernos, lo que genera errores de existencias, ventas sin respaldo y compras basadas en intuición.

**VendIA** resuelve esta problemática mediante un sistema empresarial de ventas desplegado en la nube con:
1. **Arquitectura Orientada a Servicios (SOA / Microservicios)** heterogénea (Node.js/Express y Python/FastAPI).
2. **Bases de datos en la nube**: Base relacional normalizada en 3FN (**PostgreSQL en Supabase**) con control estricto de inventario y catálogo inicial de más de **200 productos reales**, y base documental (**MongoDB Atlas**) para usuarios, roles y transacciones de venta.
3. **Consumo de Servicios REST Externos**:
   - **Open-Meteo**: Clima en tiempo real para relacionarlo con la afluencia y demanda.
   - **Frankfurter API**: Conversión de divisas en vivo (MXN a USD y EUR).
   - **Google Gemini API**: Inteligencia artificial generativa con *Function Calling*.
4. **Agentes de Inteligencia Artificial**:
   - **Asistente Virtual (Vendedor)**: Consulta existencias, precios y sugiere ventas cruzadas (*cross-selling*) en lenguaje natural.
   - **Agente Predictivo (Administrador)**: Proyección de demanda a 4 semanas con `scikit-learn`/`pandas`, alertas automáticas de reabastecimiento y minería de patrones de compra conjunta (*Market Basket Analysis*).
5. **Clientes Multiplataforma**: Cliente Web moderno (**React + Vite + Tailwind CSS**) y Cliente Móvil (**Flutter para Android**).
6. **Reportes Profesionales**: Descarga directa de reportes ejecutivos en **PDF** (con membrete institucional generado por ReportLab) y **Excel** (.xlsx multihoja con openpyxl).

---

## 2. Arquitectura SOA del Sistema

```
                        +----------------------------+
                        |  CLIENTE WEB (React/Vite)  |
                        | CLIENTE MÓVIL (Flutter App)|
                        +--------------+-------------+
                                       |
                                HTTPS / JSON (JWT)
                                       v
        +-------------------------------------------------------------+
        |                 API GATEWAY (Node.js / Express)             |
        |    Puerto 3000 · JWT Validation · RBAC Roles · Rate Limit   |
        +------------------------------+------------------------------+
                                       |
         +-----------------+-----------+-----------+------------------+
         |                 |                       |                  |
         v                 v                       v                  v
+-----------------+ +-----------------+ +--------------------+ +--------------------+
|   ms-usuarios   | |  ms-productos   | |     ms-ventas      | |    ms-reportes     | |       ms-ia        |
| Node.js/Express | | Node.js/Express | |  Node.js/Express   | |   Python/FastAPI   | |   Python/FastAPI   |
|   Puerto 3001   | |   Puerto 3002   | |    Puerto 3003     | |    Puerto 8001     | |    Puerto 8002     |
+--------+--------+ +--------+--------+ +---------+----------+ +---------+----------+ +---------+----------+
         |                   |                    |                      |                      |
         v                   v                    v                      v                      v
  MongoDB Atlas        Supabase PG          MongoDB Atlas         Open-Meteo REST        Google Gemini API
 (Usuarios y Roles) (215+ Productos)      (Historial Ventas)     (Clima Sucursal)     (LLM Function Calling)
```

---

## 3. Matriz de Permisos por Rol (RBAC)

El API Gateway valida el token JWT emitido al iniciar sesión y aplica la autorización estricta en cada endpoint:

| Funcionalidad | Administrador | Vendedor | Consultor |
| :--- | :---: | :---: | :---: |
| **Gestionar usuarios y roles** | **Sí** | ❌ (403 Forbidden) | ❌ (403 Forbidden) |
| **CRUD de productos (Crear/Editar/Eliminar)** | **Sí** | ❌ Solo consulta | ❌ Solo consulta |
| **Consultar catálogo de existencias** | **Sí** | **Sí** | **Sí** |
| **Registrar ventas con descuento de inventario** | **Sí** | **Sí** | ❌ (403 Forbidden) |
| **Reportes avanzados y analítica** | **Sí** | Solo sus ventas | **Sí** |
| **Asistente virtual conversacional (IA)** | **Sí** | **Sí** | ❌ |
| **Recomendaciones predictivas de demanda** | **Sí** | ❌ | **Sí (Lectura)** |

---

## 4. Cuentas de Acceso Rápido para Pruebas

El sistema cuenta con 3 usuarios preconfigurados con contraseñas encriptadas con `bcrypt`:

| Rol | Correo Electrónico | Contraseña | Perfil y Acceso |
| :--- | :--- | :--- | :--- |
| **Administrador** | `admin@vendia.mx` | `Admin123!` | Control total, catálogo, usuarios, reportes e IA predictiva |
| **Vendedor** | `vendedor@vendia.mx` | `Vendedor123!` | Punto de venta (POS), cobro, existencias y asistente virtual |
| **Consultor** | `consultor@vendia.mx` | `Consultor123!` | Solo lectura de catálogo, reportes analíticos y predicciones |

---

## 5. Configuración de Servicios Externos (Paso a Paso)

VendIA cuenta con un **Modo Dual Resiliente**: Si no configuras las bases de datos externas de inmediato, el sistema funciona al 100% en modo local de prueba. Sin embargo, para la entrega y defensa con la docente, puedes conectar las plataformas en la nube fácilmente:

### A. Base de Datos Relacional: PostgreSQL en Supabase
1. Ingresa a [https://supabase.com/](https://supabase.com/) y crea un proyecto gratuito.
2. Ve a **SQL Editor** en el panel lateral de Supabase.
3. Copia y pega el contenido del archivo `database/postgresql/schema.sql` y presiona **Run**.
4. Copia y pega el contenido de `database/postgresql/seed_200_productos.sql` y presiona **Run**. (Se insertarán 215 productos reales, categorías y proveedores normalizados).
5. Ve a **Project Settings > Database** y copia tu cadena de conexión `URI`.
6. Pégala en `backend/ms-productos/.env`:
   ```env
   DATABASE_URL=postgresql://postgres:[TU_PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres
   ```

### B. Base de Datos NoSQL: MongoDB Atlas
1. Ingresa a [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) y crea un clúster gratuito M0.
2. En **Database Access**, crea un usuario con usuario y contraseña (ej: `vendia_user`).
3. En **Network Access**, agrega la IP `0.0.0.0/0` (permitir acceso desde cualquier lugar).
4. Copia la cadena de conexión estándar:
   ```env
   MONGODB_URI=mongodb+srv://vendia_user:[TU_PASSWORD]@cluster0.xxxxx.mongodb.net/vendia_db?retryWrites=true&w=majority
   ```
5. Colócala en `backend/ms-usuarios/.env` y `backend/ms-ventas/.env`.

### C. Google Gemini API (Asistente Virtual)
1. Obtén tu clave gratuita en [Google AI Studio](https://aistudio.google.com/).
2. Colócala en `backend/ms-ia/.env`:
   ```env
   GEMINI_API_KEY=AIzaSy...
   ```

---

## 6. Guía de Ejecución Local Rápida

### Opción 1: Ejecutar Todo el Ecosistema en Node
Desde la raíz del proyecto `vendia/`:

```bash
# 1. Instalar dependencias del workspace
npm install

# 2. Iniciar todos los microservicios simultáneamente
node scripts/start-all.js
```

### Opción 2: Ejecutar el Frontend Web
En otra terminal:

```bash
cd frontend/client-web
npm install
npm run dev
```
Abre tu navegador en: [http://localhost:5173](http://localhost:5173)

### Opción 3: Ejecutar la Suite de Pruebas de Calidad
En otra terminal:

```bash
node scripts/test-all.js
```
El script ejecutará automáticamente 15 pruebas de extremo a extremo que validan:
- Autenticación JWT y bloqueo por rol (403)
- Consulta del catálogo de más de 200 productos
- Descuento atómico de existencias y rechazo de compras sin stock
- Patrón de compensación (Saga Rollback)
- Consumo de divisas (Frankfurter) y clima (Open-Meteo)
- Respuestas del Asistente Virtual y proyecciones de demanda

---

## 7. Despliegue en la Nube (Producción)

### A. Microservicios en Render (Web Services)
El proyecto incluye un archivo `render.yaml` (Blueprint) listo para automatizar el despliegue de los 6 servicios en Render:
1. Sube tu repositorio a GitHub.
2. En [Render.com](https://render.com/), crea un **New Blueprint Instance** y conecta el repositorio.
3. Asigna las variables secretas (`DATABASE_URL`, `MONGODB_URI`, `GEMINI_API_KEY`).

### B. Cliente Web en Vercel
1. Conecta el subdirectorio `frontend/client-web` en [Vercel](https://vercel.com/).
2. Configura el Framework Preset como **Vite**.
3. Despliega con un clic.

---

## 8. Estructura del Repositorio

```
vendia/
├── backend/
│   ├── api-gateway/         # Entrada única, JWT, RBAC, Rate Limit (Puerto 3000)
│   ├── ms-usuarios/         # Usuarios, roles, baja lógica (MongoDB Atlas - Puerto 3001)
│   ├── ms-productos/        # Catálogo 3FN, descuento atómico (Supabase PG - Puerto 3002)
│   ├── ms-ventas/           # Ventas, compensación, divisas (MongoDB Atlas - Puerto 3003)
│   ├── ms-reportes/         # Reportes PDF/Excel, clima Open-Meteo (FastAPI - Puerto 8001)
│   └── ms-ia/               # Asistente virtual Gemini & Predictivo demanda (Puerto 8002)
├── frontend/
│   ├── client-web/          # React + Vite + Tailwind CSS + Carrito POS + Chat IA
│   └── client-mobile/       # Flutter (Android) App completa con servicios y modelos
├── database/
│   ├── postgresql/          # DDL schema.sql y seed_200_productos.sql
│   └── mongodb/             # Esquemas y datos de prueba para Atlas
├── scripts/
│   ├── start-all.js         # Orquestador concurrente local
│   └── test-all.js          # Suite de verificación integral de criterios de aceptación
├── docker-compose.yml       # Orquestación con contenedores Docker
├── render.yaml              # Configuración Infrastructure-as-Code para Render
└── README.md                # Documentación oficial del anteproyecto
```
