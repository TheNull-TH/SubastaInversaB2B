/// <reference types="@cloudflare/workers-types" />

import type { AuthenticatedUser } from "./auth.types";

export type Env = {
  Bindings: {
    DB: D1Database;
    AUCTION_ROOM: DurableObjectNamespace;
    ASSETS: Fetcher;
    JWT_SECRET: string;
    JWT_ISSUER: string;
    JWT_AUDIENCE: string;
    TURNSTILE_ENABLED: string;
    TURNSTILE_SECRET_KEY?: string;
  };
  Variables: {
    authenticatedUser: AuthenticatedUser;
  };
};
