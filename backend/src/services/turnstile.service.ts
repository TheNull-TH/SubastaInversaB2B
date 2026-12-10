import { AuthConfigurationError } from "./auth.errors.ts";
import type { Env } from "../types/env";

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export async function verifyTurnstile(
  token: string | null,
  environment: Env["Bindings"],
): Promise<boolean> {
  if (environment.TURNSTILE_ENABLED === "false") {
    return true;
  }

  if (environment.TURNSTILE_ENABLED !== "true") {
    throw new AuthConfigurationError();
  }

  const secret = environment.TURNSTILE_SECRET_KEY;
  if (!secret) {
    throw new AuthConfigurationError();
  }

  if (!token) {
    return false;
  }

  const body = new URLSearchParams({ secret, response: token });

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });

    if (!response.ok) {
      return false;
    }

    const result: unknown = await response.json();
    return (
      typeof result === "object" &&
      result !== null &&
      "success" in result &&
      result.success === true
    );
  } catch {
    console.error("Turnstile verification request failed");
    return false;
  }
}
