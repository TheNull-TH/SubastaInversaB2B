export const API_CONFIG = {
  systemName: "Sistema de Subastas Inversas B2B en Tiempo Real",
  serviceName: "subastas-inversas-api",
  version: "1.0.0",
  apiVersion: "v1",
  description:
    "API inicial para una plataforma de licitaciones empresariales inversas en tiempo real.",
  welcomeMessage: "Bienvenido a la API de Subastas Inversas B2B",
  developmentStatus: "Desarrollo inicial",
} as const;

export const CORS_ALLOWED_ORIGINS = ["http://localhost:5173"];

export const CORS_ALLOWED_METHODS = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
];

export const CORS_ALLOWED_HEADERS = ["Content-Type", "Authorization"];
