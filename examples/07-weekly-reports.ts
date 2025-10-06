/**
 * 📅 Weekly Reports Example
 *
 * This example demonstrates advanced weekly report management:
 * - ISO week calculations and German calendar handling
 * - Weekly report generation and compilation
 * - Multi-week analysis and trending
 * - Holiday and vacation handling
 * - Weekly summary exports
 * - Progress tracking across weeks
 */

import {
  Session,
  Entry,
  EntryType,
  TimeHelper,
  ReportEntry
} from '../src/index.js';

interface WeeklyReport {
  weekNumber: number;
  year: number;
  startDate: Date;
  endDate: Date;
  entries: Entry[];
  summary: WeeklySummary;
}

interface WeeklySummary {
  totalHours: string;
  workHours: string;
  schoolHours: string;
  breakdownByType: Record<string, string>;
  dailyBreakdown: Record<string, string>;
  achievements: string[];
  learningPoints: string[];
}

interface MonthlyTrend {
  month: number;
  year: number;
  weeks: WeeklyReport[];
  totalHours: string;
  averageWeeklyHours: string;
  trends: {
    workVsSchool: number; // Ratio of work to school hours
    consistency: number;  // How consistent the weekly hours are
    growth: number;       // Learning/skill growth indicator
  };
}

class WeeklyReportManager {
  private session: Session;
  private reports: Map<string, WeeklyReport> = new Map();

  constructor(session: Session) {
    this.session = session;
  }

  async generateWeeklyReport(date: Date): Promise<WeeklyReport> {
    const weekInfo = TimeHelper.getISOWeek(date);
    const weekKey = `${weekInfo.year}-W${weekInfo.week.toString().padStart(2, '0')}`;

    console.log(`📅 Generating weekly report for ${weekKey}...`);

    // Calculate week boundaries
    const { startDate, endDate } = this.getWeekBoundaries(weekInfo.week, weekInfo.year);

    // Collect all entries for this week
    const entries = await this.collectWeekEntries(startDate, endDate);

    // Generate comprehensive summary
    const summary = this.generateWeeklySummary(entries, startDate, endDate);

    const report: WeeklyReport = {
      weekNumber: weekInfo.week,
      year: weekInfo.year,
      startDate,
      endDate,
      entries,
      summary
    };

    this.reports.set(weekKey, report);
    return report;
  }

  private getWeekBoundaries(week: number, year: number): { startDate: Date; endDate: Date } {
    // Calculate the start of the week (Monday)
    const jan4 = new Date(year, 0, 4); // January 4th is always in week 1
    const jan4Week = TimeHelper.getISOWeek(jan4).week;
    const daysToAdd = (week - jan4Week) * 7;

    const startDate = new Date(jan4);
    startDate.setDate(jan4.getDate() + daysToAdd);

    // Adjust to Monday if needed
    const dayOfWeek = startDate.getDay();
    const daysFromMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    startDate.setDate(startDate.getDate() + daysFromMonday);

    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6); // Sunday

    return { startDate, endDate };
  }

  private async collectWeekEntries(startDate: Date, endDate: Date): Promise<Entry[]> {
    const entries: Entry[] = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      try {
        const dayReports = await this.session.getReport(currentDate);

        for (const report of dayReports) {
          // Convert ReportEntry back to Entry
          const entryType = this.mapTypeNameToId(report.type);
          const duration = report.duration;
          const message = report.text;

          const entry = new Entry(new Date(currentDate), message, duration, entryType);
          entries.push(entry);
        }
      } catch (error) {
        console.log(`⚠️ No reports found for ${currentDate.toDateString()}`);
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return entries;
  }

  private mapTypeNameToId(typeName: string): EntryType {
    const typeMap: Record<string, EntryType> = {
      'Betrieb': EntryType.BETRIEB,
      'Schule': EntryType.SCHULE,
      'ÜBA': EntryType.UBA,
      'Urlaub': EntryType.URLAUB,
      'Feiertag': EntryType.FEIERTAG,
      'Arbeitsunfähig': EntryType.ARBEITSUNFAHIG,
      'Frei': EntryType.FREI
    };

    return typeMap[typeName] || EntryType.BETRIEB;
  }

  private generateWeeklySummary(entries: Entry[], startDate: Date, endDate: Date): WeeklySummary {
    const summary: WeeklySummary = {
      totalHours: '00:00',
      workHours: '00:00',
      schoolHours: '00:00',
      breakdownByType: {},
      dailyBreakdown: {},
      achievements: [],
      learningPoints: []
    };

    // Calculate totals
    let totalMinutes = 0;
    let workMinutes = 0;
    let schoolMinutes = 0;
    const typeBreakdown: Record<string, number> = {};
    const dailyBreakdown: Record<string, number> = {};

    entries.forEach(entry => {
      const minutes = TimeHelper.timeStringToMinutes(entry.timeSpent);
      totalMinutes += minutes;

      // Categorize by type
      if (entry.type === EntryType.BETRIEB) {
        workMinutes += minutes;
      } else if (entry.type === EntryType.SCHULE) {
        schoolMinutes += minutes;
      }

      // Type breakdown
      const typeKey = this.getTypeName(entry.type);
      typeBreakdown[typeKey] = (typeBreakdown[typeKey] || 0) + minutes;

      // Daily breakdown
      const dayKey = entry.date.toLocaleDateString('en', { weekday: 'long' });
      dailyBreakdown[dayKey] = (dailyBreakdown[dayKey] || 0) + minutes;
    });

    // Convert to time strings
    summary.totalHours = TimeHelper.minutesToTimeString(totalMinutes);
    summary.workHours = TimeHelper.minutesToTimeString(workMinutes);
    summary.schoolHours = TimeHelper.minutesToTimeString(schoolMinutes);

    // Convert breakdowns
    Object.entries(typeBreakdown).forEach(([type, minutes]) => {
      summary.breakdownByType[type] = TimeHelper.minutesToTimeString(minutes);
    });

    Object.entries(dailyBreakdown).forEach(([day, minutes]) => {
      summary.dailyBreakdown[day] = TimeHelper.minutesToTimeString(minutes);
    });

    // Generate achievements and learning points
    summary.achievements = this.extractAchievements(entries);
    summary.learningPoints = this.extractLearningPoints(entries);

    return summary;
  }

  private getTypeName(type: EntryType): string {
    const typeNames: Record<EntryType, string> = {
      [EntryType.BETRIEB]: 'Company Work',
      [EntryType.SCHULE]: 'School',
      [EntryType.UBA]: 'Inter-company Training',
      [EntryType.URLAUB]: 'Vacation',
      [EntryType.FEIERTAG]: 'Holiday',
      [EntryType.ARBEITSUNFAHIG]: 'Sick Leave',
      [EntryType.FREI]: 'Free Time'
    };

    return typeNames[type] || 'Other';
  }

  private extractAchievements(entries: Entry[]): string[] {
    const achievements: string[] = [];
    const achievementKeywords = [
      'completed', 'finished', 'deployed', 'launched', 'implemented',
      'achieved', 'delivered', 'released', 'mastered', 'solved'
    ];

    entries.forEach(entry => {
      const message = entry.message.toLowerCase();
      achievementKeywords.forEach(keyword => {
        if (message.includes(keyword)) {
          const achievement = this.extractSentenceContaining(entry.message, keyword);
          if (achievement && !achievements.includes(achievement)) {
            achievements.push(achievement);
          }
        }
      });
    });

    // Limit to top 5 achievements
    return achievements.slice(0, 5);
  }

  private extractLearningPoints(entries: Entry[]): string[] {
    const learningPoints: string[] = [];
    const learningKeywords = [
      'learned', 'studied', 'practiced', 'researched', 'explored',
      'discovered', 'understood', 'gained', 'improved', 'developed'
    ];

    entries.forEach(entry => {
      const message = entry.message.toLowerCase();
      learningKeywords.forEach(keyword => {
        if (message.includes(keyword)) {
          const learning = this.extractSentenceContaining(entry.message, keyword);
          if (learning && !learningPoints.includes(learning)) {
            learningPoints.push(learning);
          }
        }
      });
    });

    // Limit to top 5 learning points
    return learningPoints.slice(0, 5);
  }

  private extractSentenceContaining(text: string, keyword: string): string | null {
    const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0);
    const sentence = sentences.find(s => s.toLowerCase().includes(keyword.toLowerCase()));
    return sentence ? sentence.substring(0, 100) + (sentence.length > 100 ? '...' : '') : null;
  }

  async generateMonthlyTrend(month: number, year: number): Promise<MonthlyTrend> {
    console.log(`📊 Generating monthly trend for ${month}/${year}...`);

    const weeks: WeeklyReport[] = [];
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    // Find all weeks that intersect with this month
    const weekNumbers = this.getWeeksInMonth(month, year);

    for (const weekNum of weekNumbers) {
      try {
        const report = await this.generateWeeklyReport(new Date(year, month - 1, 7 * (weekNum - 1) + 1));
        weeks.push(report);
      } catch (error) {
        console.log(`⚠️ Could not generate report for week ${weekNum}`);
      }
    }

    // Calculate monthly totals and trends
    const totalMinutes = weeks.reduce((sum, week) => {
      return sum + TimeHelper.timeStringToMinutes(week.summary.totalHours);
    }, 0);

    const averageWeeklyMinutes = weeks.length > 0 ? Math.round(totalMinutes / weeks.length) : 0;

    const trends = this.calculateTrends(weeks);

    return {
      month,
      year,
      weeks,
      totalHours: TimeHelper.minutesToTimeString(totalMinutes),
      averageWeeklyHours: TimeHelper.minutesToTimeString(averageWeeklyMinutes),
      trends
    };
  }

  private getWeeksInMonth(month: number, year: number): number[] {
    const weeks: number[] = [];
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      const weekInfo = TimeHelper.getISOWeek(currentDate);
      if (!weeks.includes(weekInfo.week)) {
        weeks.push(weekInfo.week);
      }
      currentDate.setDate(currentDate.getDate() + 7);
    }

    return weeks.sort((a, b) => a - b);
  }

  private calculateTrends(weeks: WeeklyReport[]): MonthlyTrend['trends'] {
    if (weeks.length === 0) {
      return { workVsSchool: 0, consistency: 0, growth: 0 };
    }

    // Calculate work vs school ratio
    const totalWork = weeks.reduce((sum, week) => {
      return sum + TimeHelper.timeStringToMinutes(week.summary.workHours);
    }, 0);

    const totalSchool = weeks.reduce((sum, week) => {
      return sum + TimeHelper.timeStringToMinutes(week.summary.schoolHours);
    }, 0);

    const workVsSchool = totalSchool > 0 ? totalWork / totalSchool : totalWork > 0 ? 999 : 0;

    // Calculate consistency (lower variance = higher consistency)
    const weeklyTotals = weeks.map(week => TimeHelper.timeStringToMinutes(week.summary.totalHours));
    const average = weeklyTotals.reduce((sum, total) => sum + total, 0) / weeklyTotals.length;
    const variance = weeklyTotals.reduce((sum, total) => sum + Math.pow(total - average, 2), 0) / weeklyTotals.length;
    const consistency = Math.max(0, 100 - Math.sqrt(variance) / 10); // Scale to 0-100

    // Calculate growth indicator (mock - based on learning activities)
    const learningActivities = weeks.reduce((sum, week) => sum + week.summary.learningPoints.length, 0);
    const growth = Math.min(100, learningActivities * 10); // Scale to 0-100

    return {
      workVsSchool: Math.round(workVsSchool * 100) / 100,
      consistency: Math.round(consistency),
      growth: Math.round(growth)
    };
  }

  displayWeeklyReport(report: WeeklyReport): void {
    console.log(`\n📋 Weekly Report: Week ${report.weekNumber}/${report.year}`);
    console.log(`📅 Period: ${report.startDate.toDateString()} - ${report.endDate.toDateString()}`);
    console.log('═'.repeat(60));

    console.log('\n⏰ Time Summary:');
    console.log(`   Total Hours: ${report.summary.totalHours}`);
    console.log(`   Work Hours: ${report.summary.workHours}`);
    console.log(`   School Hours: ${report.summary.schoolHours}`);

    console.log('\n📊 Breakdown by Type:');
    Object.entries(report.summary.breakdownByType).forEach(([type, hours]) => {
      console.log(`   ${type}: ${hours}`);
    });

    console.log('\n📅 Daily Breakdown:');
    Object.entries(report.summary.dailyBreakdown).forEach(([day, hours]) => {
      console.log(`   ${day}: ${hours}`);
    });

    if (report.summary.achievements.length > 0) {
      console.log('\n🏆 Key Achievements:');
      report.summary.achievements.forEach((achievement, index) => {
        console.log(`   ${index + 1}. ${achievement}`);
      });
    }

    if (report.summary.learningPoints.length > 0) {
      console.log('\n📚 Learning Points:');
      report.summary.learningPoints.forEach((learning, index) => {
        console.log(`   ${index + 1}. ${learning}`);
      });
    }

    console.log(`\n📈 Statistics: ${report.entries.length} entries across ${Object.keys(report.summary.dailyBreakdown).length} days`);
  }

  displayMonthlyTrend(trend: MonthlyTrend): void {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    console.log(`\n📊 Monthly Trend: ${monthNames[trend.month - 1]} ${trend.year}`);
    console.log('═'.repeat(60));

    console.log('\n⏰ Monthly Summary:');
    console.log(`   Total Hours: ${trend.totalHours}`);
    console.log(`   Average Weekly Hours: ${trend.averageWeeklyHours}`);
    console.log(`   Weeks Analyzed: ${trend.weeks.length}`);

    console.log('\n📈 Trends:');
    console.log(`   Work vs School Ratio: ${trend.trends.workVsSchool.toFixed(2)}`);
    console.log(`   Consistency Score: ${trend.trends.consistency}%`);
    console.log(`   Growth Indicator: ${trend.trends.growth}%`);

    console.log('\n📅 Weekly Overview:');
    trend.weeks.forEach(week => {
      console.log(`   Week ${week.weekNumber}: ${week.summary.totalHours} (${week.entries.length} entries)`);
    });
  }

  exportWeeklyReportToJSON(report: WeeklyReport): string {
    return JSON.stringify(report, null, 2);
  }

  exportMonthlyTrendToJSON(trend: MonthlyTrend): string {
    return JSON.stringify(trend, null, 2);
  }
}

async function weeklyReportsExample() {
  console.log('📅 Starting Weekly Reports Example\n');

  const session = new Session();

  try {
    // Login
    console.log('🔐 Logging in...');
    await session.login({
      username: process.env.AZUBIHEFT_USERNAME || 'your-username',
      password: process.env.AZUBIHEFT_PASSWORD || 'your-password'
    });
    console.log('✅ Login successful!\n');

    const reportManager = new WeeklyReportManager(session);

    // Generate weekly report for current week
    console.log('📊 Generating current week report...');
    const currentWeekReport = await reportManager.generateWeeklyReport(new Date());
    reportManager.displayWeeklyReport(currentWeekReport);

    // Generate reports for previous weeks
    console.log('\n📈 Generating historical reports...');
    const previousWeeks: WeeklyReport[] = [];

    for (let i = 1; i <= 4; i++) {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - (i * 7));

      try {
        const weekReport = await reportManager.generateWeeklyReport(pastDate);
        previousWeeks.push(weekReport);
        console.log(`   Week ${weekReport.weekNumber}: ${weekReport.summary.totalHours} total`);
      } catch (error) {
        console.log(`   ⚠️ Could not generate report for ${i} weeks ago`);
      }
    }

    // Generate monthly trend
    console.log('\n📊 Generating monthly trend analysis...');
    const currentDate = new Date();
    const monthlyTrend = await reportManager.generateMonthlyTrend(
      currentDate.getMonth() + 1,
      currentDate.getFullYear()
    );
    reportManager.displayMonthlyTrend(monthlyTrend);

    // Export examples
    console.log('\n💾 Export Examples:');
    console.log(`   Weekly report JSON: ${currentWeekReport.summary.totalHours} total time`);
    console.log(`   Monthly trend JSON: ${monthlyTrend.totalHours} total time across ${monthlyTrend.weeks.length} weeks`);

    // Advanced analytics
    console.log('\n🔍 Advanced Weekly Analytics:');
    analyzeWeeklyPatterns(previousWeeks.concat(currentWeekReport));

    console.log('\n🎉 Weekly reports example completed!');

  } catch (error) {
    console.error('❌ Weekly reports error:', error.message);
    throw error;
  } finally {
    await session.logout();
    console.log('👋 Logged out successfully');
  }
}

function analyzeWeeklyPatterns(reports: WeeklyReport[]): void {
  if (reports.length === 0) {
    console.log('   No reports to analyze');
    return;
  }

  console.log(`   📊 Analyzing ${reports.length} weeks of data...`);

  // Calculate averages
  const totalMinutes = reports.reduce((sum, report) => {
    return sum + TimeHelper.timeStringToMinutes(report.summary.totalHours);
  }, 0);

  const averageWeekly = TimeHelper.minutesToTimeString(Math.round(totalMinutes / reports.length));

  // Find most productive week
  const mostProductiveWeek = reports.reduce((max, report) => {
    const currentMinutes = TimeHelper.timeStringToMinutes(report.summary.totalHours);
    const maxMinutes = TimeHelper.timeStringToMinutes(max.summary.totalHours);
    return currentMinutes > maxMinutes ? report : max;
  });

  // Analyze work vs school balance
  const workMinutes = reports.reduce((sum, report) => {
    return sum + TimeHelper.timeStringToMinutes(report.summary.workHours);
  }, 0);

  const schoolMinutes = reports.reduce((sum, report) => {
    return sum + TimeHelper.timeStringToMinutes(report.summary.schoolHours);
  }, 0);

  const workPercentage = Math.round((workMinutes / (workMinutes + schoolMinutes)) * 100);

  console.log(`   📈 Average Weekly Hours: ${averageWeekly}`);
  console.log(`   🏆 Most Productive Week: ${mostProductiveWeek.weekNumber}/${mostProductiveWeek.year} (${mostProductiveWeek.summary.totalHours})`);
  console.log(`   ⚖️ Work/School Balance: ${workPercentage}% work, ${100 - workPercentage}% school`);

  // Identify trends
  if (reports.length >= 3) {
    const recentAvg = reports.slice(-2).reduce((sum, report) => {
      return sum + TimeHelper.timeStringToMinutes(report.summary.totalHours);
    }, 0) / 2;

    const olderAvg = reports.slice(0, -2).reduce((sum, report) => {
      return sum + TimeHelper.timeStringToMinutes(report.summary.totalHours);
    }, 0) / (reports.length - 2);

    const trend = recentAvg > olderAvg ? 'increasing' : 'decreasing';
    const trendPercent = Math.abs(Math.round(((recentAvg - olderAvg) / olderAvg) * 100));

    console.log(`   📊 Trend: Hours are ${trend} by ${trendPercent}%`);
  }
}

export {
  weeklyReportsExample,
  WeeklyReportManager,
  WeeklyReport,
  WeeklySummary,
  MonthlyTrend
};

// Run the example
if (import.meta.url === `file://${process.argv[1]}`) {
  weeklyReportsExample().catch(error => {
    console.error('💥 Weekly reports example failed:', error);
    process.exit(1);
  });
}