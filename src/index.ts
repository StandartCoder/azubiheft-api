/**
 * azubiheft-api - TypeScript/Node.js API client for azubiheft.de
 *
 * A TypeScript library for automating Berichtsheft (training record) management
 * for German apprenticeships through the azubiheft.de platform.
 */

// Export main classes
export { Session } from './session.js';
export { Entry } from './entry.js';
export { TimeHelper } from './time-helper.js';

// Export types and interfaces
export type {
  Entry as IEntry,
  Subject,
  FormTokens,
  ReportEntry,
  SessionOptions,
  LoginCredentials,
  SubjectPayload,
  WeekInfo,
  RequestHeaders,
  FormData,
  ApiResponse,
  SubjectOperation
} from './types.js';

// Export enums and constants
export { EntryType, STATIC_SUBJECTS } from './types.js';

// Export error classes
export {
  AzubiheftError,
  AuthError,
  NotLoggedInError,
  ValueTooLargeError,
  ApiError,
  ParseError,
  NetworkError,
  NotFoundError,
  isAzubiheftError,
  isAuthError,
  isNotLoggedInError,
  isValueTooLargeError
} from './errors.js';

// Import Session for default export and function
import { Session } from './session.js';

// Default export for convenience
export default Session;

/**
 * Create a new Session instance with optional configuration
 * @param options - Session configuration options
 * @returns New Session instance
 */
export function createSession(options?: import('./types.js').SessionOptions) {
  return new Session(options);
}

/**
 * Package version
 */
export const VERSION = '1.0.0';