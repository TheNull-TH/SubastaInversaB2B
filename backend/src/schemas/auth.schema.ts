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

export interface RegisterValidationIssue {
  field:
    | "businessName"
    | "taxId"
    | "companyType"
    | "fullName"
    | "email"
    | "password"
    | "role"
    | "turnstileToken"
    | "_form";
  message: string;
}

export interface RegisterValidationResult {
  input: RegisterInput | null;
  issues: RegisterValidationIssue[];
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
  return validateRegisterInput(value).input;
}

export function validateRegisterInput(value: unknown): RegisterValidationResult {
  if (!isRecord(value)) {
    return {
      input: null,
      issues: [{ field: "_form", message: "El cuerpo debe ser un objeto JSON." }],
    };
  }

  const issues: RegisterValidationIssue[] = [];
  const businessName = isNonEmptyString(value.businessName, 200)
    ? value.businessName.trim()
    : null;
  const taxId = isNonEmptyString(value.taxId, 64) ? value.taxId.trim() : null;
  const fullName = isNonEmptyString(value.fullName, 160)
    ? value.fullName.trim()
    : null;
  const email = typeof value.email === "string"
    ? value.email.trim().toLowerCase()
    : null;
  const password = typeof value.password === "string" &&
      isPasswordWithinPolicy(value.password)
    ? value.password
    : null;
  const companyType =
    typeof value.companyType === "string" &&
    COMPANY_TYPES.includes(value.companyType as CompanyType)
      ? (value.companyType as CompanyType)
      : null;
  const role =
    typeof value.role === "string" &&
    PUBLIC_ROLES.includes(value.role as PublicRole)
      ? (value.role as PublicRole)
      : null;
  const turnstileToken = parseTurnstileToken(value.turnstileToken);

  if (!businessName) {
    issues.push({
      field: "businessName",
      message: "Ingresa el nombre de la empresa (máximo 200 caracteres).",
    });
  }
  if (!taxId) {
    issues.push({
      field: "taxId",
      message: "Ingresa el identificador fiscal (máximo 64 caracteres).",
    });
  }
  if (!fullName) {
    issues.push({
      field: "fullName",
      message: "Ingresa tu nombre completo (máximo 160 caracteres).",
    });
  }
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    issues.push({ field: "email", message: "Ingresa un correo electrónico válido." });
  }
  if (!password) {
    issues.push({
      field: "password",
      message: "La contraseña debe tener entre 12 y 128 caracteres.",
    });
  }
  if (!companyType) {
    issues.push({
      field: "companyType",
      message: "Selecciona un tipo de empresa válido.",
    });
  }
  if (!role) {
    issues.push({
      field: "role",
      message: "El rol debe ser solicitante o proveedor.",
    });
  }
  if (companyType && role && !isRoleCompatible(companyType, role)) {
    issues.push({
      field: "companyType",
      message: "El tipo de empresa debe coincidir con el rol seleccionado.",
    });
  }
  if (turnstileToken === undefined) {
    issues.push({
      field: "turnstileToken",
      message: "El token de verificación no es válido.",
    });
  }

  if (
    issues.length > 0 ||
    !businessName ||
    !taxId ||
    !fullName ||
    !email ||
    !password ||
    !companyType ||
    !role ||
    turnstileToken === undefined
  ) {
    return { input: null, issues };
  }

  return {
    input: {
      businessName,
      taxId,
      companyType,
      fullName,
      email,
      password,
      role,
      turnstileToken,
    },
    issues: [],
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
