/**
 * TypeScript type definitions for azubiheft-api
 */

/**
 * Represents a single report entry
 */
export interface Entry {
  /** Date of the entry */
  date: Date;
  /** Content/message of the entry */
  message: string;
  /** Time spent in HH:MM format */
  timeSpent: string;
  /** Type/category ID of the entry */
  type: number;
}

/**
 * Subject information
 */
export interface Subject {
  /** Unique identifier for the subject */
  id: string;
  /** Display name of the subject */
  name: string;
}

/**
 * Form tokens extracted from HTML pages
 */
export interface FormTokens {
  /** ASP.NET ViewState token */
  __VIEWSTATE: string;
  /** ASP.NET ViewState generator token */
  __VIEWSTATEGENERATOR: string;
  /** ASP.NET event validation token */
  __EVENTVALIDATION: string;
}

/**
 * Report entry as retrieved from the API
 */
export interface ReportEntry {
  /** Sequence number for the entry */
  seq: string;
  /** Activity type/category name */
  type: string;
  /** Duration in HH:MM format */
  duration: string;
  /** Report text content */
  text: string;
}

/**
 * Session configuration options
 */
export interface SessionOptions {
  /** Base URL for the azubiheft API (default: https://www.azubiheft.de) */
  baseUrl?: string;
  /** Request timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Custom user agent string */
  userAgent?: string;
}

/**
 * Login credentials
 */
export interface LoginCredentials {
  /** Username for azubiheft account */
  username: string;
  /** Password for azubiheft account */
  password: string;
}

/**
 * Payload for subject manipulation
 */
export interface SubjectPayload {
  [key: string]: string;
}

/**
 * Week information for calendar calculations
 */
export interface WeekInfo {
  /** Calendar week number */
  week: number;
  /** Year */
  year: number;
  /** Week ID used by the API */
  weekId: string;
}

/**
 * HTTP request headers for API calls
 */
export interface RequestHeaders {
  [key: string]: string;
}

/**
 * Form data for POST requests
 */
export interface FormData {
  [key: string]: string | number;
}

/**
 * API response structure
 */
export interface ApiResponse<T = any> {
  /** Response data */
  data: T;
  /** HTTP status code */
  status: number;
  /** Status text */
  statusText: string;
}

/**
 * Subject management operation types
 */
export type SubjectOperation = 'add' | 'delete' | 'update';

/**
 * Entry type enumeration for common subjects
 */
export enum EntryType {
  BETRIEB = 1,
  SCHULE = 2,
  UBA = 3,
  URLAUB = 4,
  FEIERTAG = 5,
  ARBEITSUNFAHIG = 6,
  FREI = 7
}

/**
 * Static subject definitions
 */
export const STATIC_SUBJECTS: readonly Subject[] = [
  { id: '1', name: 'Betrieb' },
  { id: '2', name: 'Schule' },
  { id: '3', name: 'ÜBA' },
  { id: '4', name: 'Urlaub' },
  { id: '5', name: 'Feiertag' },
  { id: '6', name: 'Arbeitsunfähig' },
  { id: '7', name: 'Frei' }
] as const;