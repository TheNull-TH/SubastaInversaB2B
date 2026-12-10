export const USER_ROLES = ["requester", "supplier", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const PUBLIC_ROLES = ["requester", "supplier"] as const;
export type PublicRole = (typeof PUBLIC_ROLES)[number];

export const COMPANY_TYPES = ["requester", "supplier", "both"] as const;
export type CompanyType = (typeof COMPANY_TYPES)[number];

export interface RegisterInput {
  businessName: string;
  taxId: string;
  companyType: CompanyType;
  fullName: string;
  email: string;
  password: string;
  role: PublicRole;
  turnstileToken: string | null;
}

export interface LoginInput {
  email: string;
  password: string;
  turnstileToken: string | null;
}

export interface AuthenticatedUser {
  id: string;
  companyId: string;
  fullName: string;
  email: string;
  role: UserRole;
  companyName: string;
}

export interface StoredUser extends AuthenticatedUser {
  passwordHash: string;
  isActive: number;
}

export interface AccessTokenClaims {
  sub: string;
  companyId: string;
  role: UserRole;
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && USER_ROLES.includes(value as UserRole);
}
