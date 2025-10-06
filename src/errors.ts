/**
 * Custom error classes for azubiheft-api
 */

/**
 * Base error class for all azubiheft-related errors
 */
export class AzubiheftError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(message);
    this.name = this.constructor.name;

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Thrown when authentication fails or user is not logged in
 */
export class AuthError extends AzubiheftError {
  constructor(message: string = 'Authentication failed') {
    super(message, 'AUTH_ERROR');
  }
}

/**
 * Thrown when user is not logged in but tries to perform authenticated operations
 */
export class NotLoggedInError extends AzubiheftError {
  constructor(message: string = 'Not logged in. Please login first.') {
    super(message, 'NOT_LOGGED_IN');
  }
}

/**
 * Thrown when a value exceeds the maximum allowed limit
 */
export class ValueTooLargeError extends AzubiheftError {
  constructor(message: string, public readonly maxValue?: string) {
    super(message, 'VALUE_TOO_LARGE');
  }
}

/**
 * Thrown when an API request fails
 */
export class ApiError extends AzubiheftError {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly response?: any
  ) {
    super(message, 'API_ERROR');
  }
}

/**
 * Thrown when HTML parsing fails or expected elements are not found
 */
export class ParseError extends AzubiheftError {
  constructor(message: string = 'Failed to parse HTML response') {
    super(message, 'PARSE_ERROR');
  }
}

/**
 * Thrown when a network request fails
 */
export class NetworkError extends AzubiheftError {
  constructor(message: string = 'Network request failed') {
    super(message, 'NETWORK_ERROR');
  }
}

/**
 * Thrown when a requested resource is not found
 */
export class NotFoundError extends AzubiheftError {
  constructor(message: string = 'Resource not found') {
    super(message, 'NOT_FOUND');
  }
}

/**
 * Type guard to check if an error is an AzubiheftError
 */
export function isAzubiheftError(error: unknown): error is AzubiheftError {
  return error instanceof AzubiheftError;
}

/**
 * Type guard to check if an error is an AuthError
 */
export function isAuthError(error: unknown): error is AuthError {
  return error instanceof AuthError;
}

/**
 * Type guard to check if an error is a NotLoggedInError
 */
export function isNotLoggedInError(error: unknown): error is NotLoggedInError {
  return error instanceof NotLoggedInError;
}

/**
 * Type guard to check if an error is a ValueTooLargeError
 */
export function isValueTooLargeError(error: unknown): error is ValueTooLargeError {
  return error instanceof ValueTooLargeError;
}