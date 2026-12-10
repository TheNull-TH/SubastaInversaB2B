# Sistema de Subastas Inversas B2B

Monorepo para una plataforma de licitaciones empresariales: un solicitante
publica una necesidad y proveedores inscritos compiten con ofertas de precio
progresivamente menor. No es una tienda virtual ni un sistema de comercio
electrónico convencional.

## Arquitectura

- **Frontend:** React, Vite, TypeScript y Tailwind CSS.
- **API:** Hono sobre Cloudflare Workers.
- **Persistencia:** Cloudflare D1.
- **Sala por licitación:** Durable Objects con SQLite y WebSocket Hibernation.
- **Tiempo:** Alarms API para iniciar licitaciones programadas, aplicar
  anti-sniping y cerrar subastas.
- **Estáticos:** `frontend/dist` se sirve desde Workers Static Assets en el mismo
  origen que la API.

La configuración utiliza D1 y Durable Objects; no utiliza R2, Queues,
Vectorize, Firebase, Supabase ni bases de datos externas. Las claves de Stitch y
otros secretos no forman parte del bundle del navegador ni de los archivos
versionados.

## Desarrollo local

Requiere Node.js y npm. Desde PowerShell:

```powershell
npm install
Copy-Item backend\.dev.vars.example backend\.dev.vars
```

Edita `backend\.dev.vars` con un `JWT_SECRET` local aleatorio de al menos 32
bytes y mantén `TURNSTILE_ENABLED=false` para las pruebas locales.

Aplica la migración **solo a D1 local** y arranca el Worker:

```powershell
npm run db:migrate:local
npm run dev:backend
```

En otra terminal, inicia Vite. El proxy `/api` reenvía las peticiones al Worker:

```powershell
npm run dev:frontend
```

Vite queda en `http://localhost:5173` y el Worker en `http://localhost:8787`.
Para probar el bundle integrado con Workers Static Assets, ejecuta primero
`npm run build` y luego abre `http://localhost:8787`.

El registro público crea cuentas `requester` o `supplier`; no existe registro
público de `admin`. El panel de administración solo supervisa las licitaciones
que devuelve la API; no hay endpoints para administrar usuarios o empresas.

## Endpoints implementados

- Autenticación: `POST /api/auth/register`, `POST /api/auth/login` y
  `GET /api/auth/me`.
- Licitaciones: listado, detalle, creación, modificación, cancelación e
  inscripción bajo `/api/auctions`.
- Historial anónimo: `GET /api/auctions/:id/bids`.
- Resultado: `GET /api/auctions/:id/results` (disponible al cerrar).
- Sala en vivo: `GET /api/auctions/:id/ws`; el navegador presenta el JWT mediante
  el subprotocolo WebSocket `auction.v1`. No se envía en la URL.

El servidor es la autoridad para permisos, importes, decrementos, estado,
persistencia de pujas y resultados. El cliente no simula ofertas ni identifica
a proveedores competidores.

## Comprobaciones

```powershell
npm run typecheck
npm test --workspace=backend
npm run build
npm run check:wrangler
```

`npm run build` compila el frontend y luego ejecuta Wrangler con `--dry-run`;
**no despliega**. `backend/wrangler.jsonc` conserva un placeholder para el ID de
D1 remoto, que debe configurarse antes de cualquier despliegue. Las pruebas del
backend usan un D1 simulado y no alteran datos locales.

## Consideraciones pendientes

- Medir PBKDF2 dentro de Workers: las 600.000 iteraciones no han sido verificadas
  contra el límite CPU de Workers Free.
- Para habilitar Turnstile, agregar el widget del lado cliente y configurar sus
  claves únicamente en el entorno correspondiente.
- La clave Stitch previamente compartida en la conversación no está almacenada
  en el repositorio; revócala y rótala si continúa activa.
