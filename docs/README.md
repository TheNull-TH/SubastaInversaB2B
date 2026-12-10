# Propósito y arquitectura objetivo

## Propósito

El Sistema de Subastas Inversas B2B en Tiempo Real es una plataforma de
licitaciones empresariales. Un solicitante publica una necesidad y varios
proveedores compiten por atenderla presentando precios progresivamente menores.
No se plantea como tienda virtual ni como comercio electrónico convencional.

## Arquitectura

- **Cliente web:** React, Vite, TypeScript y Tailwind CSS.
- **API:** Cloudflare Workers con Hono y TypeScript.
- **Estado y coordinación de cada subasta:** Cloudflare Durable Objects con
  SQLite.
- **Actualizaciones en vivo:** WebSockets con la Hibernation API de Durable
  Objects.
- **Temporizadores:** Durable Objects Alarms API.
- **Persistencia relacional:** Cloudflare D1.
- **Diseño de interfaces:** Google Stitch mediante MCP, sin guardar claves API
  en el código de la aplicación.

La implementación deberá mantenerse dentro de los límites del plan gratuito de
Cloudflare y no depender de R2, Queues, Vectorize, Firebase, Supabase ni bases de
datos externas.

## Estado de esta fase

Este repositorio solo contiene el esqueleto inicial de los workspaces y la
configuración de desarrollo. No incluye bindings de D1 o Durable Objects,
almacenamiento, autenticación, reglas de licitación, pujas o WebSockets. Estas
funcionalidades quedan fuera de la fase de inicialización.
