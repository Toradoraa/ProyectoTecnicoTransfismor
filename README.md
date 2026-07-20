# TRANSFISMOR S.A. - Sistema Web de Gestión de Inventarios

Proyecto técnico académico para la gestión de bodega de repuestos pesados en TRANSFISMOR S.A.

## Alcance funcional

El sistema se enfoca únicamente en el proceso operativo de bodega:

- Inicio de sesión por perfiles de usuario.
- Gestión de repuestos y stock mínimo.
- Registro de entradas internas de stock.
- Registro de salidas de repuestos asociadas a placas de cabezales.
- Gestión de cabezales de transporte pesado.
- Historial de entradas y salidas.
- Reportes de consumo.
- Persistencia en Supabase/PostgreSQL con respaldo local para pruebas.

No incluye módulos de proveedores, órdenes de compra, facturación, contabilidad, GPS, IoT ni inteligencia artificial.

## Tecnologías utilizadas

- Frontend: React, TypeScript y Vite.
- Backend: Node.js, Express y TypeScript.
- Base de datos: Supabase/PostgreSQL.
- Visualización: Recharts.
- Iconografía: Lucide React.

## Ejecución local

1. Instalar dependencias:

```bash
npm install
```

2. Configurar el archivo `.env` con las credenciales de Supabase si se desea usar base de datos en la nube:

```env
SUPABASE_URL=https://mxuzhorolupceejeezuu.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_secret_lmnkms39vRb6Npkqf9zUVg_QxFLFWTw
```

3. Ejecutar el servidor de desarrollo:

```bash
npm run dev
```

El sistema se ejecuta en:

```text
http://localhost:3000
```

Si no existen credenciales de Supabase, el sistema utiliza `db-state.json` como respaldo local para pruebas académicas.
