/**
 * 🚀 Basic Usage Example
 *
 * This example demonstrates the fundamental operations of azubiheft-api:
 * - Authentication (login/logout)
 * - Creating and submitting report entries
 * - Reading existing reports
 * - Basic error handling
 */

import {
  Session,
  Entry,
  EntryType,
  isAuthError,
  isNotLoggedInError
} from '../src/index.js';

async function basicUsageExample() {
  console.log('🚀 Starting Basic Usage Example\n');

  // Create a new session
  const session = new Session({
    timeout: 30000, // 30 seconds timeout
    userAgent: 'BasicUsageExample/1.0.0'
  });

  try {
    // Step 1: Login
    console.log('🔐 Step 1: Logging in...');
    await session.login({
      username: process.env.AZUBIHEFT_USERNAME || 'your-username',
      password: process.env.AZUBIHEFT_PASSWORD || 'your-password'
    });
    console.log('✅ Login successful!\n');

    // Verify we're logged in
    const isLoggedIn = await session.isLoggedIn();
    console.log(`📋 Authentication status: ${isLoggedIn ? '✅ Authenticated' : '❌ Not authenticated'}\n`);

    // Step 2: Create report entries
    console.log('📝 Step 2: Creating report entries...');

    const today = new Date();
    const entries = [
      new Entry(
        today,
        'Worked on implementing user authentication system. Set up JWT tokens and password hashing.',
        '04:00',
        EntryType.BETRIEB
      ),
      new Entry(
        today,
        'Attended team meeting to discuss project timeline and deliverables.',
        '01:30',
        EntryType.BETRIEB
      ),
      new Entry(
        today,
        'Code review session - reviewed pull requests and provided feedback.',
        '02:30',
        EntryType.BETRIEB
      )
    ];

    // Validate entries before submitting
    console.log('🔍 Validating entries...');
    for (const entry of entries) {
      try {
        entry.validate();
        console.log(`  ✅ Valid: ${entry.toString()}`);
      } catch (error) {
        console.log(`  ❌ Invalid: ${error.message}`);
        return;
      }
    }

    // Step 3: Submit reports
    console.log('\n📤 Step 3: Submitting reports...');
    await session.writeReports(entries);
    console.log('✅ All reports submitted successfully!\n');

    // Step 4: Read back the reports
    console.log('📖 Step 4: Reading today\'s reports...');
    const reports = await session.getReport(today);

    if (reports.length > 0) {
      console.log(`📊 Found ${reports.length} report(s) for today:\n`);
      reports.forEach((report, index) => {
        console.log(`📋 Report ${index + 1}:`);
        console.log(`   🏷️  Type: ${report.type}`);
        console.log(`   ⏱️  Duration: ${report.duration}`);
        console.log(`   📄 Text: ${report.text.substring(0, 80)}${report.text.length > 80 ? '...' : ''}`);
        console.log();
      });
    } else {
      console.log('📭 No reports found for today.');
    }

    // Step 5: Get available subjects
    console.log('📚 Step 5: Available subjects:');
    const subjects = await session.getSubjects();
    subjects.forEach(subject => {
      const isBuiltIn = parseInt(subject.id) <= 7;
      console.log(`   ${isBuiltIn ? '🔧' : '⭐'} ${subject.name} (ID: ${subject.id})`);
    });

    console.log('\n🎉 Basic usage example completed successfully!');

  } catch (error) {
    console.error('\n❌ Error occurred:');

    if (isAuthError(error)) {
      console.error('🔐 Authentication failed:', error.message);
      console.error('💡 Please check your username and password in environment variables or update the code');
    } else if (isNotLoggedInError(error)) {
      console.error('🚫 Not logged in:', error.message);
      console.error('💡 Make sure login was successful before performing operations');
    } else {
      console.error('💥 Unexpected error:', error.message);
    }
  } finally {
    // Always logout to clean up
    try {
      console.log('\n👋 Logging out...');
      await session.logout();
      console.log('✅ Logout successful!');
    } catch (error) {
      console.warn('⚠️ Logout warning:', error.message);
    }
  }
}

// Helper function to show environment setup
function showEnvironmentSetup() {
  console.log('🔧 Environment Setup:');
  console.log('Create a .env file with:');
  console.log('AZUBIHEFT_USERNAME=your-username');
  console.log('AZUBIHEFT_PASSWORD=your-password');
  console.log('');
  console.log('Or modify the code to use your credentials directly.');
  console.log('⚠️ Never commit credentials to version control!\n');
}

// Run the example
if (import.meta.url === `file://${process.argv[1]}`) {
  // Check if credentials are available
  if (!process.env.AZUBIHEFT_USERNAME || !process.env.AZUBIHEFT_PASSWORD) {
    showEnvironmentSetup();
  }

  basicUsageExample().catch(error => {
    console.error('💥 Example failed:', error);
    process.exit(1);
  });
}

export { basicUsageExample };