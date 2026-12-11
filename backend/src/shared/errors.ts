/**
 * An error the API reports to the client on purpose.
 * Every response body has the same shape: { error: { code, message, details? } }.
 */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const badRequest = (code: string, message: string, details?: unknown) =>
  new AppError(400, code, message, details);
export const unauthorized = (message = 'Authentication required') =>
  new AppError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = 'You are not allowed to do this') =>
  new AppError(403, 'FORBIDDEN', message);
export const notFound = (what: string) =>
  new AppError(404, 'NOT_FOUND', `${what} not found`);
export const conflict = (code: string, message: string) =>
  new AppError(409, code, message);
