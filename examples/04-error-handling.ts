/**
 * 🚨 Error Handling Example
 *
 * This example demonstrates comprehensive error handling strategies:
 * - Custom error types and type guards
 * - Retry mechanisms with exponential backoff
 * - Circuit breaker pattern
 * - Error recovery strategies
 * - Logging and monitoring
 */

import {
  Session,
  Entry,
  EntryType,
  AuthError,
  NotLoggedInError,
  ValueTooLargeError,
  ApiError,
  ParseError,
  NetworkError,
  NotFoundError,
  isAuthError,
  isNotLoggedInError,
  isValueTooLargeError
} from '../src/index.js';

interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  exponentialBase: number;
}

interface CircuitBreakerConfig {
  failureThreshold: number;
  recoveryTimeout: number;
  monitoringWindow: number;
}

enum CircuitBreakerState {
  CLOSED = 'CLOSED',     // Normal operation
  OPEN = 'OPEN',         // Failing, rejecting requests
  HALF_OPEN = 'HALF_OPEN' // Testing if service recovered
}

class CircuitBreaker {
  private state = CircuitBreakerState.CLOSED;
  private failures = 0;
  private lastFailureTime = 0;
  private successes = 0;

  constructor(private config: CircuitBreakerConfig) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === CircuitBreakerState.OPEN) {
      if (Date.now() - this.lastFailureTime > this.config.recoveryTimeout) {
        this.state = CircuitBreakerState.HALF_OPEN;
        console.log('🔄 Circuit breaker moving to HALF_OPEN state');
      } else {
        throw new Error('Circuit breaker is OPEN - operation rejected');
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    this.failures = 0;
    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.successes++;
      if (this.successes >= 3) { // Require 3 successes to fully recover
        this.state = CircuitBreakerState.CLOSED;
        this.successes = 0;
        console.log('✅ Circuit breaker recovered - state: CLOSED');
      }
    }
  }

  private onFailure() {
    this.failures++;
    this.lastFailureTime = Date.now();

    if (this.failures >= this.config.failureThreshold) {
      this.state = CircuitBreakerState.OPEN;
      console.log('🔴 Circuit breaker opened due to failures');
    }
  }

  getState(): CircuitBreakerState {
    return this.state;
  }
}

class ErrorLogger {
  private errors: Array<{
    timestamp: Date;
    type: string;
    message: string;
    operation: string;
    stack?: string;
  }> = [];

  log(error: Error, operation: string) {
    this.errors.push({
      timestamp: new Date(),
      type: error.constructor.name,
      message: error.message,
      operation,
      stack: error.stack
    });

    // In production, send to monitoring service
    console.log(`📊 Error logged: ${error.constructor.name} in ${operation}`);
  }

  getErrorStats(): Record<string, number> {
    const stats: Record<string, number> = {};
    for (const error of this.errors) {
      stats[error.type] = (stats[error.type] || 0) + 1;
    }
    return stats;
  }

  getRecentErrors(minutes: number = 60): typeof this.errors {
    const cutoff = new Date(Date.now() - minutes * 60 * 1000);
    return this.errors.filter(e => e.timestamp > cutoff);
  }
}

async function errorHandlingExample() {
  console.log('🚨 Starting Error Handling Example\n');

  const session = new Session();
  const errorLogger = new ErrorLogger();
  const circuitBreaker = new CircuitBreaker({
    failureThreshold: 3,
    recoveryTimeout: 30000, // 30 seconds
    monitoringWindow: 60000  // 1 minute
  });

  // Demonstrate different error scenarios
  console.log('🎭 Demonstrating various error scenarios...\n');

  // Scenario 1: Authentication errors
  await demonstrateAuthErrors(session, errorLogger);

  // Scenario 2: API and network errors
  await demonstrateApiErrors(session, errorLogger, circuitBreaker);

  // Scenario 3: Validation errors
  await demonstrateValidationErrors();

  // Scenario 4: Recovery strategies
  await demonstrateRecoveryStrategies(session, errorLogger);

  // Show error statistics
  console.log('\n📊 Error Statistics:');
  const stats = errorLogger.getErrorStats();
  Object.entries(stats).forEach(([type, count]) => {
    console.log(`   ${type}: ${count} occurrences`);
  });

  console.log('\n🎉 Error handling example completed!');
}

async function demonstrateAuthErrors(session: Session, logger: ErrorLogger) {
  console.log('🔐 Scenario 1: Authentication Errors');
  console.log('─'.repeat(40));

  // Test invalid credentials
  try {
    await session.login({
      username: 'invalid_user',
      password: 'wrong_password'
    });
  } catch (error) {
    if (isAuthError(error)) {
      console.log('✅ Caught AuthError as expected:', error.message);
      logger.log(error, 'invalid_login');

      // Demonstrate proper error handling
      console.log('🔄 Implementing proper error handling...');
      const success = await handleAuthError(session, {
        username: process.env.AZUBIHEFT_USERNAME || 'your-username',
        password: process.env.AZUBIHEFT_PASSWORD || 'your-password'
      });

      if (success) {
        console.log('✅ Authentication recovered successfully');
      }
    }
  }

  // Test operations without login
  try {
    const tempSession = new Session();
    await tempSession.getSubjects();
  } catch (error) {
    if (isNotLoggedInError(error)) {
      console.log('✅ Caught NotLoggedInError as expected:', error.message);
      logger.log(error, 'operation_without_login');
    }
  }

  console.log();
}

async function demonstrateApiErrors(session: Session, logger: ErrorLogger, circuitBreaker: CircuitBreaker) {
  console.log('📡 Scenario 2: API and Network Errors');
  console.log('─'.repeat(40));

  // Simulate network timeout
  const shortTimeoutSession = new Session({ timeout: 1 }); // 1ms timeout

  try {
    await circuitBreaker.execute(async () => {
      await shortTimeoutSession.login({
        username: 'test',
        password: 'test'
      });
    });
  } catch (error) {
    console.log('✅ Caught timeout error with circuit breaker');
    logger.log(error instanceof Error ? error : new Error(String(error)), 'timeout_test');
  }

  // Test with retry mechanism
  console.log('🔄 Testing retry mechanism...');
  const success = await retryWithBackoff(
    async () => {
      // This will likely fail, demonstrating retry logic
      await shortTimeoutSession.getSubjects();
    },
    {
      maxRetries: 3,
      baseDelay: 1000,
      maxDelay: 5000,
      exponentialBase: 2
    },
    logger
  );

  console.log(`Retry result: ${success ? 'Success' : 'Failed after all retries'}`);
  console.log();
}

async function demonstrateValidationErrors() {
  console.log('🔍 Scenario 3: Validation Errors');
  console.log('─'.repeat(40));

  // Test invalid time format
  try {
    const invalidEntry = new Entry(
      new Date(),
      'Test message',
      '25:00', // Invalid time > 24 hours
      EntryType.BETRIEB
    );
    invalidEntry.validate();
  } catch (error) {
    if (isValueTooLargeError(error)) {
      console.log('✅ Caught ValueTooLargeError as expected:', error.message);
    }
  }

  // Test invalid entry data
  try {
    const invalidEntry = new Entry(
      new Date(),
      '', // Empty message
      '08:00',
      EntryType.BETRIEB
    );
    invalidEntry.validate();
  } catch (error) {
    console.log('✅ Caught validation error for empty message:', error.message);
  }

  // Test invalid date
  try {
    const invalidEntry = new Entry(
      new Date('invalid-date'),
      'Test message',
      '08:00',
      EntryType.BETRIEB
    );
    invalidEntry.validate();
  } catch (error) {
    console.log('✅ Caught validation error for invalid date:', error.message);
  }

  console.log();
}

async function demonstrateRecoveryStrategies(session: Session, logger: ErrorLogger) {
  console.log('🛠️ Scenario 4: Recovery Strategies');
  console.log('─'.repeat(40));

  // Strategy 1: Graceful degradation
  console.log('📉 Testing graceful degradation...');
  const reportData = await safeGetReport(session, new Date());
  console.log(`Reports retrieved: ${reportData ? reportData.length : 'fallback data used'}`);

  // Strategy 2: Partial failure handling
  console.log('🔀 Testing partial failure handling...');
  const entries = [
    new Entry(new Date(), 'Valid entry 1', '02:00', EntryType.BETRIEB),
    new Entry(new Date(), 'Valid entry 2', '03:00', EntryType.SCHULE),
    // This would cause an error if time validation is strict
  ];

  const results = await submitEntriesWithPartialFailure(session, entries);
  console.log(`Submitted ${results.successful}/${results.total} entries successfully`);

  // Strategy 3: Automatic session recovery
  console.log('🔄 Testing automatic session recovery...');
  await demonstrateSessionRecovery(session);

  console.log();
}

async function handleAuthError(session: Session, credentials: { username: string; password: string }): Promise<boolean> {
  const maxAttempts = 3;
  let attempt = 0;

  while (attempt < maxAttempts) {
    try {
      await session.login(credentials);
      return true;
    } catch (error) {
      attempt++;
      if (isAuthError(error)) {
        console.log(`🔐 Authentication attempt ${attempt}/${maxAttempts} failed`);
        if (attempt === maxAttempts) {
          console.log('❌ All authentication attempts failed');
          return false;
        }
        // Wait before retry (with exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      } else {
        // Non-auth error, don't retry
        throw error;
      }
    }
  }

  return false;
}

async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  config: RetryConfig,
  logger: ErrorLogger
): Promise<T | null> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      const result = await operation();
      if (attempt > 0) {
        console.log(`✅ Operation succeeded on attempt ${attempt + 1}`);
      }
      return result;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      logger.log(lastError, `retry_attempt_${attempt + 1}`);

      if (attempt === config.maxRetries) {
        console.log(`❌ Operation failed after ${config.maxRetries + 1} attempts`);
        break;
      }

      const delay = Math.min(
        config.baseDelay * Math.pow(config.exponentialBase, attempt),
        config.maxDelay
      );

      console.log(`⏳ Retrying in ${delay}ms... (attempt ${attempt + 1}/${config.maxRetries + 1})`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  return null;
}

async function safeGetReport(session: Session, date: Date): Promise<any[] | null> {
  try {
    return await session.getReport(date);
  } catch (error) {
    console.log('⚠️ Failed to get report, using fallback');
    if (error instanceof NotFoundError) {
      return []; // Return empty array for "no reports found"
    } else if (error instanceof NotLoggedInError) {
      console.log('🔐 Session expired, attempting recovery...');
      // In a real app, you'd try to re-login here
      return null;
    } else {
      console.log('❌ Unexpected error, using cached data');
      return null; // Could return cached data here
    }
  }
}

async function submitEntriesWithPartialFailure(
  session: Session,
  entries: Entry[]
): Promise<{ successful: number; total: number; errors: string[] }> {
  const results = {
    successful: 0,
    total: entries.length,
    errors: [] as string[]
  };

  for (const [index, entry] of entries.entries()) {
    try {
      // Validate before submitting
      entry.validate();
      await session.writeReports([entry]);
      results.successful++;
      console.log(`  ✅ Entry ${index + 1} submitted`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      results.errors.push(`Entry ${index + 1}: ${errorMessage}`);
      console.log(`  ❌ Entry ${index + 1} failed: ${errorMessage}`);
    }
  }

  return results;
}

async function demonstrateSessionRecovery(session: Session) {
  try {
    // Simulate session expiry by logging out
    await session.logout();

    // Try to perform an operation (this should fail)
    await session.getSubjects();
  } catch (error) {
    if (isNotLoggedInError(error)) {
      console.log('🔄 Session expired, attempting automatic recovery...');

      // Attempt re-login
      try {
        await session.login({
          username: process.env.AZUBIHEFT_USERNAME || 'your-username',
          password: process.env.AZUBIHEFT_PASSWORD || 'your-password'
        });

        // Retry the operation
        const subjects = await session.getSubjects();
        console.log(`✅ Session recovered, retrieved ${subjects.length} subjects`);
      } catch (recoveryError) {
        console.log('❌ Session recovery failed:', recoveryError.message);
      }
    }
  }
}

// Advanced error boundary for async operations
class AsyncErrorBoundary {
  private errorHandlers: Map<string, (error: Error) => Promise<any>> = new Map();

  registerHandler(errorType: string, handler: (error: Error) => Promise<any>) {
    this.errorHandlers.set(errorType, handler);
  }

  async execute<T>(operation: () => Promise<T>, fallback?: () => T): Promise<T | null> {
    try {
      return await operation();
    } catch (error) {
      const errorType = error.constructor.name;
      const handler = this.errorHandlers.get(errorType);

      if (handler) {
        console.log(`🛠️ Handling ${errorType} with registered handler`);
        return await handler(error instanceof Error ? error : new Error(String(error)));
      } else if (fallback) {
        console.log(`🔄 Using fallback for unhandled ${errorType}`);
        return fallback();
      } else {
        console.log(`❌ No handler found for ${errorType}`);
        throw error;
      }
    }
  }
}

export {
  errorHandlingExample,
  CircuitBreaker,
  ErrorLogger,
  AsyncErrorBoundary,
  retryWithBackoff
};

// Run the example
if (import.meta.url === `file://${process.argv[1]}`) {
  errorHandlingExample().catch(error => {
    console.error('💥 Error handling example failed:', error);
    process.exit(1);
  });
}