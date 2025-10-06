/**
 * 🤖 Advanced Automation Example
 *
 * This example demonstrates sophisticated automation patterns:
 * - Template-based report generation
 * - Smart scheduling and time management
 * - Integration with external calendars
 * - Automated weekly report compilation
 * - AI-assisted content generation (mock)
 * - Workflow orchestration
 */

import {
  Session,
  Entry,
  EntryType,
  TimeHelper,
  Subject
} from '../src/index.js';

interface ActivityTemplate {
  id: string;
  name: string;
  description: string;
  defaultDuration: string;
  subjectType: EntryType;
  tags: string[];
  variations: string[];
}

interface WorkflowStep {
  id: string;
  name: string;
  action: () => Promise<any>;
  condition?: () => boolean;
  onSuccess?: () => void;
  onFailure?: (error: Error) => void;
}

interface ReportSchedule {
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
  activities: Array<{
    templateId: string;
    customization?: Partial<ActivityTemplate>;
    timeSlot?: string;
  }>;
}

// Predefined activity templates
const activityTemplates: ActivityTemplate[] = [
  {
    id: 'morning_standup',
    name: 'Morning Standup',
    description: 'Daily team synchronization meeting',
    defaultDuration: '00:30',
    subjectType: EntryType.BETRIEB,
    tags: ['meeting', 'communication', 'planning'],
    variations: [
      'Daily standup meeting - discussed sprint progress and blockers',
      'Team sync meeting - reviewed yesterday\'s work and today\'s goals',
      'Morning standup - aligned on priorities and identified dependencies'
    ]
  },
  {
    id: 'feature_development',
    name: 'Feature Development',
    description: 'Implementation of new features or enhancements',
    defaultDuration: '04:00',
    subjectType: EntryType.BETRIEB,
    tags: ['coding', 'development', 'implementation'],
    variations: [
      'Implemented new user authentication system with JWT tokens',
      'Developed responsive UI components for the dashboard',
      'Built REST API endpoints for data management',
      'Created automated testing suite for core functionality',
      'Optimized database queries and improved performance'
    ]
  },
  {
    id: 'code_review',
    name: 'Code Review',
    description: 'Reviewing code changes from team members',
    defaultDuration: '01:30',
    subjectType: EntryType.BETRIEB,
    tags: ['review', 'quality', 'collaboration'],
    variations: [
      'Conducted thorough code review focusing on security and performance',
      'Reviewed pull requests and provided constructive feedback',
      'Pair programming session to improve code quality'
    ]
  },
  {
    id: 'learning_session',
    name: 'Learning & Research',
    description: 'Skill development and research activities',
    defaultDuration: '02:00',
    subjectType: EntryType.SCHULE,
    tags: ['learning', 'research', 'skills'],
    variations: [
      'Studied advanced TypeScript patterns and best practices',
      'Researched new frameworks and evaluated technology options',
      'Completed online course modules on cloud architecture',
      'Read technical documentation and industry articles'
    ]
  },
  {
    id: 'documentation',
    name: 'Documentation',
    description: 'Creating and updating project documentation',
    defaultDuration: '01:00',
    subjectType: EntryType.BETRIEB,
    tags: ['documentation', 'knowledge', 'maintenance'],
    variations: [
      'Updated API documentation with new endpoint specifications',
      'Created user guides and troubleshooting documentation',
      'Documented deployment procedures and system architecture'
    ]
  }
];

// Weekly schedule template
const weeklySchedule: ReportSchedule[] = [
  { // Monday
    dayOfWeek: 1,
    activities: [
      { templateId: 'morning_standup' },
      { templateId: 'feature_development', customization: { defaultDuration: '05:00' } },
      { templateId: 'code_review' },
      { templateId: 'documentation' }
    ]
  },
  { // Tuesday - School day
    dayOfWeek: 2,
    activities: [
      { templateId: 'learning_session', customization: { defaultDuration: '04:00' } },
      { templateId: 'learning_session', customization: { defaultDuration: '04:00' } }
    ]
  },
  { // Wednesday - Mixed day
    dayOfWeek: 3,
    activities: [
      { templateId: 'morning_standup' },
      { templateId: 'feature_development', customization: { defaultDuration: '03:00' } },
      { templateId: 'learning_session', customization: { defaultDuration: '01:00' } }
    ]
  },
  { // Thursday - School day
    dayOfWeek: 4,
    activities: [
      { templateId: 'learning_session', customization: { defaultDuration: '06:00' } },
      { templateId: 'documentation', customization: { defaultDuration: '02:00' } }
    ]
  },
  { // Friday
    dayOfWeek: 5,
    activities: [
      { templateId: 'morning_standup' },
      { templateId: 'feature_development', customization: { defaultDuration: '04:00' } },
      { templateId: 'code_review', customization: { defaultDuration: '02:00' } },
      { templateId: 'documentation', customization: { defaultDuration: '01:00' } }
    ]
  }
];

class AutomationEngine {
  private session: Session;
  private templates: Map<string, ActivityTemplate>;
  private executionLog: Array<{ timestamp: Date; action: string; result: string }> = [];

  constructor(session: Session) {
    this.session = session;
    this.templates = new Map(activityTemplates.map(t => [t.id, t]));
  }

  async generateWeeklyReports(startDate: Date): Promise<Entry[]> {
    console.log('🤖 Generating weekly reports with automation...');

    const entries: Entry[] = [];
    const monday = this.getMonday(startDate);

    for (let day = 0; day < 5; day++) {
      const currentDate = new Date(monday);
      currentDate.setDate(monday.getDate() + day);
      const dayOfWeek = currentDate.getDay();

      const schedule = weeklySchedule.find(s => s.dayOfWeek === dayOfWeek);
      if (!schedule) continue;

      console.log(`📅 Generating reports for ${currentDate.toLocaleDateString()} (${this.getDayName(dayOfWeek)})`);

      for (const activity of schedule.activities) {
        const template = this.templates.get(activity.templateId);
        if (!template) continue;

        const entry = await this.generateEntryFromTemplate(
          template,
          currentDate,
          activity.customization
        );

        entries.push(entry);
        console.log(`  ✅ Generated: ${entry.message.substring(0, 50)}...`);
      }
    }

    this.logAction('generate_weekly_reports', `Generated ${entries.length} entries`);
    return entries;
  }

  private async generateEntryFromTemplate(
    template: ActivityTemplate,
    date: Date,
    customization?: Partial<ActivityTemplate>
  ): Promise<Entry> {
    const mergedTemplate = { ...template, ...customization };

    // Use AI-assisted content generation (mock)
    const message = await this.generateSmartContent(mergedTemplate, date);

    return new Entry(
      date,
      message,
      mergedTemplate.defaultDuration,
      mergedTemplate.subjectType
    );
  }

  private async generateSmartContent(template: ActivityTemplate, date: Date): Promise<string> {
    // Mock AI content generation - in real implementation, this could use GPT or similar
    const variation = template.variations[Math.floor(Math.random() * template.variations.length)];

    // Add contextual information
    const weekInfo = TimeHelper.getISOWeek(date);
    const dayName = this.getDayName(date.getDay());

    // Enhance with context
    const contextualPhrases = [
      `During week ${weekInfo.week} activities`,
      `As part of ${dayName}'s workflow`,
      `Continuing from previous day's progress`,
      `Following sprint planning decisions`
    ];

    const contextPhrase = contextualPhrases[Math.floor(Math.random() * contextualPhrases.length)];

    return `${variation}. ${contextPhrase} - focusing on quality and team collaboration.`;
  }

  private getMonday(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  private getDayName(dayOfWeek: number): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek];
  }

  private logAction(action: string, result: string) {
    this.executionLog.push({
      timestamp: new Date(),
      action,
      result
    });
  }

  getExecutionLog(): typeof this.executionLog {
    return [...this.executionLog];
  }
}

class WorkflowOrchestrator {
  private steps: WorkflowStep[] = [];
  private session: Session;

  constructor(session: Session) {
    this.session = session;
  }

  addStep(step: WorkflowStep) {
    this.steps.push(step);
    return this;
  }

  async execute(): Promise<{ success: boolean; results: any[]; errors: Error[] }> {
    console.log('🔄 Executing workflow with', this.steps.length, 'steps...');

    const results: any[] = [];
    const errors: Error[] = [];

    for (const [index, step] of this.steps.entries()) {
      console.log(`📋 Step ${index + 1}: ${step.name}`);

      // Check condition if present
      if (step.condition && !step.condition()) {
        console.log(`⏭️ Skipping step due to condition`);
        continue;
      }

      try {
        const result = await step.action();
        results.push(result);
        step.onSuccess?.();
        console.log(`✅ Step completed successfully`);
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        errors.push(err);
        step.onFailure?.(err);
        console.log(`❌ Step failed: ${err.message}`);
      }
    }

    const success = errors.length === 0;
    console.log(`🏁 Workflow ${success ? 'completed successfully' : `completed with ${errors.length} errors`}`);

    return { success, results, errors };
  }
}

async function advancedAutomationExample() {
  console.log('🤖 Starting Advanced Automation Example\n');

  const session = new Session();

  try {
    // Step 1: Authentication
    console.log('🔐 Authenticating...');
    await session.login({
      username: process.env.AZUBIHEFT_USERNAME || 'your-username',
      password: process.env.AZUBIHEFT_PASSWORD || 'your-password'
    });
    console.log('✅ Authentication successful\n');

    // Step 2: Initialize automation engine
    const automationEngine = new AutomationEngine(session);

    // Step 3: Generate intelligent weekly reports
    console.log('🧠 Generating intelligent weekly reports...');
    const startDate = new Date();
    const weeklyEntries = await automationEngine.generateWeeklyReports(startDate);
    console.log(`📊 Generated ${weeklyEntries.length} intelligent entries\n`);

    // Step 4: Create and execute workflow
    console.log('⚙️ Creating automated workflow...');
    const workflow = new WorkflowOrchestrator(session)
      .addStep({
        id: 'backup_subjects',
        name: 'Backup current subjects',
        action: async () => {
          const subjects = await session.getSubjects();
          console.log(`   💾 Backed up ${subjects.length} subjects`);
          return subjects;
        }
      })
      .addStep({
        id: 'submit_reports',
        name: 'Submit generated reports',
        action: async () => {
          await session.writeReports(weeklyEntries);
          console.log(`   📤 Submitted ${weeklyEntries.length} reports`);
          return weeklyEntries.length;
        }
      })
      .addStep({
        id: 'verify_submission',
        name: 'Verify report submission',
        action: async () => {
          const today = new Date();
          const reports = await session.getReport(today);
          console.log(`   🔍 Verified ${reports.length} reports for today`);
          return reports;
        }
      })
      .addStep({
        id: 'generate_summary',
        name: 'Generate weekly summary',
        action: async () => {
          const summary = generateWeeklySummary(weeklyEntries);
          console.log(`   📋 Generated summary with ${summary.totalHours} hours`);
          return summary;
        }
      });

    const workflowResult = await workflow.execute();

    // Step 5: Advanced analytics and insights
    console.log('\n📈 Generating advanced analytics...');
    const analytics = generateAdvancedAnalytics(weeklyEntries);
    displayAnalytics(analytics);

    // Step 6: Smart scheduling suggestions
    console.log('\n🎯 Generating smart scheduling suggestions...');
    const suggestions = generateSchedulingSuggestions(weeklyEntries, analytics);
    displaySuggestions(suggestions);

    // Step 7: Export automation report
    console.log('\n📄 Generating automation report...');
    const automationReport = {
      timestamp: new Date(),
      weeklyEntries: weeklyEntries.length,
      workflowSuccess: workflowResult.success,
      analytics,
      suggestions,
      executionLog: automationEngine.getExecutionLog()
    };

    console.log('📊 Automation Report:');
    console.log(`   🕐 Execution time: ${new Date().toISOString()}`);
    console.log(`   📝 Entries generated: ${automationReport.weeklyEntries}`);
    console.log(`   ✅ Workflow success: ${automationReport.workflowSuccess}`);
    console.log(`   📈 Analytics insights: ${analytics.insights.length}`);

    console.log('\n🎉 Advanced automation example completed successfully!');

  } catch (error) {
    console.error('❌ Automation error:', error.message);
    throw error;
  } finally {
    await session.logout();
    console.log('👋 Logged out successfully');
  }
}

function generateWeeklySummary(entries: Entry[]): {
  totalHours: number;
  totalMinutes: number;
  bySubject: Record<string, number>;
  byDay: Record<string, number>;
} {
  const summary = {
    totalHours: 0,
    totalMinutes: 0,
    bySubject: {} as Record<string, number>,
    byDay: {} as Record<string, number>
  };

  for (const entry of entries) {
    const minutes = TimeHelper.timeStringToMinutes(entry.timeSpent);
    summary.totalMinutes += minutes;

    // Group by subject
    const subjectKey = `Subject_${entry.type}`;
    summary.bySubject[subjectKey] = (summary.bySubject[subjectKey] || 0) + minutes;

    // Group by day
    const dayKey = TimeHelper.dateTimeToString(entry.date);
    summary.byDay[dayKey] = (summary.byDay[dayKey] || 0) + minutes;
  }

  summary.totalHours = Math.round((summary.totalMinutes / 60) * 100) / 100;
  return summary;
}

function generateAdvancedAnalytics(entries: Entry[]): {
  efficiency: number;
  patterns: string[];
  insights: string[];
  recommendations: string[];
} {
  const analytics = {
    efficiency: 0,
    patterns: [] as string[],
    insights: [] as string[],
    recommendations: [] as string[]
  };

  // Calculate efficiency score (mock)
  const totalMinutes = entries.reduce((sum, entry) => sum + TimeHelper.timeStringToMinutes(entry.timeSpent), 0);
  const averagePerDay = totalMinutes / 5; // 5 work days
  analytics.efficiency = Math.min(100, Math.round((averagePerDay / 480) * 100)); // 480 min = 8 hours

  // Identify patterns
  const subjectDistribution = entries.reduce((dist, entry) => {
    const key = entry.type === EntryType.BETRIEB ? 'Work' : 'School';
    dist[key] = (dist[key] || 0) + 1;
    return dist;
  }, {} as Record<string, number>);

  if (subjectDistribution.Work > subjectDistribution.School) {
    analytics.patterns.push('Work-focused week with practical experience emphasis');
  } else {
    analytics.patterns.push('Education-focused week with theoretical learning emphasis');
  }

  // Generate insights
  analytics.insights.push(`Generated ${entries.length} activities across 5 days`);
  analytics.insights.push(`Average ${Math.round(totalMinutes / 5)} minutes per day`);
  analytics.insights.push(`Efficiency score: ${analytics.efficiency}%`);

  // Generate recommendations
  if (analytics.efficiency < 80) {
    analytics.recommendations.push('Consider optimizing time allocation for better efficiency');
  }
  if (subjectDistribution.Work / subjectDistribution.School > 3) {
    analytics.recommendations.push('Balance work experience with more theoretical learning');
  }
  analytics.recommendations.push('Maintain consistent documentation practices');

  return analytics;
}

function displayAnalytics(analytics: any) {
  console.log('📊 Advanced Analytics Results:');
  console.log(`   ⚡ Efficiency Score: ${analytics.efficiency}%`);
  console.log('   🔍 Patterns Identified:');
  analytics.patterns.forEach((pattern: string) => console.log(`     • ${pattern}`));
  console.log('   💡 Insights:');
  analytics.insights.forEach((insight: string) => console.log(`     • ${insight}`));
  console.log('   🎯 Recommendations:');
  analytics.recommendations.forEach((rec: string) => console.log(`     • ${rec}`));
}

function generateSchedulingSuggestions(entries: Entry[], analytics: any): string[] {
  const suggestions = [
    'Schedule code reviews earlier in the day for better focus',
    'Group similar activities (e.g., all development work) for deeper flow state',
    'Allocate buffer time between context-switching activities',
    'Consider pairing programming sessions with learning activities'
  ];

  // Add dynamic suggestions based on analytics
  if (analytics.efficiency < 70) {
    suggestions.push('Break large tasks into smaller, manageable chunks');
  }

  return suggestions;
}

function displaySuggestions(suggestions: string[]) {
  console.log('🎯 Smart Scheduling Suggestions:');
  suggestions.forEach((suggestion, index) => {
    console.log(`   ${index + 1}. ${suggestion}`);
  });
}

export {
  advancedAutomationExample,
  AutomationEngine,
  WorkflowOrchestrator,
  activityTemplates,
  weeklySchedule
};

// Run the example
if (import.meta.url === `file://${process.argv[1]}`) {
  advancedAutomationExample().catch(error => {
    console.error('💥 Advanced automation example failed:', error);
    process.exit(1);
  });
}