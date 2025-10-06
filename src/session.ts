/**
 * Main Session class for azubiheft API interactions
 */

import axios, { AxiosInstance, AxiosResponse } from 'axios';
import * as cheerio from 'cheerio';
import { CookieJar } from 'tough-cookie';
import { wrapper } from 'axios-cookiejar-support';

import {
  SessionOptions,
  LoginCredentials,
  FormTokens,
  Subject,
  ReportEntry,
  Entry as IEntry,
  STATIC_SUBJECTS,
  FormData,
  RequestHeaders
} from './types.js';
import { Entry } from './entry.js';
import { TimeHelper } from './time-helper.js';
import {
  AuthError,
  NotLoggedInError,
  ApiError,
  ParseError,
  NetworkError,
  NotFoundError
} from './errors.js';

/**
 * Main session class for interacting with azubiheft.de API
 */
export class Session {
  private static readonly DEFAULT_BASE_URL = 'https://www.azubiheft.de';
  private static readonly DEFAULT_TIMEOUT = 30000;
  private static readonly DEFAULT_USER_AGENT = 'azubiheft-api/1.0.0 (TypeScript)';

  private readonly baseUrl: string;
  private httpClient: AxiosInstance | null = null;
  private cookieJar: CookieJar | null = null;

  /**
   * Creates a new Session instance
   * @param options - Configuration options
   */
  constructor(options: SessionOptions = {}) {
    this.baseUrl = options.baseUrl ?? Session.DEFAULT_BASE_URL;
  }

  /**
   * Log in with username and password
   * @param credentials - Login credentials
   * @throws AuthError if login fails
   * @throws ApiError if request fails
   */
  async login(credentials: LoginCredentials): Promise<void> {
    if (await this.isLoggedIn()) {
      throw new AuthError('Already logged in. Logout first.');
    }

    this.cookieJar = new CookieJar();
    this.httpClient = wrapper(axios.create({
      timeout: Session.DEFAULT_TIMEOUT,
      headers: {
        'User-Agent': Session.DEFAULT_USER_AGENT
      },
      jar: this.cookieJar,
      withCredentials: true
    }));

    try {
      // Get login page to extract form tokens
      const loginPageResponse = await this.httpClient.get(`${this.baseUrl}/Login.aspx`);
      const $ = cheerio.load(loginPageResponse.data);
      const tokens = this.extractFormTokens($);

      // Prepare login form data
      const formData: FormData = {
        '__VIEWSTATE': tokens.__VIEWSTATE,
        '__VIEWSTATEGENERATOR': tokens.__VIEWSTATEGENERATOR,
        '__EVENTVALIDATION': tokens.__EVENTVALIDATION,
        'ctl00$ContentPlaceHolder1$txt_Benutzername': credentials.username,
        'ctl00$ContentPlaceHolder1$txt_Passwort': credentials.password,
        'ctl00$ContentPlaceHolder1$chk_Persistent': 'on',
        'ctl00$ContentPlaceHolder1$cmd_Login': 'Anmelden',
        'ctl00$ContentPlaceHolder1$HiddenField_isMobile': 'false'
      };

      // Submit login form
      await this.httpClient.post(
        `${this.baseUrl}/Login.aspx`,
        new URLSearchParams(formData as Record<string, string>).toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      // Verify login was successful
      if (!(await this.isLoggedIn())) {
        throw new AuthError('Login failed. Please check your credentials.');
      }
    } catch (error) {
      this.httpClient = null;
      this.cookieJar = null;

      if (error instanceof AuthError) {
        throw error;
      }

      if (axios.isAxiosError(error)) {
        throw new ApiError(`Login request failed: ${error.message}`, error.response?.status);
      }

      throw new NetworkError(`Unexpected error during login: ${error}`);
    }
  }

  /**
   * Log out the current user
   * @throws NotLoggedInError if not logged in
   */
  async logout(): Promise<void> {
    if (!this.httpClient) {
      throw new NotLoggedInError('Not logged in. Login first.');
    }

    try {
      await this.httpClient.get(`${this.baseUrl}/Azubi/Abmelden.aspx`);
    } catch (error) {
      // Ignore errors during logout
    } finally {
      this.httpClient = null;
      this.cookieJar = null;
    }
  }

  /**
   * Check if the user is currently logged in
   * @returns True if logged in, false otherwise
   */
  async isLoggedIn(): Promise<boolean> {
    if (!this.httpClient) {
      return false;
    }

    try {
      const response = await this.httpClient.get(`${this.baseUrl}/Azubi/Default.aspx`);
      const $ = cheerio.load(response.data);
      return $('#Abmelden').length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Get all subjects (both static and user-defined)
   * @returns Array of subjects
   * @throws NotLoggedInError if not logged in
   */
  async getSubjects(): Promise<Subject[]> {
    this.ensureLoggedIn();

    try {
      const response = await this.httpClient!.get(`${this.baseUrl}/Azubi/SetupSchulfach.aspx`);
      const $ = cheerio.load(response.data);

      const dynamicSubjects: Subject[] = [];
      $('#divSchulfach input').each((_, element) => {
        const $input = $(element);
        const id = $input.attr('data-default');
        const name = $input.val() as string;

        if (id && name) {
          dynamicSubjects.push({ id, name });
        }
      });

      return [...STATIC_SUBJECTS, ...dynamicSubjects];
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new ApiError(`Failed to fetch subjects: ${error.message}`, error.response?.status);
      }
      throw error;
    }
  }

  /**
   * Add a new subject
   * @param subjectName - Name of the new subject
   * @throws NotLoggedInError if not logged in
   */
  async addSubject(subjectName: string): Promise<void> {
    this.ensureLoggedIn();

    try {
      const tokens = await this.fetchSetupPageTokens();
      const currentSubjects = await this.getSubjects();

      const newSubjectKey = `txt${Date.now()}`;
      const payload: FormData = {
        '__VIEWSTATE': tokens.__VIEWSTATE,
        '__VIEWSTATEGENERATOR': tokens.__VIEWSTATEGENERATOR,
        '__EVENTVALIDATION': tokens.__EVENTVALIDATION,
        [newSubjectKey]: subjectName,
        'ctl00$ContentPlaceHolder1$cmd_Save': 'Speichern'
      };

      // Add existing subjects to payload
      for (const subject of currentSubjects) {
        if (!STATIC_SUBJECTS.some(s => s.id === subject.id)) {
          payload[`ctl00$ContentPlaceHolder1$txt${subject.id}`] = subject.name;
        }
      }

      const response = await this.httpClient!.post(
        `${this.baseUrl}/Azubi/SetupSchulfach.aspx`,
        new URLSearchParams(payload as Record<string, string>).toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        }
      );

      if (response.status !== 200) {
        throw new ApiError(`Failed to add subject. Status: ${response.status}`);
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new ApiError(`Failed to add subject: ${error.message}`, error.response?.status);
      }
      throw error;
    }
  }

  /**
   * Delete a subject
   * @param subjectId - ID of the subject to delete
   * @throws NotLoggedInError if not logged in
   */
  async deleteSubject(subjectId: string): Promise<void> {
    this.ensureLoggedIn();

    try {
      const tokens = await this.fetchSetupPageTokens();
      const currentSubjects = await this.getSubjects();

      const payload: FormData = {
        '__VIEWSTATE': tokens.__VIEWSTATE,
        '__VIEWSTATEGENERATOR': tokens.__VIEWSTATEGENERATOR,
        '__EVENTVALIDATION': tokens.__EVENTVALIDATION,
        'ctl00$ContentPlaceHolder1$HiddenLöschIDs': ',' + subjectId,
        'ctl00$ContentPlaceHolder1$cmd_Save': 'Speichern'
      };

      // Add remaining subjects to payload
      for (const subject of currentSubjects) {
        if (subject.id !== subjectId && !STATIC_SUBJECTS.some(s => s.id === subject.id)) {
          payload[`ctl00$ContentPlaceHolder1$txt${subject.id}`] = subject.name;
        }
      }

      const response = await this.httpClient!.post(
        `${this.baseUrl}/Azubi/SetupSchulfach.aspx`,
        new URLSearchParams(payload as Record<string, string>).toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        }
      );

      if (response.status !== 200) {
        throw new ApiError(`Failed to delete subject. Status: ${response.status}`);
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new ApiError(`Failed to delete subject: ${error.message}`, error.response?.status);
      }
      throw error;
    }
  }

  /**
   * Get the week ID for a given date
   * @param date - Date to get week ID for
   * @returns Week ID string
   * @throws NotLoggedInError if not logged in
   * @throws NotFoundError if no report found for the week
   */
  async getReportWeekId(date: Date): Promise<string> {
    this.ensureLoggedIn();

    try {
      const response = await this.httpClient!.get(`${this.baseUrl}/Azubi/Ausbildungsnachweise.aspx`);
      const $ = cheerio.load(response.data);

      const weekInfo = TimeHelper.getISOWeek(date);

      const weekDivs = $('.mo.NBox');
      for (let i = 0; i < weekDivs.length; i++) {
        const div = weekDivs.eq(i);
        const onclick = div.attr('onclick');

        if (onclick) {
          const kwDiv = div.find('.sKW');
          const yearDivs = div.find('.KW div');

          if (kwDiv.length > 0 && yearDivs.length > 2) {
            const kw = parseInt(kwDiv.text().trim(), 10);
            const kwYear = parseInt(yearDivs.eq(2).text().trim(), 10);

            if (kw === weekInfo.week && kwYear === weekInfo.year) {
              const match = onclick.match(/'([^']*=([^']*))'/);
              if (match && match[2]) {
                return match[2];
              }
            }
          }
        }
      }

      throw new NotFoundError('No report found for the specified week.');
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      if (axios.isAxiosError(error)) {
        throw new ApiError(`Failed to get week ID: ${error.message}`, error.response?.status);
      }
      throw error;
    }
  }

  /**
   * Write multiple reports
   * @param entries - Array of entries to write
   * @throws NotLoggedInError if not logged in
   */
  async writeReports(entries: (Entry | IEntry)[]): Promise<void> {
    this.ensureLoggedIn();

    const headers: RequestHeaders = {
      'x-my-ajax-request': 'ajax',
      'Origin': this.baseUrl,
      'Referer': this.baseUrl,
      'Sec-Fetch-Dest': 'empty',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'same-origin',
      'Pragma': 'no-cache',
      'Cache-Control': 'no-cache'
    };

    for (const entryData of entries) {
      const entry = entryData instanceof Entry ? entryData : Entry.fromObject(entryData);

      if (entry.timeSpent.trim() === '00:00') {
        continue; // Skip entries with zero time
      }

      try {
        const dateStr = TimeHelper.dateTimeToString(entry.date);
        const weekNumber = await this.getReportWeekId(entry.date);
        const url = `${this.baseUrl}/Azubi/XMLHttpRequest.ashx?Datum=${dateStr}&BrNr=${weekNumber}&BrSt=1&BrVorh=Yes&T=${TimeHelper.getActualTimestamp()}`;

        const formattedMessage = '<div>' + entry.message.split('\n').join('</div><div>') + '</div>';
        const encodedMessage = encodeURIComponent(formattedMessage);

        const formData: FormData = {
          'disablePaste': '0',
          'Seq': '0',
          'Art_ID': entry.type.toString(),
          'Abt_ID': '0',
          'Dauer': entry.timeSpent,
          'Inhalt': encodedMessage,
          'jsVer': '12'
        };

        const response = await this.httpClient!.post(
          url,
          new URLSearchParams(formData as Record<string, string>).toString(),
          { headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' } }
        );

        if (response.status !== 200) {
          throw new ApiError(`Failed to add entry for date ${dateStr}. Status: ${response.status}`);
        }
      } catch (error) {
        if (axios.isAxiosError(error)) {
          throw new ApiError(`Failed to write report: ${error.message}`, error.response?.status);
        }
        throw error;
      }
    }
  }

  /**
   * Write a single report
   * @param date - Date of the report
   * @param message - Report message
   * @param timeSpent - Time spent in HH:MM format
   * @param entryType - Entry type ID
   */
  async writeReport(date: Date, message: string, timeSpent: string, entryType: number): Promise<void> {
    const entry = new Entry(date, message, timeSpent, entryType);
    await this.writeReports([entry]);
  }

  /**
   * Get report for a specific date
   * @param date - Date to get report for
   * @param includeFormatting - Whether to include HTML formatting
   * @returns Array of report entries
   * @throws NotLoggedInError if not logged in
   */
  async getReport(date: Date, includeFormatting = false): Promise<ReportEntry[]> {
    this.ensureLoggedIn();

    try {
      const dateStr = TimeHelper.dateTimeToString(date);
      const response = await this.httpClient!.get(`${this.baseUrl}/Azubi/Tagesbericht.aspx?Datum=${dateStr}`);
      const $ = cheerio.load(response.data);

      const reports: ReportEntry[] = [];
      $('.d0.mo').each((_, element) => {
        const $entry = $(element);

        const duration = $entry.find('.row2.d4').text().trim();
        if (duration === '00:00') {
          return; // Skip entries with zero time
        }

        const activityType = $entry.find('.row1.d3').text().trim().replace('Art: ', '');
        const seq = $entry.attr('data-seq') || '';

        const reportTextDiv = $entry.find('.row7.d5');
        let reportText: string;

        if (includeFormatting) {
          reportText = reportTextDiv.html() || '';
          reportText = reportText.replace(/<br\s*\/?>/gi, '\n');
        } else {
          reportText = reportTextDiv.text().trim();
        }

        reports.push({
          seq,
          type: activityType,
          duration,
          text: reportText
        });
      });

      return reports;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new ApiError(`Failed to get report: ${error.message}`, error.response?.status);
      }
      throw error;
    }
  }

  /**
   * Delete report entries for a given date
   * @param date - Date to delete reports for
   * @param entryNumber - Specific entry number to delete (1-based), or null/undefined to delete all
   * @throws NotLoggedInError if not logged in
   */
  async deleteReport(date: Date, entryNumber?: number): Promise<void> {
    this.ensureLoggedIn();

    try {
      const reportEntries = await this.getReport(date);
      if (reportEntries.length === 0) {
        return; // No entries to delete
      }

      const weekNumber = await this.getReportWeekId(date);
      const headers: RequestHeaders = {
        'x-my-ajax-request': 'ajax',
        'Origin': this.baseUrl,
        'Referer': this.baseUrl,
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'same-origin',
        'Pragma': 'no-cache',
        'Cache-Control': 'no-cache'
      };

      const entriesToDelete = entryNumber !== undefined
        ? [reportEntries[entryNumber - 1]]
        : reportEntries;

      for (const entry of entriesToDelete) {
        if (!entry) continue;

        const artId = await this.getArtIdFromText(entry.type);
        const formData: FormData = {
          'disablePaste': '0',
          'Seq': `-${entry.seq}`,
          'Art_ID': artId || '1',
          'Abt_ID': '0',
          'Dauer': entry.duration,
          'Inhalt': entry.text,
          'jsVer': '12'
        };

        const dateStr = TimeHelper.dateTimeToString(date);
        const url = `${this.baseUrl}/Azubi/XMLHttpRequest.ashx?Datum=${dateStr}&BrNr=${weekNumber}&BrSt=1&BrVorh=Yes&T=${TimeHelper.getActualTimestamp()}`;

        const response = await this.httpClient!.post(
          url,
          new URLSearchParams(formData as Record<string, string>).toString(),
          { headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' } }
        );

        if (response.status !== 200) {
          throw new ApiError(`Failed to delete entry. Status: ${response.status}`);
        }
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new ApiError(`Failed to delete report: ${error.message}`, error.response?.status);
      }
      throw error;
    }
  }

  /**
   * Get subject ID from subject name
   * @param subjectName - Name of the subject
   * @returns Subject ID or null if not found
   */
  async getArtIdFromText(subjectName: string): Promise<string | null> {
    const subjects = await this.getSubjects();
    const subject = subjects.find(s => subjectName.includes(s.name));
    return subject?.id || null;
  }

  /**
   * Extract form tokens from HTML
   * @param $ - Cheerio instance
   * @returns Form tokens object
   * @throws ParseError if tokens cannot be extracted
   */
  private extractFormTokens($: cheerio.CheerioAPI): FormTokens {
    const viewstate = $('#__VIEWSTATE').val() as string || '';
    const viewstategenerator = $('#__VIEWSTATEGENERATOR').val() as string || '';
    const eventvalidation = $('#__EVENTVALIDATION').val() as string || '';

    return {
      __VIEWSTATE: viewstate,
      __VIEWSTATEGENERATOR: viewstategenerator,
      __EVENTVALIDATION: eventvalidation
    };
  }

  /**
   * Fetch tokens from the setup page
   * @returns Form tokens
   * @throws NotLoggedInError if not logged in
   */
  private async fetchSetupPageTokens(): Promise<FormTokens> {
    this.ensureLoggedIn();

    try {
      const response = await this.httpClient!.get(`${this.baseUrl}/Azubi/SetupSchulfach.aspx`);
      const $ = cheerio.load(response.data);
      return this.extractFormTokens($);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new ApiError(`Failed to fetch setup page: ${error.message}`, error.response?.status);
      }
      throw error;
    }
  }

  /**
   * Ensure the user is logged in
   * @throws NotLoggedInError if not logged in
   */
  private ensureLoggedIn(): void {
    if (!this.httpClient) {
      throw new NotLoggedInError('Not logged in. Login first.');
    }
  }
}