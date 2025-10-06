/**
 * Time utility helper functions
 */

import { ValueTooLargeError } from './errors.js';

/**
 * Utility class for time and date operations
 */
export class TimeHelper {
  /**
   * Maximum allowed time duration (19:59)
   */
  private static readonly MAX_HOURS = 19;
  private static readonly MAX_MINUTES = 59;

  /**
   * Convert a Date object to a string in YYYYMMDD format
   * @param date - Date to convert
   * @returns Date string in YYYYMMDD format
   */
  static dateTimeToString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }

  /**
   * Get the current timestamp as a string
   * @returns Current timestamp in seconds since epoch
   */
  static getActualTimestamp(): string {
    return Math.floor(Date.now() / 1000).toString();
  }

  /**
   * Convert duration in milliseconds to HH:MM format
   * @param milliseconds - Duration in milliseconds
   * @returns Time string in HH:MM format
   * @throws ValueTooLargeError if duration exceeds 19:59
   */
  static millisecondsToTimeString(milliseconds: number): string {
    const totalMinutes = Math.floor(milliseconds / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours > TimeHelper.MAX_HOURS || (hours === TimeHelper.MAX_HOURS && minutes > TimeHelper.MAX_MINUTES)) {
      throw new ValueTooLargeError(`Max time is ${TimeHelper.MAX_HOURS}:${String(TimeHelper.MAX_MINUTES).padStart(2, '0')}`);
    }

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  /**
   * Convert hours and minutes to HH:MM format
   * @param hours - Number of hours
   * @param minutes - Number of minutes
   * @returns Time string in HH:MM format
   * @throws ValueTooLargeError if duration exceeds 19:59
   */
  static hoursMinutesToTimeString(hours: number, minutes: number): string {
    const totalMinutes = hours * 60 + minutes;
    return TimeHelper.millisecondsToTimeString(totalMinutes * 60 * 1000);
  }

  /**
   * Parse a time string in HH:MM format to hours and minutes
   * @param timeString - Time string in HH:MM format
   * @returns Object with hours and minutes
   * @throws Error if format is invalid
   */
  static parseTimeString(timeString: string): { hours: number; minutes: number } {
    const match = timeString.match(/^(\d{1,2}):(\d{2})$/);
    if (!match || !match[1] || !match[2]) {
      throw new Error('Invalid time format. Expected HH:MM');
    }

    const hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);

    if (minutes >= 60) {
      throw new Error('Minutes must be less than 60');
    }

    if (hours > TimeHelper.MAX_HOURS || (hours === TimeHelper.MAX_HOURS && minutes > TimeHelper.MAX_MINUTES)) {
      throw new ValueTooLargeError(`Max time is ${TimeHelper.MAX_HOURS}:${String(TimeHelper.MAX_MINUTES).padStart(2, '0')}`);
    }

    return { hours, minutes };
  }

  /**
   * Convert a time string to total minutes
   * @param timeString - Time string in HH:MM format
   * @returns Total minutes
   */
  static timeStringToMinutes(timeString: string): number {
    const { hours, minutes } = TimeHelper.parseTimeString(timeString);
    return hours * 60 + minutes;
  }

  /**
   * Convert total minutes to HH:MM format
   * @param totalMinutes - Total minutes
   * @returns Time string in HH:MM format
   * @throws ValueTooLargeError if duration exceeds 19:59
   */
  static minutesToTimeString(totalMinutes: number): string {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours > TimeHelper.MAX_HOURS || (hours === TimeHelper.MAX_HOURS && minutes > TimeHelper.MAX_MINUTES)) {
      throw new ValueTooLargeError(`Max time is ${TimeHelper.MAX_HOURS}:${String(TimeHelper.MAX_MINUTES).padStart(2, '0')}`);
    }

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  /**
   * Add time strings in HH:MM format
   * @param time1 - First time string
   * @param time2 - Second time string
   * @returns Sum of times in HH:MM format
   * @throws ValueTooLargeError if sum exceeds 19:59
   */
  static addTimeStrings(time1: string, time2: string): string {
    const minutes1 = TimeHelper.timeStringToMinutes(time1);
    const minutes2 = TimeHelper.timeStringToMinutes(time2);
    const totalMinutes = minutes1 + minutes2;
    return TimeHelper.minutesToTimeString(totalMinutes);
  }

  /**
   * Subtract time strings in HH:MM format
   * @param time1 - First time string (minuend)
   * @param time2 - Second time string (subtrahend)
   * @returns Difference in HH:MM format
   * @throws Error if result would be negative
   */
  static subtractTimeStrings(time1: string, time2: string): string {
    const minutes1 = TimeHelper.timeStringToMinutes(time1);
    const minutes2 = TimeHelper.timeStringToMinutes(time2);
    const totalMinutes = minutes1 - minutes2;

    if (totalMinutes < 0) {
      throw new Error('Cannot subtract to negative time');
    }

    return TimeHelper.minutesToTimeString(totalMinutes);
  }

  /**
   * Validate a time string format
   * @param timeString - Time string to validate
   * @returns True if valid
   * @throws Error if invalid
   */
  static validateTimeString(timeString: string): boolean {
    TimeHelper.parseTimeString(timeString);
    return true;
  }

  /**
   * Get the ISO calendar week number for a date
   * @param date - Date to get week for
   * @returns Object with year and week number
   */
  static getISOWeek(date: Date): { year: number; week: number } {
    const target = new Date(date.valueOf());
    const dayNumber = (date.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNumber + 3);
    const firstThursday = target.valueOf();
    target.setMonth(0, 1);
    if (target.getDay() !== 4) {
      target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
    }
    const week = 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
    return {
      year: target.getFullYear(),
      week: week
    };
  }

  /**
   * Create a Date object from a date string in YYYYMMDD format
   * @param dateString - Date string in YYYYMMDD format
   * @returns Date object
   * @throws Error if format is invalid
   */
  static stringToDateTime(dateString: string): Date {
    const match = dateString.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (!match || !match[1] || !match[2] || !match[3]) {
      throw new Error('Invalid date format. Expected YYYYMMDD');
    }

    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1; // Month is 0-indexed
    const day = parseInt(match[3], 10);

    const date = new Date(year, month, day);

    // Validate that the date is valid
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
      throw new Error('Invalid date');
    }

    return date;
  }
}