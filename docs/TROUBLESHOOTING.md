# 🔧 Troubleshooting Guide

This guide helps you diagnose and resolve common issues when using azubiheft-api.

## 📚 Table of Contents

- [🚨 Common Issues](#-common-issues)
- [🔐 Authentication Problems](#-authentication-problems)
- [🌐 Network & Connectivity](#-network--connectivity)
- [⏰ Time & Date Issues](#-time--date-issues)
- [💾 Data & Content Problems](#-data--content-problems)
- [🔧 Configuration Issues](#-configuration-issues)
- [📊 Performance Problems](#-performance-problems)
- [🐛 Debugging Tools](#-debugging-tools)

---

## 🚨 Common Issues

### Issue: "Cannot find module 'azubiheft-api'"

**Symptoms:**
```
Error: Cannot find module 'azubiheft-api'
```

**Solutions:**
1. **Install the package:**
   ```bash
   npm install azubiheft-api
   ```

2. **Check your import/require statement:**
   ```typescript
   // ✅ Correct ES6 import
   import { Session, Entry, EntryType } from 'azubiheft-api';

   // ✅ Correct CommonJS require
   const { Session, Entry, EntryType } = require('azubiheft-api');

   // ❌ Incorrect
   import Session from 'azubiheft-api/session';
   ```

3. **Check your TypeScript configuration:**
   ```json
   {
     "compilerOptions": {
       "moduleResolution": "node",
       "esModuleInterop": true,
       "allowSyntheticDefaultImports": true
     }
   }
   ```

### Issue: TypeScript Compilation Errors

**Symptoms:**
```
TS2307: Cannot find module 'azubiheft-api' or its corresponding type declarations
```

**Solutions:**
1. **Install @types dependencies:**
   ```bash
   npm install -D @types/node
   ```

2. **Check your tsconfig.json:**
   ```json
   {
     "compilerOptions": {
       "target": "ES2020",
       "module": "CommonJS",
       "moduleResolution": "node",
       "strict": true,
       "esModuleInterop": true,
       "skipLibCheck": true
     }
   }
   ```

3. **Use correct import syntax:**
   ```typescript
   // ✅ For TypeScript
   import type { Subject, ReportEntry } from 'azubiheft-api';
   import { Session } from 'azubiheft-api';
   ```

---

## 🔐 Authentication Problems

### Issue: Login Failed / Invalid Credentials

**Symptoms:**
```
AuthError: Login failed. Please check your credentials.
```

**Diagnostic Steps:**
1. **Verify credentials:**
   ```typescript
   // Test credentials manually
   console.log('Username:', process.env.AZUBIHEFT_USERNAME);
   console.log('Password length:', process.env.AZUBIHEFT_PASSWORD?.length);
   ```

2. **Check for special characters:**
   ```typescript
   // Ensure no trailing spaces or special characters
   const username = process.env.AZUBIHEFT_USERNAME?.trim();
   const password = process.env.AZUBIHEFT_PASSWORD?.trim();
   ```

3. **Test with manual login:**
   - Visit https://www.azubiheft.de/Login.aspx
   - Try logging in manually with your credentials
   - Check if your account is locked or requires additional verification

**Solutions:**
1. **Use environment variables:**
   ```bash
   # .env file
   AZUBIHEFT_USERNAME=your-username
   AZUBIHEFT_PASSWORD=your-password
   ```

2. **Handle authentication errors:**
   ```typescript
   import { isAuthError } from 'azubiheft-api';

   try {
     await session.login({ username, password });
   } catch (error) {
     if (isAuthError(error)) {
       console.error('Authentication failed:', error.message);
       // Handle auth failure (e.g., prompt for new credentials)
     } else {
       console.error('Unexpected error:', error);
     }
   }
   ```

3. **Implement retry logic:**
   ```typescript
   async function loginWithRetry(session: Session, credentials: any, maxRetries = 3) {
     for (let attempt = 1; attempt <= maxRetries; attempt++) {
       try {
         await session.login(credentials);
         return;
       } catch (error) {
         if (isAuthError(error) && attempt < maxRetries) {
           console.log(`Login attempt ${attempt} failed, retrying...`);
           await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
         } else {
           throw error;
         }
       }
     }
   }
   ```

### Issue: Session Expired / Not Logged In

**Symptoms:**
```
NotLoggedInError: Not logged in. Login first.
```

**Solutions:**
1. **Check session status:**
   ```typescript
   const isLoggedIn = await session.isLoggedIn();
   if (!isLoggedIn) {
     await session.login(credentials);
   }
   ```

2. **Implement automatic re-authentication:**
   ```typescript
   async function withAutoReauth<T>(
     session: Session,
     operation: () => Promise<T>,
     credentials: any
   ): Promise<T> {
     try {
       return await operation();
     } catch (error) {
       if (isNotLoggedInError(error)) {
         console.log('Session expired, re-authenticating...');
         await session.login(credentials);
         return await operation();
       }
       throw error;
     }
   }

   // Usage
   const reports = await withAutoReauth(
     session,
     () => session.getReport(new Date()),
     { username, password }
   );
   ```

---

## 🌐 Network & Connectivity

### Issue: Network Timeouts

**Symptoms:**
```
Error: timeout of 30000ms exceeded
```

**Solutions:**
1. **Increase timeout:**
   ```typescript
   const session = new Session({
     timeout: 60000 // 60 seconds
   });
   ```

2. **Check network connectivity:**
   ```typescript
   // Test basic connectivity
   async function testConnectivity() {
     try {
       const response = await fetch('https://www.azubiheft.de', {
         method: 'HEAD',
         timeout: 10000
       });
       console.log('Connectivity OK:', response.status);
     } catch (error) {
       console.error('Connectivity issue:', error.message);
     }
   }
   ```

3. **Implement retry with exponential backoff:**
   ```typescript
   async function withRetry<T>(
     operation: () => Promise<T>,
     maxRetries = 3,
     baseDelay = 1000
   ): Promise<T> {
     for (let attempt = 1; attempt <= maxRetries; attempt++) {
       try {
         return await operation();
       } catch (error) {
         if (attempt === maxRetries) throw error;

         const delay = baseDelay * Math.pow(2, attempt - 1);
         console.log(`Attempt ${attempt} failed, retrying in ${delay}ms...`);
         await new Promise(resolve => setTimeout(resolve, delay));
       }
     }
     throw new Error('Max retries exceeded');
   }
   ```

### Issue: Proxy/Corporate Network Problems

**Symptoms:**
- Connection timeouts
- SSL certificate errors
- "ENOTFOUND" errors

**Solutions:**
1. **Configure proxy:**
   ```typescript
   // If using axios directly (for advanced users)
   import axios from 'axios';
   import { HttpsProxyAgent } from 'https-proxy-agent';

   const proxyAgent = new HttpsProxyAgent('http://proxy.company.com:8080');
   const session = new Session({
     // Custom axios instance with proxy
   });
   ```

2. **Environment variables for proxy:**
   ```bash
   export HTTP_PROXY=http://proxy.company.com:8080
   export HTTPS_PROXY=http://proxy.company.com:8080
   export NO_PROXY=localhost,127.0.0.1
   ```

---

## ⏰ Time & Date Issues

### Issue: "Invalid time format" or "Value too large"

**Symptoms:**
```
ValueTooLargeError: Max time is 19:59
Error: Invalid time format. Expected HH:MM
```

**Solutions:**
1. **Validate time format:**
   ```typescript
   import { TimeHelper } from 'azubiheft-api';

   function validateTimeInput(timeString: string): boolean {
     try {
       TimeHelper.validateTimeString(timeString);
       return true;
     } catch (error) {
       console.error('Invalid time format:', error.message);
       return false;
     }
   }
   ```

2. **Handle time limits:**
   ```typescript
   function createSafeEntry(date: Date, message: string, timeSpent: string, type: number) {
     try {
       // Validate time is within limits
       const minutes = TimeHelper.timeStringToMinutes(timeSpent);
       const maxMinutes = 19 * 60 + 59; // 19:59

       if (minutes > maxMinutes) {
         console.warn(`Time ${timeSpent} exceeds maximum, capping at 19:59`);
         timeSpent = '19:59';
       }

       return new Entry(date, message, timeSpent, type);
     } catch (error) {
       console.error('Entry creation failed:', error.message);
       throw error;
     }
   }
   ```

3. **Time calculation helpers:**
   ```typescript
   // Safe time addition
   function safeAddTime(time1: string, time2: string): string {
     try {
       return TimeHelper.addTimeStrings(time1, time2);
     } catch (error) {
       if (error instanceof ValueTooLargeError) {
         console.warn('Time sum exceeds maximum, returning max value');
         return '19:59';
       }
       throw error;
     }
   }
   ```

### Issue: Date/Week Calculation Problems

**Symptoms:**
- Incorrect week numbers
- Reports appearing on wrong dates
- ISO week calculation errors

**Solutions:**
1. **Verify date creation:**
   ```typescript
   // ✅ Correct date creation
   const date = new Date('2024-01-15'); // ISO format

   // ❌ Problematic (locale-dependent)
   const date = new Date('1/15/2024');
   ```

2. **Test week calculations:**
   ```typescript
   function testWeekCalculation(date: Date) {
     const weekInfo = TimeHelper.getISOWeek(date);
     console.log(`Date: ${date.toISOString()}`);
     console.log(`ISO Week: ${weekInfo.week}/${weekInfo.year}`);

     // Verify with external source
     const jsWeek = getISOWeek(date); // date-fns or similar
     console.log(`Expected: ${jsWeek}`);
   }
   ```

---

## 💾 Data & Content Problems

### Issue: HTML Content / Special Characters

**Symptoms:**
- HTML tags appearing in reports
- Special characters not displaying correctly
- Content truncation

**Solutions:**
1. **Handle HTML content:**
   ```typescript
   // Get reports with HTML formatting
   const reports = await session.getReport(date, true);

   // Strip HTML if needed
   function stripHtml(html: string): string {
     return html.replace(/<[^>]*>/g, '');
   }
   ```

2. **Properly encode content:**
   ```typescript
   function sanitizeMessage(message: string): string {
     return message
       .replace(/[<>]/g, '') // Remove angle brackets
       .replace(/[^\x00-\x7F]/g, '') // Remove non-ASCII
       .trim();
   }
   ```

### Issue: Subject ID Resolution

**Symptoms:**
- "Subject not found" errors
- Incorrect subject types in reports

**Solutions:**
1. **Debug subject mapping:**
   ```typescript
   async function debugSubjects(session: Session) {
     const subjects = await session.getSubjects();
     console.log('Available subjects:');
     subjects.forEach(subject => {
       console.log(`ID: ${subject.id}, Name: "${subject.name}"`);
     });
   }
   ```

2. **Safe subject ID resolution:**
   ```typescript
   async function getSafeSubjectId(session: Session, subjectName: string): Promise<string> {
     const subjects = await session.getSubjects();
     const subject = subjects.find(s =>
       s.name.toLowerCase().includes(subjectName.toLowerCase())
     );

     if (!subject) {
       console.warn(`Subject "${subjectName}" not found, using default`);
       return '1'; // Default to Betrieb
     }

     return subject.id;
   }
   ```

---

## 🔧 Configuration Issues

### Issue: Module Resolution in Different Environments

**Symptoms:**
- Works in development but fails in production
- Different behavior in Node.js vs browser

**Solutions:**
1. **Check package.json exports:**
   ```json
   {
     "type": "module",
     "exports": {
       ".": {
         "import": "./dist/esm/index.js",
         "require": "./dist/cjs/index.js"
       }
     }
   }
   ```

2. **Environment-specific imports:**
   ```typescript
   // For Node.js environments
   import { Session } from 'azubiheft-api';

   // For bundlers (webpack, vite, etc.)
   import { Session } from 'azubiheft-api/dist/esm/index.js';
   ```

### Issue: Environment Variable Loading

**Symptoms:**
- Credentials not found
- `undefined` values for environment variables

**Solutions:**
1. **Use dotenv for development:**
   ```bash
   npm install dotenv
   ```

   ```typescript
   // At the top of your main file
   import 'dotenv/config';

   // Or explicitly load
   import dotenv from 'dotenv';
   dotenv.config();
   ```

2. **Validate environment variables:**
   ```typescript
   function validateEnv() {
     const required = ['AZUBIHEFT_USERNAME', 'AZUBIHEFT_PASSWORD'];
     const missing = required.filter(key => !process.env[key]);

     if (missing.length > 0) {
       throw new Error(`Missing environment variables: ${missing.join(', ')}`);
     }
   }

   validateEnv();
   ```

---

## 📊 Performance Problems

### Issue: Slow Response Times

**Solutions:**
1. **Enable request caching:**
   ```typescript
   class CachedSession {
     private cache = new Map<string, { data: any; timestamp: number }>();
     private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

     async getCachedSubjects(): Promise<Subject[]> {
       const key = 'subjects';
       const cached = this.cache.get(key);

       if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
         return cached.data;
       }

       const subjects = await this.session.getSubjects();
       this.cache.set(key, { data: subjects, timestamp: Date.now() });
       return subjects;
     }
   }
   ```

2. **Implement connection pooling:**
   ```typescript
   class SessionPool {
     private pool: Session[] = [];
     private maxSize = 5;

     async getSession(): Promise<Session> {
       if (this.pool.length > 0) {
         return this.pool.pop()!;
       }

       const session = new Session();
       await session.login(credentials);
       return session;
     }

     releaseSession(session: Session) {
       if (this.pool.length < this.maxSize) {
         this.pool.push(session);
       } else {
         session.logout();
       }
     }
   }
   ```

### Issue: Memory Leaks

**Solutions:**
1. **Proper cleanup:**
   ```typescript
   class ManagedSession {
     private session: Session | null = null;

     async initialize() {
       this.session = new Session();
       await this.session.login(credentials);
     }

     async cleanup() {
       if (this.session) {
         await this.session.logout();
         this.session = null;
       }
     }
   }

   // Use with try/finally
   const managedSession = new ManagedSession();
   try {
     await managedSession.initialize();
     // Use session
   } finally {
     await managedSession.cleanup();
   }
   ```

---

## 🐛 Debugging Tools

### Enable Debug Logging

```typescript
// Create a debug-enabled session
class DebugSession extends Session {
  async makeRequest(url: string, options: any) {
    console.log(`[DEBUG] Request: ${url}`, options);

    const start = Date.now();
    try {
      const result = await super.makeRequest(url, options);
      console.log(`[DEBUG] Success (${Date.now() - start}ms):`, result);
      return result;
    } catch (error) {
      console.log(`[DEBUG] Error (${Date.now() - start}ms):`, error);
      throw error;
    }
  }
}
```

### Network Monitoring

```typescript
function monitorNetworkCalls() {
  const originalFetch = global.fetch;

  global.fetch = async (...args) => {
    const start = Date.now();
    console.log(`[NETWORK] Starting: ${args[0]}`);

    try {
      const response = await originalFetch(...args);
      console.log(`[NETWORK] Success (${Date.now() - start}ms): ${response.status}`);
      return response;
    } catch (error) {
      console.log(`[NETWORK] Error (${Date.now() - start}ms):`, error);
      throw error;
    }
  };
}
```

### Error Tracking

```typescript
class ErrorTracker {
  private errors: Array<{ timestamp: Date; error: Error; context: any }> = [];

  track(error: Error, context: any = {}) {
    this.errors.push({
      timestamp: new Date(),
      error,
      context
    });

    console.error('[ERROR TRACKER]', {
      message: error.message,
      stack: error.stack,
      context
    });
  }

  getErrorReport() {
    return {
      total: this.errors.length,
      recent: this.errors.slice(-10),
      byType: this.groupErrorsByType()
    };
  }

  private groupErrorsByType() {
    const groups: Record<string, number> = {};
    this.errors.forEach(({ error }) => {
      const type = error.constructor.name;
      groups[type] = (groups[type] || 0) + 1;
    });
    return groups;
  }
}
```

---

## 🆘 Getting Help

If you're still experiencing issues:

1. **Check the examples:** Review the [examples](../examples/) for similar use cases
2. **Enable debugging:** Use the debugging tools above to gather more information
3. **Create a minimal reproduction:** Isolate the problem in a small test case
4. **Check GitHub issues:** Search for similar problems in the [issue tracker](https://github.com/StandartCoder/azubiheft-api/issues)
5. **Report the issue:** Create a new issue with:
   - Your environment (Node.js version, OS, etc.)
   - Minimal code that reproduces the issue
   - Error messages and stack traces
   - Debug logs if available

Remember to **never share your actual credentials** when reporting issues!