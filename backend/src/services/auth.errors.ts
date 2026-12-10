export class AuthConfigurationError extends Error {
  constructor() {
    super("Authentication configuration is invalid");
    this.name = "AuthConfigurationError";
  }
}

export class JwtValidationError extends Error {
  constructor() {
    super("Invalid access token");
    this.name = "JwtValidationError";
  }
}

export class AuthServiceError extends Error {
  readonly status: 400 | 401 | 403 | 409 | 503;
  readonly code: string;
  readonly publicMessage: string;

  constructor(
    status: 400 | 401 | 403 | 409 | 503,
    code: string,
    publicMessage: string,
  ) {
    super(publicMessage);
    this.name = "AuthServiceError";
    this.status = status;
    this.code = code;
    this.publicMessage = publicMessage;
  }
}
