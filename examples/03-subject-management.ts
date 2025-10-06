/**
 * 🏷️ Subject Management Example
 *
 * This example demonstrates comprehensive subject management:
 * - Listing all available subjects (built-in + custom)
 * - Adding new custom subjects
 * - Organizing subjects by categories
 * - Deleting unwanted subjects
 * - Subject validation and cleanup
 */

import {
  Session,
  Entry,
  EntryType,
  STATIC_SUBJECTS,
  Subject,
  ApiError
} from '../src/index.js';

interface SubjectCategory {
  name: string;
  description: string;
  subjects: string[];
  emoji: string;
}

// Predefined subject categories for organization
const subjectCategories: SubjectCategory[] = [
  {
    name: 'Programming & Development',
    description: 'Software development, coding, and programming-related activities',
    emoji: '💻',
    subjects: [
      'Frontend Development',
      'Backend Development',
      'Database Design',
      'API Development',
      'Mobile Development',
      'DevOps & Deployment',
      'Code Review',
      'Testing & QA'
    ]
  },
  {
    name: 'Learning & Education',
    description: 'Educational activities, courses, and skill development',
    emoji: '📚',
    subjects: [
      'Online Courses',
      'Technical Reading',
      'Research & Analysis',
      'Documentation Study',
      'Certification Prep',
      'Workshop Attendance',
      'Mentoring Session'
    ]
  },
  {
    name: 'Project Management',
    description: 'Project planning, coordination, and management activities',
    emoji: '📋',
    subjects: [
      'Sprint Planning',
      'Requirements Analysis',
      'Project Documentation',
      'Stakeholder Meetings',
      'Progress Reporting',
      'Risk Assessment'
    ]
  },
  {
    name: 'Specialized Skills',
    description: 'Specialized technical and domain-specific skills',
    emoji: '🛠️',
    subjects: [
      'UI/UX Design',
      'Data Analysis',
      'Machine Learning',
      'Cybersecurity',
      'Cloud Computing',
      'System Administration',
      'Network Configuration'
    ]
  }
];

async function subjectManagementExample() {
  console.log('🏷️ Starting Subject Management Example\n');

  const session = new Session();

  try {
    // Login
    console.log('🔐 Logging in...');
    await session.login({
      username: process.env.AZUBIHEFT_USERNAME || 'your-username',
      password: process.env.AZUBIHEFT_PASSWORD || 'your-password'
    });
    console.log('✅ Login successful!\n');

    // Step 1: Analyze current subjects
    console.log('📊 Step 1: Analyzing current subjects...');
    const currentSubjects = await session.getSubjects();
    analyzeCurrentSubjects(currentSubjects);

    // Step 2: Add organized subject categories
    console.log('➕ Step 2: Adding organized custom subjects...');
    await addOrganizedSubjects(session);

    // Step 3: Demonstrate subject usage in reports
    console.log('📝 Step 3: Creating reports with custom subjects...');
    await demonstrateSubjectUsage(session);

    // Step 4: Subject cleanup and management
    console.log('🧹 Step 4: Subject cleanup and management...');
    await demonstrateSubjectCleanup(session);

    console.log('\n🎉 Subject management example completed successfully!');

  } catch (error) {
    console.error('❌ Error in subject management:', error.message);
    throw error;
  } finally {
    await session.logout();
    console.log('👋 Logged out successfully');
  }
}

function analyzeCurrentSubjects(subjects: Subject[]) {
  console.log('📋 Current Subject Analysis:');
  console.log('═'.repeat(60));

  // Separate built-in and custom subjects
  const builtInSubjects = subjects.filter(s => STATIC_SUBJECTS.some(static_s => static_s.id === s.id));
  const customSubjects = subjects.filter(s => !STATIC_SUBJECTS.some(static_s => static_s.id === s.id));

  console.log('\n🔧 Built-in Subjects:');
  builtInSubjects.forEach(subject => {
    const emoji = getSubjectEmoji(subject.name);
    console.log(`   ${emoji} ${subject.name} (ID: ${subject.id})`);
  });

  if (customSubjects.length > 0) {
    console.log('\n⭐ Custom Subjects:');
    customSubjects.forEach(subject => {
      console.log(`   📝 ${subject.name} (ID: ${subject.id})`);
    });
  } else {
    console.log('\n💭 No custom subjects found');
  }

  console.log(`\n📊 Summary: ${builtInSubjects.length} built-in, ${customSubjects.length} custom subjects`);
  console.log('═'.repeat(60) + '\n');
}

function getSubjectEmoji(subjectName: string): string {
  const emojiMap: Record<string, string> = {
    'Betrieb': '🏢',
    'Schule': '🎓',
    'ÜBA': '🔧',
    'Urlaub': '🏖️',
    'Feiertag': '🎉',
    'Arbeitsunfähig': '🤒',
    'Frei': '🆓'
  };
  return emojiMap[subjectName] || '📝';
}

async function addOrganizedSubjects(session: Session) {
  console.log('🎯 Adding subjects by category...\n');

  for (const category of subjectCategories) {
    console.log(`${category.emoji} ${category.name}:`);
    console.log(`   ${category.description}`);

    for (const subjectName of category.subjects) {
      try {
        await session.addSubject(subjectName);
        console.log(`   ✅ Added: ${subjectName}`);

        // Small delay to avoid overwhelming the server
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        if (error instanceof ApiError) {
          console.log(`   ⚠️ Skipped: ${subjectName} (might already exist)`);
        } else {
          console.log(`   ❌ Failed: ${subjectName} - ${error.message}`);
        }
      }
    }
    console.log();
  }
}

async function demonstrateSubjectUsage(session: Session) {
  // Get updated subjects list
  const subjects = await session.getSubjects();

  // Find some custom subjects to use
  const frontendSubject = subjects.find(s => s.name.includes('Frontend'));
  const backendSubject = subjects.find(s => s.name.includes('Backend'));
  const learningSubject = subjects.find(s => s.name.includes('Online Courses'));

  if (!frontendSubject || !backendSubject || !learningSubject) {
    console.log('⚠️ Some custom subjects not found, using built-in subjects instead');
    return;
  }

  console.log('📝 Creating reports with custom subjects...');

  const today = new Date();
  const entries = [
    new Entry(
      today,
      'Implemented responsive design for user dashboard using React and CSS Grid',
      '03:00',
      parseInt(frontendSubject.id)
    ),
    new Entry(
      today,
      'Developed REST API endpoints for user authentication and authorization',
      '04:00',
      parseInt(backendSubject.id)
    ),
    new Entry(
      today,
      'Completed advanced TypeScript course modules on generics and decorators',
      '01:00',
      parseInt(learningSubject.id)
    )
  ];

  try {
    await session.writeReports(entries);
    console.log('✅ Reports with custom subjects submitted successfully!');

    // Read back and display
    const reports = await session.getReport(today);
    console.log('\n📖 Today\'s reports with custom subjects:');
    reports.forEach((report, index) => {
      console.log(`   ${index + 1}. [${report.type}] ${report.duration} - ${report.text.substring(0, 60)}...`);
    });
  } catch (error) {
    console.error('❌ Failed to submit reports with custom subjects:', error.message);
  }

  console.log();
}

async function demonstrateSubjectCleanup(session: Session) {
  console.log('🔍 Analyzing subjects for cleanup...');

  const subjects = await session.getSubjects();
  const customSubjects = subjects.filter(s => !STATIC_SUBJECTS.some(static_s => static_s.id === s.id));

  if (customSubjects.length === 0) {
    console.log('💭 No custom subjects to clean up');
    return;
  }

  console.log(`📊 Found ${customSubjects.length} custom subjects`);

  // Identify potential duplicates or similar subjects
  const duplicates = findPotentialDuplicates(customSubjects);
  if (duplicates.length > 0) {
    console.log('\n🔍 Potential duplicates found:');
    duplicates.forEach(dup => {
      console.log(`   ⚠️ ${dup.subject1.name} ↔️ ${dup.subject2.name}`);
    });
  }

  // Demo: Clean up test subjects (be careful in real usage!)
  const testSubjects = customSubjects.filter(s =>
    s.name.toLowerCase().includes('test') ||
    s.name.toLowerCase().includes('demo') ||
    s.name.toLowerCase().includes('example')
  );

  if (testSubjects.length > 0 && process.argv.includes('--cleanup')) {
    console.log('\n🗑️ Cleaning up test subjects...');
    for (const subject of testSubjects) {
      try {
        await session.deleteSubject(subject.id);
        console.log(`   ✅ Deleted: ${subject.name}`);
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.log(`   ❌ Failed to delete ${subject.name}: ${error.message}`);
      }
    }
  } else if (testSubjects.length > 0) {
    console.log(`\n💡 Found ${testSubjects.length} test subjects. Run with --cleanup to remove them:`)
    testSubjects.forEach(s => console.log(`   🧪 ${s.name}`));
  }

  // Show final subjects organization
  await showSubjectsOrganization(session);
}

function findPotentialDuplicates(subjects: Subject[]): Array<{subject1: Subject, subject2: Subject, similarity: number}> {
  const duplicates: Array<{subject1: Subject, subject2: Subject, similarity: number}> = [];

  for (let i = 0; i < subjects.length; i++) {
    for (let j = i + 1; j < subjects.length; j++) {
      const similarity = calculateSimilarity(subjects[i].name, subjects[j].name);
      if (similarity > 0.7) { // 70% similarity threshold
        duplicates.push({
          subject1: subjects[i],
          subject2: subjects[j],
          similarity
        });
      }
    }
  }

  return duplicates;
}

function calculateSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;

  if (longer.length === 0) return 1.0;

  const distance = levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
}

function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,     // deletion
        matrix[j - 1][i] + 1,     // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[str2.length][str1.length];
}

async function showSubjectsOrganization(session: Session) {
  console.log('\n📋 Final Subjects Organization:');
  console.log('═'.repeat(60));

  const subjects = await session.getSubjects();
  const customSubjects = subjects.filter(s => !STATIC_SUBJECTS.some(static_s => static_s.id === s.id));

  // Group custom subjects by categories
  for (const category of subjectCategories) {
    const categorySubjects = customSubjects.filter(subject =>
      category.subjects.some(catSubject =>
        subject.name.toLowerCase().includes(catSubject.toLowerCase()) ||
        catSubject.toLowerCase().includes(subject.name.toLowerCase())
      )
    );

    if (categorySubjects.length > 0) {
      console.log(`\n${category.emoji} ${category.name}:`);
      categorySubjects.forEach(subject => {
        console.log(`   📝 ${subject.name} (ID: ${subject.id})`);
      });
    }
  }

  // Show uncategorized subjects
  const categorizedNames = new Set(
    subjectCategories.flatMap(cat => cat.subjects.map(s => s.toLowerCase()))
  );

  const uncategorized = customSubjects.filter(subject =>
    !categorizedNames.has(subject.name.toLowerCase()) &&
    !subjectCategories.some(cat =>
      cat.subjects.some(catSubject =>
        subject.name.toLowerCase().includes(catSubject.toLowerCase()) ||
        catSubject.toLowerCase().includes(subject.name.toLowerCase())
      )
    )
  );

  if (uncategorized.length > 0) {
    console.log('\n❓ Uncategorized Subjects:');
    uncategorized.forEach(subject => {
      console.log(`   📝 ${subject.name} (ID: ${subject.id})`);
    });
  }

  console.log('\n═'.repeat(60));
}

// Utility function to create a subject backup
async function createSubjectBackup(session: Session): Promise<Subject[]> {
  const subjects = await session.getSubjects();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupData = {
    timestamp,
    subjects: subjects.map(s => ({ id: s.id, name: s.name }))
  };

  // In a real application, you might save this to a file
  console.log(`💾 Subject backup created: ${subjects.length} subjects`);
  return subjects;
}

export {
  subjectManagementExample,
  subjectCategories,
  analyzeCurrentSubjects,
  createSubjectBackup
};

// Run the example
if (import.meta.url === `file://${process.argv[1]}`) {
  subjectManagementExample().catch(error => {
    console.error('💥 Subject management example failed:', error);
    process.exit(1);
  });
}