/**
 * ⏰ Time Calculations Example
 *
 * This example demonstrates comprehensive time management features:
 * - Complex time arithmetic and validation
 * - Time tracking and analysis
 * - Working with German calendar weeks
 * - Time zone handling and business logic
 * - Performance time calculations
 * - Time-based reporting and analytics
 */

import {
  TimeHelper,
  Session,
  Entry,
  EntryType,
  ValueTooLargeError
} from '../src/index.js';

interface TimeEntry {
  date: Date;
  startTime: string;
  endTime: string;
  breakTime: string;
  description: string;
  category: string;
}

interface WeeklyTimesheet {
  weekNumber: number;
  year: number;
  entries: TimeEntry[];
  totalHours: string;
  overtimeHours: string;
  targetHours: string;
}

interface TimeAnalytics {
  averageDaily: string;
  totalWeekly: string;
  efficiency: number;
  patterns: Record<string, any>;
  insights: string[];
}

class TimeTracker {
  private entries: TimeEntry[] = [];
  private standardWorkingHours = '08:00';
  private maxDailyHours = '10:00';

  addTimeEntry(entry: TimeEntry): void {
    // Validate time entry
    this.validateTimeEntry(entry);
    this.entries.push(entry);
  }

  private validateTimeEntry(entry: TimeEntry): void {
    // Validate time formats
    TimeHelper.validateTimeString(entry.startTime);
    TimeHelper.validateTimeString(entry.endTime);
    TimeHelper.validateTimeString(entry.breakTime);

    // Validate logical constraints
    const startMinutes = TimeHelper.timeStringToMinutes(entry.startTime);
    const endMinutes = TimeHelper.timeStringToMinutes(entry.endTime);
    const breakMinutes = TimeHelper.timeStringToMinutes(entry.breakTime);

    if (endMinutes <= startMinutes) {
      throw new Error('End time must be after start time');
    }

    const workMinutes = endMinutes - startMinutes - breakMinutes;
    if (workMinutes <= 0) {
      throw new Error('Work time must be positive after breaks');
    }

    const workTime = TimeHelper.minutesToTimeString(workMinutes);
    try {
      TimeHelper.validateTimeString(workTime);
    } catch (error) {
      if (error instanceof ValueTooLargeError) {
        throw new Error(`Work time exceeds maximum allowed: ${workTime}`);
      }
      throw error;
    }
  }

  calculateWorkingTime(entry: TimeEntry): string {
    const startMinutes = TimeHelper.timeStringToMinutes(entry.startTime);
    const endMinutes = TimeHelper.timeStringToMinutes(entry.endTime);
    const breakMinutes = TimeHelper.timeStringToMinutes(entry.breakTime);

    const workMinutes = endMinutes - startMinutes - breakMinutes;
    return TimeHelper.minutesToTimeString(workMinutes);
  }

  generateWeeklyTimesheet(week: number, year: number): WeeklyTimesheet {
    const weekEntries = this.entries.filter(entry => {
      const entryWeek = TimeHelper.getISOWeek(entry.date);
      return entryWeek.week === week && entryWeek.year === year;
    });

    const totalMinutes = weekEntries.reduce((sum, entry) => {
      const workTime = this.calculateWorkingTime(entry);
      return sum + TimeHelper.timeStringToMinutes(workTime);
    }, 0);

    const targetMinutes = 5 * TimeHelper.timeStringToMinutes(this.standardWorkingHours); // 5 days
    const overtimeMinutes = Math.max(0, totalMinutes - targetMinutes);

    return {
      weekNumber: week,
      year,
      entries: weekEntries,
      totalHours: TimeHelper.minutesToTimeString(totalMinutes),
      overtimeHours: TimeHelper.minutesToTimeString(overtimeMinutes),
      targetHours: TimeHelper.minutesToTimeString(targetMinutes)
    };
  }

  analyzeTimePatterns(): TimeAnalytics {
    if (this.entries.length === 0) {
      return {
        averageDaily: '00:00',
        totalWeekly: '00:00',
        efficiency: 0,
        patterns: {},
        insights: ['No time entries to analyze']
      };
    }

    const totalMinutes = this.entries.reduce((sum, entry) => {
      const workTime = this.calculateWorkingTime(entry);
      return sum + TimeHelper.timeStringToMinutes(workTime);
    }, 0);

    const uniqueDays = new Set(this.entries.map(e => e.date.toDateString())).size;
    const averageDailyMinutes = Math.round(totalMinutes / uniqueDays);

    // Analyze patterns
    const patterns = this.analyzePatterns();
    const insights = this.generateInsights(patterns, averageDailyMinutes);

    return {
      averageDaily: TimeHelper.minutesToTimeString(averageDailyMinutes),
      totalWeekly: TimeHelper.minutesToTimeString(totalMinutes),
      efficiency: this.calculateEfficiency(averageDailyMinutes),
      patterns,
      insights
    };
  }

  private analyzePatterns(): Record<string, any> {
    const patterns: Record<string, any> = {
      hourDistribution: {},
      categoryDistribution: {},
      dayOfWeekDistribution: {},
      breakPatterns: {}
    };

    this.entries.forEach(entry => {
      // Hour distribution
      const hour = parseInt(entry.startTime.split(':')[0]);
      patterns.hourDistribution[hour] = (patterns.hourDistribution[hour] || 0) + 1;

      // Category distribution
      patterns.categoryDistribution[entry.category] = (patterns.categoryDistribution[entry.category] || 0) + 1;

      // Day of week distribution
      const dayName = entry.date.toLocaleDateString('en', { weekday: 'long' });
      patterns.dayOfWeekDistribution[dayName] = (patterns.dayOfWeekDistribution[dayName] || 0) + 1;

      // Break patterns
      const breakMinutes = TimeHelper.timeStringToMinutes(entry.breakTime);
      const breakRange = breakMinutes < 30 ? 'short' : breakMinutes < 60 ? 'medium' : 'long';
      patterns.breakPatterns[breakRange] = (patterns.breakPatterns[breakRange] || 0) + 1;
    });

    return patterns;
  }

  private generateInsights(patterns: Record<string, any>, averageDailyMinutes: number): string[] {
    const insights: string[] = [];

    // Work hour insights
    const standardMinutes = TimeHelper.timeStringToMinutes(this.standardWorkingHours);
    if (averageDailyMinutes > standardMinutes) {
      const overtimeDaily = TimeHelper.minutesToTimeString(averageDailyMinutes - standardMinutes);
      insights.push(`Average daily overtime: ${overtimeDaily}`);
    } else if (averageDailyMinutes < standardMinutes) {
      const shortfallDaily = TimeHelper.minutesToTimeString(standardMinutes - averageDailyMinutes);
      insights.push(`Average daily shortfall: ${shortfallDaily}`);
    }

    // Start time insights
    const hourDist = patterns.hourDistribution;
    const mostCommonHour = Object.keys(hourDist).reduce((a, b) => hourDist[a] > hourDist[b] ? a : b);
    insights.push(`Most common start time: ${mostCommonHour}:00`);

    // Category insights
    const categoryDist = patterns.categoryDistribution;
    const topCategory = Object.keys(categoryDist).reduce((a, b) => categoryDist[a] > categoryDist[b] ? a : b);
    insights.push(`Most frequent activity: ${topCategory}`);

    // Break pattern insights
    const breakDist = patterns.breakPatterns;
    if (breakDist.short > (breakDist.medium || 0) + (breakDist.long || 0)) {
      insights.push('Tendency towards shorter breaks - consider longer rest periods');
    }

    return insights;
  }

  private calculateEfficiency(averageDailyMinutes: number): number {
    const standardMinutes = TimeHelper.timeStringToMinutes(this.standardWorkingHours);
    const efficiency = Math.min(100, (averageDailyMinutes / standardMinutes) * 100);
    return Math.round(efficiency);
  }
}

class GermanWorkingTimeCalculator {
  // German working time regulations
  private static readonly MAX_DAILY_HOURS = 8;
  private static readonly MAX_WEEKLY_HOURS = 40;
  private static readonly MAX_OVERTIME_DAILY = 2;
  private static readonly MIN_BREAK_6H = 30; // 30 minutes break for 6+ hour workday
  private static readonly MIN_BREAK_9H = 45; // 45 minutes break for 9+ hour workday

  static validateWorkingTime(workingMinutes: number, breakMinutes: number): {
    valid: boolean;
    violations: string[];
    recommendations: string[];
  } {
    const violations: string[] = [];
    const recommendations: string[] = [];

    const workingHours = workingMinutes / 60;

    // Check maximum daily hours
    if (workingHours > this.MAX_DAILY_HOURS + this.MAX_OVERTIME_DAILY) {
      violations.push(`Exceeds maximum daily working time: ${workingHours.toFixed(1)}h > ${this.MAX_DAILY_HOURS + this.MAX_OVERTIME_DAILY}h`);
    }

    // Check break requirements
    if (workingHours >= 9 && breakMinutes < this.MIN_BREAK_9H) {
      violations.push(`Insufficient break time for 9+ hour workday: ${breakMinutes}min < ${this.MIN_BREAK_9H}min required`);
    } else if (workingHours >= 6 && breakMinutes < this.MIN_BREAK_6H) {
      violations.push(`Insufficient break time for 6+ hour workday: ${breakMinutes}min < ${this.MIN_BREAK_6H}min required`);
    }

    // Generate recommendations
    if (workingHours > this.MAX_DAILY_HOURS) {
      recommendations.push('Consider reducing daily working hours to standard 8 hours');
    }

    if (workingHours >= 6 && breakMinutes < this.MIN_BREAK_6H) {
      recommendations.push(`Take at least ${this.MIN_BREAK_6H} minutes break for workdays 6+ hours`);
    }

    return {
      valid: violations.length === 0,
      violations,
      recommendations
    };
  }

  static calculateWeeklyCompliance(timesheet: WeeklyTimesheet): {
    compliant: boolean;
    weeklyHours: number;
    issues: string[];
  } {
    const totalMinutes = TimeHelper.timeStringToMinutes(timesheet.totalHours);
    const weeklyHours = totalMinutes / 60;
    const issues: string[] = [];

    if (weeklyHours > this.MAX_WEEKLY_HOURS) {
      issues.push(`Weekly hours exceed limit: ${weeklyHours.toFixed(1)}h > ${this.MAX_WEEKLY_HOURS}h`);
    }

    // Check individual days
    timesheet.entries.forEach(entry => {
      const workingTime = new TimeTracker().calculateWorkingTime(entry);
      const workingMinutes = TimeHelper.timeStringToMinutes(workingTime);
      const breakMinutes = TimeHelper.timeStringToMinutes(entry.breakTime);

      const validation = this.validateWorkingTime(workingMinutes, breakMinutes);
      if (!validation.valid) {
        issues.push(`${entry.date.toDateString()}: ${validation.violations.join(', ')}`);
      }
    });

    return {
      compliant: issues.length === 0,
      weeklyHours,
      issues
    };
  }
}

async function timeCalculationsExample() {
  console.log('⏰ Starting Time Calculations Example\n');

  // Demonstrate basic time operations
  console.log('🔢 Basic Time Operations:');
  console.log('═'.repeat(50));
  demonstrateBasicTimeOperations();

  // Demonstrate time tracking
  console.log('\n📊 Time Tracking and Analysis:');
  console.log('═'.repeat(50));
  const tracker = demonstrateTimeTracking();

  // Demonstrate German working time compliance
  console.log('\n🇩🇪 German Working Time Compliance:');
  console.log('═'.repeat(50));
  demonstrateComplianceChecking(tracker);

  // Demonstrate integration with azubiheft-api
  console.log('\n🔗 Integration with Azubiheft API:');
  console.log('═'.repeat(50));
  await demonstrateApiIntegration(tracker);

  // Advanced time analytics
  console.log('\n📈 Advanced Time Analytics:');
  console.log('═'.repeat(50));
  demonstrateAdvancedAnalytics(tracker);

  console.log('\n🎉 Time calculations example completed!');
}

function demonstrateBasicTimeOperations() {
  console.log('➕ Time Addition:');
  try {
    const time1 = '04:30';
    const time2 = '03:45';
    const sum = TimeHelper.addTimeStrings(time1, time2);
    console.log(`   ${time1} + ${time2} = ${sum}`);

    const time3 = '15:30';
    const time4 = '04:15';
    const sum2 = TimeHelper.addTimeStrings(time3, time4);
    console.log(`   ${time3} + ${time4} = ${sum2}`);
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }

  console.log('\n➖ Time Subtraction:');
  try {
    const time1 = '08:30';
    const time2 = '02:15';
    const diff = TimeHelper.subtractTimeStrings(time1, time2);
    console.log(`   ${time1} - ${time2} = ${diff}`);
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }

  console.log('\n🔄 Time Conversions:');
  const testTime = '08:45';
  const minutes = TimeHelper.timeStringToMinutes(testTime);
  const backToTime = TimeHelper.minutesToTimeString(minutes);
  console.log(`   ${testTime} → ${minutes} minutes → ${backToTime}`);

  console.log('\n📅 Date Operations:');
  const today = new Date();
  const dateStr = TimeHelper.dateTimeToString(today);
  const weekInfo = TimeHelper.getISOWeek(today);
  console.log(`   Today: ${today.toDateString()}`);
  console.log(`   Formatted: ${dateStr}`);
  console.log(`   ISO Week: ${weekInfo.week}/${weekInfo.year}`);

  console.log('\n⚠️ Error Handling:');
  try {
    TimeHelper.addTimeStrings('18:00', '02:30'); // This exceeds 19:59 limit
  } catch (error) {
    console.log(`   ✅ Caught expected error: ${error.message}`);
  }
}

function demonstrateTimeTracking(): TimeTracker {
  const tracker = new TimeTracker();

  // Add sample time entries for a week
  const entries: TimeEntry[] = [
    {
      date: new Date('2024-01-15'), // Monday
      startTime: '08:00',
      endTime: '17:00',
      breakTime: '01:00',
      description: 'Full stack development work',
      category: 'Development'
    },
    {
      date: new Date('2024-01-16'), // Tuesday
      startTime: '08:30',
      endTime: '16:30',
      breakTime: '00:30',
      description: 'School day - software engineering',
      category: 'Education'
    },
    {
      date: new Date('2024-01-17'), // Wednesday
      startTime: '09:00',
      endTime: '18:00',
      breakTime: '01:30',
      description: 'API development and testing',
      category: 'Development'
    },
    {
      date: new Date('2024-01-18'), // Thursday
      startTime: '08:00',
      endTime: '16:00',
      breakTime: '00:45',
      description: 'Learning session - TypeScript advanced patterns',
      category: 'Learning'
    },
    {
      date: new Date('2024-01-19'), // Friday
      startTime: '08:15',
      endTime: '17:15',
      breakTime: '01:00',
      description: 'Code review and documentation',
      category: 'Development'
    }
  ];

  console.log('📝 Adding time entries:');
  entries.forEach((entry, index) => {
    try {
      tracker.addTimeEntry(entry);
      const workTime = tracker.calculateWorkingTime(entry);
      console.log(`   ${index + 1}. ${entry.date.toDateString()}: ${workTime} (${entry.category})`);
    } catch (error) {
      console.log(`   ❌ Entry ${index + 1} failed: ${error.message}`);
    }
  });

  // Generate timesheet
  const weekInfo = TimeHelper.getISOWeek(new Date('2024-01-15'));
  const timesheet = tracker.generateWeeklyTimesheet(weekInfo.week, weekInfo.year);

  console.log('\n📋 Weekly Timesheet Summary:');
  console.log(`   Week: ${timesheet.weekNumber}/${timesheet.year}`);
  console.log(`   Total Hours: ${timesheet.totalHours}`);
  console.log(`   Target Hours: ${timesheet.targetHours}`);
  console.log(`   Overtime: ${timesheet.overtimeHours}`);

  return tracker;
}

function demonstrateComplianceChecking(tracker: TimeTracker) {
  const weekInfo = TimeHelper.getISOWeek(new Date('2024-01-15'));
  const timesheet = tracker.generateWeeklyTimesheet(weekInfo.week, weekInfo.year);

  console.log('🔍 Checking compliance with German working time regulations:');

  const compliance = GermanWorkingTimeCalculator.calculateWeeklyCompliance(timesheet);

  console.log(`   📊 Weekly Hours: ${compliance.weeklyHours.toFixed(1)}h`);
  console.log(`   ✅ Compliant: ${compliance.compliant ? 'Yes' : 'No'}`);

  if (compliance.issues.length > 0) {
    console.log('   ⚠️ Issues found:');
    compliance.issues.forEach(issue => console.log(`     • ${issue}`));
  }

  // Check individual entries
  console.log('\n🔍 Daily Compliance Check:');
  timesheet.entries.forEach(entry => {
    const workingTime = tracker.calculateWorkingTime(entry);
    const workingMinutes = TimeHelper.timeStringToMinutes(workingTime);
    const breakMinutes = TimeHelper.timeStringToMinutes(entry.breakTime);

    const validation = GermanWorkingTimeCalculator.validateWorkingTime(workingMinutes, breakMinutes);

    console.log(`   ${entry.date.toDateString()}: ${validation.valid ? '✅' : '❌'} ${workingTime}`);
    if (!validation.valid) {
      validation.violations.forEach(v => console.log(`     ⚠️ ${v}`));
    }
    if (validation.recommendations.length > 0) {
      validation.recommendations.forEach(r => console.log(`     💡 ${r}`));
    }
  });
}

async function demonstrateApiIntegration(tracker: TimeTracker) {
  console.log('🔗 Converting time tracking to azubiheft entries...');

  const weekInfo = TimeHelper.getISOWeek(new Date('2024-01-15'));
  const timesheet = tracker.generateWeeklyTimesheet(weekInfo.week, weekInfo.year);

  const apiEntries: Entry[] = [];

  timesheet.entries.forEach(timeEntry => {
    const workingTime = tracker.calculateWorkingTime(timeEntry);

    // Determine entry type based on category
    let entryType = EntryType.BETRIEB;
    if (timeEntry.category === 'Education' || timeEntry.category === 'Learning') {
      entryType = EntryType.SCHULE;
    }

    // Create enhanced description
    const enhancedDescription = `${timeEntry.description}. Working time: ${timeEntry.startTime} - ${timeEntry.endTime} (Break: ${timeEntry.breakTime})`;

    const entry = new Entry(
      timeEntry.date,
      enhancedDescription,
      workingTime,
      entryType
    );

    apiEntries.push(entry);
    console.log(`   ✅ Created entry: ${workingTime} - ${timeEntry.description.substring(0, 40)}...`);
  });

  console.log(`\n📊 Generated ${apiEntries.length} azubiheft entries from time tracking data`);

  // Show summary
  const totalMinutes = apiEntries.reduce((sum, entry) => {
    return sum + TimeHelper.timeStringToMinutes(entry.timeSpent);
  }, 0);

  console.log(`📈 Summary:`);
  console.log(`   Total tracked time: ${TimeHelper.minutesToTimeString(totalMinutes)}`);
  console.log(`   Average per day: ${TimeHelper.minutesToTimeString(Math.round(totalMinutes / apiEntries.length))}`);

  // Note: In a real scenario, you would submit these to azubiheft
  console.log(`💡 To submit to azubiheft: await session.writeReports(apiEntries)`);
}

function demonstrateAdvancedAnalytics(tracker: TimeTracker) {
  const analytics = tracker.analyzeTimePatterns();

  console.log('📊 Time Analytics Results:');
  console.log(`   Average Daily: ${analytics.averageDaily}`);
  console.log(`   Total Weekly: ${analytics.totalWeekly}`);
  console.log(`   Efficiency: ${analytics.efficiency}%`);

  console.log('\n🔍 Pattern Analysis:');
  console.log('   Start Time Distribution:');
  Object.entries(analytics.patterns.hourDistribution).forEach(([hour, count]) => {
    console.log(`     ${hour}:00 → ${count} times`);
  });

  console.log('\n   Category Distribution:');
  Object.entries(analytics.patterns.categoryDistribution).forEach(([category, count]) => {
    console.log(`     ${category} → ${count} times`);
  });

  console.log('\n💡 Insights:');
  analytics.insights.forEach(insight => console.log(`   • ${insight}`));
}

export {
  timeCalculationsExample,
  TimeTracker,
  GermanWorkingTimeCalculator,
  TimeEntry,
  WeeklyTimesheet,
  TimeAnalytics
};

// Run the example
if (import.meta.url === `file://${process.argv[1]}`) {
  timeCalculationsExample().catch(error => {
    console.error('💥 Time calculations example failed:', error);
    process.exit(1);
  });
}