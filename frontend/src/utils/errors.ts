const FIELD_LABELS: Record<string, string> = {
  _form: 'Formulario',
  businessName: 'Nombre de la empresa',
  taxId: 'Identificador fiscal',
  companyType: 'Tipo de empresa',
  fullName: 'Nombre completo',
  email: 'Correo electrónico',
  password: 'Contraseña',
  role: 'Rol',
  turnstileToken: 'Verificación',
};

export function getErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    if ('details' in error && Array.isArray(error.details)) {
      const details = error.details.filter(
        (detail): detail is { field: string; message: string } =>
          typeof detail === 'object' &&
          detail !== null &&
          'field' in detail &&
          typeof detail.field === 'string' &&
          'message' in detail &&
          typeof detail.message === 'string',
      );
      if (details.length > 0) {
        const messages = details.map((detail) => {
          const label = FIELD_LABELS[detail.field];
          return label ? `${label}: ${detail.message}` : detail.message;
        });
        return `${error.message}. ${messages.join(' ')}`;
      }
    }
    return error.message;
  }
  return fallback;
}
