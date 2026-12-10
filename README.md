# Subastas Inversas B2B

Monorepo inicial para una plataforma de licitaciones empresariales inversas en
tiempo real. Un solicitante podrá publicar una necesidad y varios proveedores
competirán presentando ofertas de precio progresivamente menor. No es una tienda
virtual ni un sistema de comercio electrónico convencional.

## Arquitectura objetivo

- **Backend:** Cloudflare Workers, Hono y TypeScript.
- **Motor de subastas:** Cloudflare Durable Objects con SQLite.
- **Tiempo real y temporizadores:** WebSockets con Hibernation API y Durable
  Objects Alarms API.
- **Persistencia general:** Cloudflare D1.
- **Frontend:** React, Vite, TypeScript y Tailwind CSS.
- **Diseño asistido:** Google Stitch mediante MCP.

Esta fase solo prepara la estructura y las herramientas. No configura bases de
datos o bindings, ni implementa autenticación, licitaciones, pujas o WebSockets.
La arquitectura prevista está descrita en [docs/README.md](./docs/README.md).

## Requisitos

- Node.js compatible con las versiones instaladas (Node.js 24 recomendado).
- npm 10 o superior.

## Inicio rápido

```bash
npm install
npm run dev          # Frontend Vite
npm run dev:backend  # Worker local
```

## Comprobaciones

```bash
npm run typecheck
npm run build
npm run check:wrangler
```

La comprobación de Wrangler construye el Worker en modo `--dry-run`; no despliega
ningún servicio.
