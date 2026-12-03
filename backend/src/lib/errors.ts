export type FieldErrors = Record<string, string>;

export class AppError extends Error {
  status: number;
  errors?: FieldErrors;

  constructor(status: number, message: string, errors?: FieldErrors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function fail(status: number, message: string, errors?: FieldErrors): never {
  throw new AppError(status, message, errors);
}
