import {
  COMPANY_TYPES,
  PUBLIC_ROLES,
  type CompanyType,
  type LoginInput,
  type PublicRole,
  type RegisterInput,
} from "../types/auth.types.ts";
import { isPasswordWithinPolicy } from "../services/password.service.ts";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_TURNSTILE_TOKEN_BYTES = 2_048;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown, maximumLength: number): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maximumLength
  );
}

function parseTurnstileToken(value: unknown): string | null | undefined {
  if (value === undefined || value === null) {
    return null;
  }

  if (
    typeof value !== "string" ||
    new TextEncoder().encode(value).byteLength > MAX_TURNSTILE_TOKEN_BYTES
  ) {
    return undefined;
  }

  return value.trim() || null;
}

export function parseRegisterInput(value: unknown): RegisterInput | null {
  if (!isRecord(value)) {
    return null;
  }

  const {
    businessName,
    taxId,
    companyType,
    fullName,
    email,
    password,
    role,
  } = value;
  const turnstileToken = parseTurnstileToken(value.turnstileToken);

  if (
    !isNonEmptyString(businessName, 200) ||
    !isNonEmptyString(taxId, 64) ||
    !isNonEmptyString(fullName, 160) ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !isPasswordWithinPolicy(password) ||
    typeof companyType !== "string" ||
    !COMPANY_TYPES.includes(companyType as CompanyType) ||
    typeof role !== "string" ||
    !PUBLIC_ROLES.includes(role as PublicRole) ||
    turnstileToken === undefined
  ) {
    return null;
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (
    normalizedEmail.length > 254 ||
    !EMAIL_PATTERN.test(normalizedEmail) ||
    !isRoleCompatible(companyType as CompanyType, role as PublicRole)
  ) {
    return null;
  }

  return {
    businessName: businessName.trim(),
    taxId: taxId.trim(),
    companyType: companyType as CompanyType,
    fullName: fullName.trim(),
    email: normalizedEmail,
    password,
    role: role as PublicRole,
    turnstileToken,
  };
}

export function parseLoginInput(value: unknown): LoginInput | null {
  if (!isRecord(value)) {
    return null;
  }

  const { email, password } = value;
  const turnstileToken = parseTurnstileToken(value.turnstileToken);

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !isPasswordWithinPolicy(password) ||
    turnstileToken === undefined
  ) {
    return null;
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return null;
  }

  return {
    email: normalizedEmail,
    password,
    turnstileToken,
  };
}

function isRoleCompatible(companyType: CompanyType, role: PublicRole): boolean {
  return companyType === "both" || companyType === role;
}
