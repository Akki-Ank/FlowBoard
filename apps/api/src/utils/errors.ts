/**
 * ApiError — the one error type services throw. The error middleware turns
 * it into the standardized `{ success: false, data: null, message, error }` envelope.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message: string, details?: unknown): ApiError {
    return new ApiError(400, "BAD_REQUEST", message, details);
  }

  static unauthorized(message = "Authentication required"): ApiError {
    return new ApiError(401, "UNAUTHORIZED", message);
  }

  static forbidden(message = "You don't have permission to do that"): ApiError {
    return new ApiError(403, "FORBIDDEN", message);
  }

  static notFound(message = "Not found"): ApiError {
    return new ApiError(404, "NOT_FOUND", message);
  }

  static conflict(message: string): ApiError {
    return new ApiError(409, "CONFLICT", message);
  }

  static tooMany(message = "Too many requests — slow down a moment"): ApiError {
    return new ApiError(429, "RATE_LIMITED", message);
  }

  static internal(message = "Something went wrong on our side"): ApiError {
    return new ApiError(500, "INTERNAL", message);
  }
}
