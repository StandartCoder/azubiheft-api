/**
 * Entry class representing a single report entry
 */

import { Entry as IEntry } from './types.js';

/**
 * Represents a single report entry for the Azubiheft
 */
export class Entry implements IEntry {
  public readonly date: Date;
  public readonly message: string;
  public readonly timeSpent: string;
  public readonly type: number;

  /**
   * Creates a new Entry instance
   * @param date - The date of the entry
   * @param message - The content/message of the entry
   * @param timeSpent - Time spent in HH:MM format
   * @param type - The type/category ID of the entry
   */
  constructor(date: Date, message: string, timeSpent: string, type: number) {
    this.date = new Date(date);
    this.message = message;
    this.timeSpent = timeSpent;
    this.type = type;
  }

  /**
   * Creates an Entry from a plain object
   * @param data - Plain object with entry data
   * @returns New Entry instance
   */
  static fromObject(data: IEntry): Entry {
    return new Entry(data.date, data.message, data.timeSpent, data.type);
  }

  /**
   * Converts the entry to a plain object
   * @returns Plain object representation
   */
  toObject(): IEntry {
    return {
      date: new Date(this.date),
      message: this.message,
      timeSpent: this.timeSpent,
      type: this.type
    };
  }

  /**
   * Creates a copy of the entry with modified properties
   * @param updates - Properties to update
   * @returns New Entry instance with updates
   */
  with(updates: Partial<IEntry>): Entry {
    return new Entry(
      updates.date ?? this.date,
      updates.message ?? this.message,
      updates.timeSpent ?? this.timeSpent,
      updates.type ?? this.type
    );
  }

  /**
   * Validates the entry data
   * @returns True if valid, throws error if invalid
   */
  validate(): boolean {
    if (!this.date || isNaN(this.date.getTime())) {
      throw new Error('Invalid date');
    }

    if (!this.message || this.message.trim().length === 0) {
      throw new Error('Message cannot be empty');
    }

    if (!this.timeSpent || !/^\d{1,2}:\d{2}$/.test(this.timeSpent)) {
      throw new Error('Time spent must be in HH:MM format');
    }

    if (!Number.isInteger(this.type) || this.type < 1) {
      throw new Error('Type must be a positive integer');
    }

    return true;
  }

  /**
   * Returns a string representation of the entry
   * @returns String representation
   */
  toString(): string {
    const dateStr = this.date.toISOString().split('T')[0];
    return `Entry(${dateStr}, ${this.timeSpent}, type=${this.type}): ${this.message.substring(0, 50)}${this.message.length > 50 ? '...' : ''}`;
  }

  /**
   * Checks if this entry is equal to another entry
   * @param other - Another entry to compare with
   * @returns True if entries are equal
   */
  equals(other: Entry): boolean {
    return (
      this.date.getTime() === other.date.getTime() &&
      this.message === other.message &&
      this.timeSpent === other.timeSpent &&
      this.type === other.type
    );
  }

  /**
   * Returns a hash code for the entry (useful for maps/sets)
   * @returns Hash code
   */
  hashCode(): string {
    return `${this.date.getTime()}-${this.type}-${this.timeSpent}-${this.message.length}`;
  }
}