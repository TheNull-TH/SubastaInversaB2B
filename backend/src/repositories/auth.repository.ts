import {
  isUserRole,
  type AuthenticatedUser,
  type PublicRole,
  type StoredUser,
} from "../types/auth.types.ts";

export interface RegistrationRecord {
  companyId: string;
  businessName: string;
  taxId: string;
  companyType: "requester" | "supplier" | "both";
  userId: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: PublicRole;
  createdAt: string;
}

interface RawStoredUser {
  id: string;
  companyId: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: string;
  isActive: number;
  companyName: string;
}

interface RawAuthenticatedUser {
  id: string;
  companyId: string;
  fullName: string;
  email: string;
  role: string;
  isActive: number;
  companyName: string;
}

export async function hasRegistrationConflict(
  database: D1Database,
  email: string,
  taxId: string,
): Promise<boolean> {
  const result = await database
    .prepare(
      `SELECT
        EXISTS(SELECT 1 FROM users WHERE email = ?) AS email_exists,
        EXISTS(SELECT 1 FROM companies WHERE tax_id = ?) AS tax_id_exists`,
    )
    .bind(email, taxId)
    .first<{ email_exists: number; tax_id_exists: number }>();

  if (!result) {
    throw new Error("Registration conflict check returned no result");
  }

  return result.email_exists === 1 || result.tax_id_exists === 1;
}

export async function insertRegistration(
  database: D1Database,
  registration: RegistrationRecord,
): Promise<void> {
  const auditId = crypto.randomUUID();
  const details = JSON.stringify({ role: registration.role });

  await database.batch([
    database
      .prepare(
        `INSERT INTO companies
          (id, business_name, tax_id, company_type, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        registration.companyId,
        registration.businessName,
        registration.taxId,
        registration.companyType,
        registration.createdAt,
        registration.createdAt,
      ),
    database
      .prepare(
        `INSERT INTO users
          (id, company_id, full_name, email, password_hash, role, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .bind(
        registration.userId,
        registration.companyId,
        registration.fullName,
        registration.email,
        registration.passwordHash,
        registration.role,
        registration.createdAt,
        registration.createdAt,
      ),
    database
      .prepare(
        `INSERT INTO audit_logs
          (id, actor_user_id, actor_company_id, action, details_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        auditId,
        registration.userId,
        registration.companyId,
        "auth.user_registered",
        details,
        registration.createdAt,
      ),
  ]);
}

export async function findUserByEmail(
  database: D1Database,
  email: string,
): Promise<StoredUser | null> {
  const result = await database
    .prepare(
      `SELECT
        u.id,
        u.company_id AS companyId,
        u.full_name AS fullName,
        u.email,
        u.password_hash AS passwordHash,
        u.role,
        u.is_active AS isActive,
        c.business_name AS companyName
       FROM users AS u
       INNER JOIN companies AS c ON c.id = u.company_id
       WHERE u.email = ?
       LIMIT 1`,
    )
    .bind(email)
    .first<RawStoredUser>();

  return result ? toStoredUser(result) : null;
}

export async function findAuthenticatedUserById(
  database: D1Database,
  id: string,
): Promise<AuthenticatedUser & { isActive: number } | null> {
  const result = await database
    .prepare(
      `SELECT
        u.id,
        u.company_id AS companyId,
        u.full_name AS fullName,
        u.email,
        u.role,
        u.is_active AS isActive,
        c.business_name AS companyName
       FROM users AS u
       INNER JOIN companies AS c ON c.id = u.company_id
       WHERE u.id = ?
       LIMIT 1`,
    )
    .bind(id)
    .first<RawAuthenticatedUser>();

  if (!result) {
    return null;
  }

  if (!isUserRole(result.role)) {
    return null;
  }

  return {
    id: result.id,
    companyId: result.companyId,
    fullName: result.fullName,
    email: result.email,
    role: result.role,
    isActive: result.isActive,
    companyName: result.companyName,
  };
}

function toStoredUser(result: RawStoredUser): StoredUser | null {
  if (!isUserRole(result.role)) {
    return null;
  }

  return {
    id: result.id,
    companyId: result.companyId,
    fullName: result.fullName,
    email: result.email,
    passwordHash: result.passwordHash,
    role: result.role,
    isActive: result.isActive,
    companyName: result.companyName,
  };
}
