# Propósito y arquitectura

## Propósito

El Sistema de Subastas Inversas B2B en Tiempo Real es una plataforma de
licitaciones empresariales. Un solicitante publica una necesidad y proveedores
inscritos compiten presentando ofertas progresivamente menores. La plataforma
no funciona como una tienda virtual.

## Componentes

- **Frontend:** React, Vite, TypeScript y Tailwind CSS.
- **API:** Hono y TypeScript sobre Cloudflare Workers.
- **Persistencia de negocio:** D1, con migración inicial en
  `backend/migrations/0001_initial_schema.sql`.
- **Motor de cada sala:** Durable Object `AuctionRoom` con SQLite.
- **Tiempo real:** WebSocket Hibernation API. La identidad del proveedor se
  valida en backend; los mensajes públicos usan números anónimos.
- **Temporizadores:** Durable Objects Alarms API. Las salas programadas se
  activan al inicio, las pujas válidas pueden extender el cierre 15 segundos y
  el cierre registra de forma idempotente el resultado en D1.
- **Estáticos:** Workers Static Assets sirve `frontend/dist` y las rutas `/api`
  permanecen bajo el mismo origen.

## Contratos disponibles

- Autenticación: registro, login y perfil.
- Licitaciones: listado, detalle, crear, modificar, cancelar e inscripción.
- Historial anónimo por licitación y consulta de resultados después del cierre.
- WebSocket para estado actual, ofertas aceptadas/rechazadas, extensión y
  cierre.
- El rol `admin` puede supervisar licitaciones; todavía no existen operaciones
  de administración de usuarios o empresas.

El frontend consume estos contratos. No genera ofertas, ganadores ni ahorros de
demostración. El backend sigue siendo la autoridad para validación, permisos y
estado persistido.

## Diseño y seguridad

La paleta y algunos elementos visuales conservan referencias del trabajo
inspirado en Stitch. No hay un paquete exportado de Stitch ni una clave API
incorporada al cliente. Los secretos locales se proporcionan en archivos
ignorados como `backend/.dev.vars`; nunca se usan variables `VITE_` para
secretos.

La configuración evita R2, Queues y Vectorize. El ID D1 remoto sigue siendo un
placeholder y debe reemplazarse antes de desplegar; los comandos documentados
para desarrollo no realizan despliegues.
