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
- Consulta de licitaciones ganadas para proveedores; el backend filtra por la
  empresa de la sesión autenticada y no acepta un identificador de empresa del
  cliente.
- WebSocket para estado actual, ofertas aceptadas/rechazadas, extensión y
  cierre.
- El rol `admin` puede supervisar licitaciones; todavía no existen operaciones
  de administración de usuarios o empresas.

El frontend consume estos contratos. No genera ofertas, ganadores ni ahorros de
demostración. El backend sigue siendo la autoridad para validación, permisos y
estado persistido.

## Diseño y seguridad

Las contraseñas se almacenan con PBKDF2-HMAC-SHA-256, sal aleatoria de 16
bytes, resultado de 256 bits y 5.000 iteraciones. El número de iteraciones se
incluye en cada hash para que la verificación use sus parámetros almacenados;
se aceptan como máximo 10.000 al verificar para acotar CPU. En Workers Free,
el login con 5.000 iteraciones midió 4 ms y las pruebas de registro entre 3 y
22 ms. Una invocación superó el límite nominal de 10 ms, aunque completó
correctamente; la flexibilidad de Workers para excesos ocasionales no
garantiza que no ocurran errores bajo carga. Ensayos previos con 20.000 y
10.000 también superaron o rozaron ese límite. Esta configuración es solo
para la demostración académica con datos ficticios; no es apropiada para un
servicio comercial ni para credenciales sensibles.

La paleta y algunos elementos visuales conservan referencias del trabajo
inspirado en Stitch. No hay un paquete exportado de Stitch ni una clave API
incorporada al cliente. Los secretos locales se proporcionan en archivos
ignorados como `backend/.dev.vars`; nunca se usan variables `VITE_` para
secretos.

La configuración evita R2, Queues y Vectorize. `backend/wrangler.jsonc` apunta
a la base D1 remota configurada; el comando de desarrollo aplica migraciones
solo a la base local. Turnstile se conserva como protección opcional y está
desactivado actualmente en producción mediante `TURNSTILE_ENABLED=false`. Si
se habilita, `TURNSTILE_SECRET_KEY` debe configurarse como secreto de Wrangler
y `VITE_TURNSTILE_SITE_KEY` como clave pública de frontend; nunca colocar
secretos del backend en variables `VITE_`. `JWT_SECRET` siempre se configura
como secreto de Wrangler.
