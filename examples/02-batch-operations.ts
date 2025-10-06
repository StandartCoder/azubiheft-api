/**
 * 📦 Batch Operations Example
 *
 * This example demonstrates how to work with multiple reports efficiently:
 * - Creating entries for multiple days
 * - Bulk report submission
 * - Batch deletion and cleanup
 * - Performance optimization strategies
 */

import {
  Session,
  Entry,
  EntryType,
  TimeHelper,
  ApiError,
  NotFoundError
} from '../src/index.js';

interface DailyTemplate {
  activities: Array<{
    message: string;
    timeSpent: string;
    type: EntryType;
  }>;
}

// Weekly templates for different types of work
const weeklyTemplates: Record<string, DailyTemplate> = {
  development: {
    activities: [
      {
        message: 'Morning standup meeting and sprint planning',
        timeSpent: '00:30',
        type: EntryType.BETRIEB
      },
      {
        message: 'Feature development - implementing new user interface components',
        timeSpent: '05:30',
        type: EntryType.BETRIEB
      },
      {
        message: 'Code review and testing - reviewing team member pull requests',
        timeSpent: '01:30',
        type: EntryType.BETRIEB
      },
      {
        message: 'Documentation and knowledge sharing session',
        timeSpent: '00:30',
        type: EntryType.BETRIEB
      }
    ]
  },
  school: {
    activities: [
      {
        message: 'Software Engineering lecture - design patterns and architecture',
        timeSpent: '04:00',
        type: EntryType.SCHULE
      },
      {
        message: 'Database Systems practical - SQL optimization and indexing',
        timeSpent: '02:00',
        type: EntryType.SCHULE
      },
      {
        message: 'Project work - team assignment on web application development',
        timeSpent: '02:00',
        type: EntryType.SCHULE
      }
    ]
  },
  mixed: {
    activities: [
      {
        message: 'Morning development work - bug fixes and feature implementation',
        timeSpent: '04:00',
        type: EntryType.BETRIEB
      },
      {
        message: 'Afternoon vocational school - computer science theory',
        timeSpent: '04:00',
        type: EntryType.SCHULE
      }
    ]
  }
};

async function batchOperationsExample() {
  console.log('📦 Starting Batch Operations Example\n');

  const session = new Session();

  try {
    // Login
    console.log('🔐 Logging in...');
    await session.login({
      username: process.env.AZUBIHEFT_USERNAME || 'your-username',
      password: process.env.AZUBIHEFT_PASSWORD || 'your-password'
    });
    console.log('✅ Login successful!\n');

    // Generate entries for a full work week
    console.log('📅 Generating entries for a work week...');
    const entries = generateWeekEntries();
    console.log(`📊 Generated ${entries.length} entries for ${getDaysCount(entries)} days\n`);

    // Show summary before submission
    showEntriesSummary(entries);

    // Batch submit all entries
    console.log('📤 Submitting all entries in batch...');
    const startTime = Date.now();

    try {
      await session.writeReports(entries);
      const endTime = Date.now();
      console.log(`✅ Batch submission completed in ${endTime - startTime}ms\n`);
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`❌ API Error during batch submission: ${error.message}`);
        console.error(`   Status Code: ${error.statusCode}`);
      }
      throw error;
    }

    // Verify submissions by reading back reports
    console.log('🔍 Verifying submissions...');
    await verifySubmissions(session, entries);

    // Demonstrate batch cleanup (commented out by default)
    const shouldCleanup = process.argv.includes('--cleanup');
    if (shouldCleanup) {
      console.log('🧹 Performing batch cleanup...');
      await performBatchCleanup(session, entries);
    } else {
      console.log('💡 Run with --cleanup flag to demonstrate batch deletion');
    }

    console.log('\n🎉 Batch operations example completed successfully!');

  } catch (error) {
    console.error('❌ Error in batch operations:', error.message);
    throw error;
  } finally {
    await session.logout();
    console.log('👋 Logged out successfully');
  }
}

function generateWeekEntries(): Entry[] {
  const entries: Entry[] = [];
  const startDate = getMonday(new Date()); // Start from last Monday

  // Generate 5 work days
  for (let day = 0; day < 5; day++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + day);

    // Choose template based on day
    let template: DailyTemplate;
    if (day === 1 || day === 3) { // Tuesday and Thursday - school days
      template = weeklyTemplates.school;
    } else if (day === 2) { // Wednesday - mixed day
      template = weeklyTemplates.mixed;
    } else { // Monday and Friday - full development days
      template = weeklyTemplates.development;
    }

    // Create entries for this day
    template.activities.forEach((activity, index) => {
      const message = `${activity.message} [Day ${day + 1}, Activity ${index + 1}]`;
      entries.push(new Entry(
        currentDate,
        message,
        activity.timeSpent,
        activity.type
      ));
    });
  }

  return entries;
}

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
  return new Date(d.setDate(diff));
}

function getDaysCount(entries: Entry[]): number {
  const uniqueDates = new Set(
    entries.map(entry => TimeHelper.dateTimeToString(entry.date))
  );
  return uniqueDates.size;
}

function showEntriesSummary(entries: Entry[]) {
  console.log('📋 Weekly Report Summary:');
  console.log('═'.repeat(50));

  const byDate = groupByDate(entries);

  Object.entries(byDate).forEach(([dateStr, dayEntries]) => {
    const date = TimeHelper.stringToDateTime(dateStr);
    const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
    const totalMinutes = dayEntries.reduce((sum, entry) => {
      return sum + TimeHelper.timeStringToMinutes(entry.timeSpent);
    }, 0);
    const totalTime = TimeHelper.minutesToTimeString(totalMinutes);

    console.log(`\n📅 ${dayName} (${date.toLocaleDateString()})`);
    console.log(`⏱️  Total time: ${totalTime}`);

    dayEntries.forEach((entry, index) => {
      const typeEmoji = getTypeEmoji(entry.type);
      console.log(`   ${index + 1}. ${typeEmoji} ${entry.timeSpent} - ${entry.message.substring(0, 60)}${entry.message.length > 60 ? '...' : ''}`);
    });
  });

  console.log('\n' + '═'.repeat(50));

  // Overall statistics
  const totalEntries = entries.length;
  const totalMinutes = entries.reduce((sum, entry) => {
    return sum + TimeHelper.timeStringToMinutes(entry.timeSpent);
  }, 0);
  const totalTime = TimeHelper.minutesToTimeString(totalMinutes);

  console.log(`📊 Summary: ${totalEntries} entries, ${totalTime} total time\n`);
}

function groupByDate(entries: Entry[]): Record<string, Entry[]> {
  return entries.reduce((groups, entry) => {
    const dateStr = TimeHelper.dateTimeToString(entry.date);
    if (!groups[dateStr]) {
      groups[dateStr] = [];
    }
    groups[dateStr].push(entry);
    return groups;
  }, {} as Record<string, Entry[]>);
}

function getTypeEmoji(type: number): string {
  switch (type) {
    case EntryType.BETRIEB: return '🏢';
    case EntryType.SCHULE: return '🎓';
    case EntryType.UBA: return '🔧';
    case EntryType.URLAUB: return '🏖️';
    case EntryType.FEIERTAG: return '🎉';
    case EntryType.ARBEITSUNFAHIG: return '🤒';
    case EntryType.FREI: return '🆓';
    default: return '📝';
  }
}

async function verifySubmissions(session: Session, originalEntries: Entry[]) {
  const verificationResults = {
    success: 0,
    failed: 0,
    details: [] as string[]
  };

  const byDate = groupByDate(originalEntries);

  for (const [dateStr, expectedEntries] of Object.entries(byDate)) {
    try {
      const date = TimeHelper.stringToDateTime(dateStr);
      const actualReports = await session.getReport(date);

      const expectedCount = expectedEntries.length;
      const actualCount = actualReports.length;

      if (actualCount >= expectedCount) {
        verificationResults.success++;
        verificationResults.details.push(`✅ ${dateStr}: Found ${actualCount}/${expectedCount} reports`);
      } else {
        verificationResults.failed++;
        verificationResults.details.push(`❌ ${dateStr}: Found only ${actualCount}/${expectedCount} reports`);
      }

    } catch (error) {
      verificationResults.failed++;
      verificationResults.details.push(`❌ ${dateStr}: Verification failed - ${error.message}`);
    }
  }

  console.log('🔍 Verification Results:');
  verificationResults.details.forEach(detail => console.log(`   ${detail}`));
  console.log(`📊 Summary: ${verificationResults.success} successful, ${verificationResults.failed} failed\n`);
}

async function performBatchCleanup(session: Session, entries: Entry[]) {
  console.log('⚠️ WARNING: This will delete all reports for the generated dates!');
  console.log('🔄 Starting cleanup in 3 seconds...');

  // Give user time to cancel
  await new Promise(resolve => setTimeout(resolve, 3000));

  const byDate = groupByDate(entries);
  let deletedCount = 0;

  for (const [dateStr] of Object.entries(byDate)) {
    try {
      const date = TimeHelper.stringToDateTime(dateStr);
      await session.deleteReport(date);
      deletedCount++;
      console.log(`🗑️ Deleted reports for ${dateStr}`);
    } catch (error) {
      if (error instanceof NotFoundError) {
        console.log(`💭 No reports found for ${dateStr} (already clean)`);
      } else {
        console.error(`❌ Failed to delete reports for ${dateStr}: ${error.message}`);
      }
    }
  }

  console.log(`🧹 Cleanup completed: ${deletedCount} days cleaned`);
}

// Performance monitoring utilities
class PerformanceMonitor {
  private startTime: number = 0;
  private checkpoints: Array<{ name: string; time: number }> = [];

  start() {
    this.startTime = Date.now();
    this.checkpoints = [];
  }

  checkpoint(name: string) {
    this.checkpoints.push({ name, time: Date.now() - this.startTime });
  }

  report() {
    console.log('⏱️ Performance Report:');
    this.checkpoints.forEach((checkpoint, index) => {
      const previousTime = index > 0 ? this.checkpoints[index - 1].time : 0;
      const duration = checkpoint.time - previousTime;
      console.log(`   ${checkpoint.name}: ${duration}ms (total: ${checkpoint.time}ms)`);
    });
  }
}

// Export for use in other examples
export { batchOperationsExample, generateWeekEntries, weeklyTemplates };

// Run the example
if (import.meta.url === `file://${process.argv[1]}`) {
  batchOperationsExample().catch(error => {
    console.error('💥 Batch operations example failed:', error);
    process.exit(1);
  });
}