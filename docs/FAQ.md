# ❓ Frequently Asked Questions

Common questions and answers about azubiheft-api.

## 📚 Table of Contents

- [🎯 General Questions](#-general-questions)
- [🔧 Technical Questions](#-technical-questions)
- [🔐 Security & Privacy](#-security--privacy)
- [⚡ Performance & Limits](#-performance--limits)
- [🚀 Usage & Best Practices](#-usage--best-practices)
- [🤝 Contributing & Support](#-contributing--support)

---

## 🎯 General Questions

### Q: What is azubiheft-api?

**A:** azubiheft-api is an unofficial TypeScript/Node.js client library for automating interactions with [azubiheft.de](https://azubiheft.de), a platform used in Germany for managing apprenticeship training records (Berichtsheft).

### Q: Is this an official API?

**A:** No, this is an **unofficial** client library. It works by automating web interactions with the azubiheft.de website. Always respect the platform's terms of service.

### Q: What can I do with this library?

**A:** You can:
- Automatically create daily/weekly reports
- Manage custom subjects and categories
- Export your training data in multiple formats
- Analyze your learning progress and time tracking
- Integrate azubiheft data into other applications
- Build automation workflows for repetitive tasks

### Q: Do I need an azubiheft.de account?

**A:** Yes, you need a valid azubiheft.de account with working credentials. The library authenticates using your existing username and password.

### Q: Is this compatible with the Python version?

**A:** Yes! This TypeScript version provides the same functionality as the original Python library, with additional features and better type safety. See our [Migration Guide](./MIGRATION.md) for details.

---

## 🔧 Technical Questions

### Q: What Node.js versions are supported?

**A:** Node.js 16.0.0 or higher is required. We recommend using the latest LTS version for best performance and security.

```bash
node --version  # Should be >= 16.0.0
```

### Q: Can I use this in the browser?

**A:** The library is designed for Node.js environments due to CORS restrictions and security considerations. For browser usage, you'll need to:
- Set up a backend proxy/API
- Handle CORS configuration
- Implement secure credential management

See the [Web Integration Example](../examples/10-web-integration.ts) for patterns.

### Q: Does it work with TypeScript?

**A:** Yes! The library is written in TypeScript and provides full type definitions out of the box:

```typescript
import { Session, Entry, EntryType } from 'azubiheft-api';

const session: Session = new Session();
const entry: Entry = new Entry(new Date(), 'Message', '08:00', EntryType.BETRIEB);
```

### Q: Can I use it with JavaScript (non-TypeScript)?

**A:** Absolutely! The library works perfectly with plain JavaScript:

```javascript
const { Session, Entry, EntryType } = require('azubiheft-api');

const session = new Session();
const entry = new Entry(new Date(), 'Message', '08:00', EntryType.BETRIEB);
```

### Q: How do I handle different module systems?

**A:** The library supports both CommonJS and ES Modules:

```javascript
// CommonJS
const { Session } = require('azubiheft-api');

// ES Modules
import { Session } from 'azubiheft-api';

// Dynamic import
const { Session } = await import('azubiheft-api');
```

### Q: What about bundlers like webpack, Rollup, etc.?

**A:** The library is bundler-friendly and includes proper export declarations. Most bundlers will work out of the box. For tree-shaking:

```typescript
// Import only what you need
import { Session, EntryType } from 'azubiheft-api';
```

---

## 🔐 Security & Privacy

### Q: How should I store my credentials securely?

**A:** Never hardcode credentials in your source code. Use environment variables:

```bash
# .env file (never commit this!)
AZUBIHEFT_USERNAME=your-username
AZUBIHEFT_PASSWORD=your-password
```

```typescript
// In your code
const credentials = {
  username: process.env.AZUBIHEFT_USERNAME!,
  password: process.env.AZUBIHEFT_PASSWORD!
};
```

For production, consider using:
- AWS Secrets Manager
- Azure Key Vault
- HashiCorp Vault
- Kubernetes Secrets

### Q: Is my data safe when using this library?

**A:** The library:
- Only communicates with azubiheft.de (no third-party services)
- Uses HTTPS for all requests
- Doesn't store credentials persistently
- Includes session management and automatic cleanup

However, you're responsible for:
- Securing your credentials
- Following your organization's security policies
- Complying with data protection regulations

### Q: Can I audit the network requests?

**A:** Yes! Enable debug logging to see all network activity:

```typescript
import { Session } from 'azubiheft-api';

// Enable debug mode (example)
process.env.DEBUG = 'azubiheft-api:*';

const session = new Session({
  timeout: 30000,
  userAgent: 'MyApp/1.0.0' // Custom user agent for tracking
});
```

### Q: Does the library collect any telemetry?

**A:** No. The library doesn't collect any telemetry, analytics, or usage data. All requests go directly to azubiheft.de.

---

## ⚡ Performance & Limits

### Q: How fast is the library?

**A:** Performance depends on:
- Network latency to azubiheft.de
- Number of concurrent operations
- Data size being processed

Typical response times:
- Login: 1-3 seconds
- Single report submission: 0.5-2 seconds
- Fetching daily reports: 0.5-1 second
- Subject management: 1-2 seconds

### Q: Are there rate limits?

**A:** azubiheft.de may have undocumented rate limits. Best practices:
- Avoid rapid-fire requests
- Use reasonable delays between operations
- Implement retry logic with exponential backoff
- Consider batching operations when possible

```typescript
// Example: Add delay between requests
await session.writeReport(entry1);
await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay
await session.writeReport(entry2);
```

### Q: Can I process large amounts of data?

**A:** Yes, but consider:
- Memory usage for large datasets
- Processing time for bulk operations
- Network stability for long-running tasks

See the [Batch Operations Example](../examples/02-batch-operations.ts) for efficient patterns.

### Q: How do I optimize performance?

**A:**
1. **Reuse sessions:**
   ```typescript
   // ✅ Good: Reuse session
   const session = new Session();
   await session.login(credentials);

   await session.writeReport(entry1);
   await session.writeReport(entry2);

   // ❌ Bad: Create new session each time
   ```

2. **Batch operations:**
   ```typescript
   // ✅ Better: Batch multiple entries
   await session.writeReports([entry1, entry2, entry3]);
   ```

3. **Use caching:**
   ```typescript
   // Cache subjects to avoid repeated API calls
   const subjects = await session.getSubjects();
   // Use cached subjects for multiple operations
   ```

---

## 🚀 Usage & Best Practices

### Q: What's the recommended project structure?

**A:** For larger projects:

```
my-azubiheft-automation/
├── src/
│   ├── config/
│   │   └── credentials.ts
│   ├── services/
│   │   ├── azubiheft.ts
│   │   └── reporting.ts
│   ├── models/
│   │   └── entry.ts
│   └── index.ts
├── .env
├── .gitignore
└── package.json
```

### Q: How do I handle errors gracefully?

**A:** Use specific error types and implement retry logic:

```typescript
import { isAuthError, isNotLoggedInError, ApiError } from 'azubiheft-api';

try {
  await session.writeReport(entry);
} catch (error) {
  if (isAuthError(error)) {
    // Handle authentication failure
    console.log('Please check your credentials');
  } else if (isNotLoggedInError(error)) {
    // Re-authenticate and retry
    await session.login(credentials);
    await session.writeReport(entry);
  } else if (error instanceof ApiError) {
    // Handle API-specific errors
    console.log(`API Error: ${error.statusCode} - ${error.message}`);
  }
}
```

### Q: Should I keep sessions open or create new ones?

**A:** For most use cases, reuse sessions:

```typescript
// ✅ Recommended: Session manager pattern
class AzubiheftService {
  private session?: Session;

  async getSession(): Promise<Session> {
    if (!this.session || !await this.session.isLoggedIn()) {
      this.session = new Session();
      await this.session.login(credentials);
    }
    return this.session;
  }

  async addReport(entry: Entry) {
    const session = await this.getSession();
    return session.writeReports([entry]);
  }
}
```

### Q: How do I validate user input?

**A:** Use the built-in validation and add your own:

```typescript
import { Entry, TimeHelper } from 'azubiheft-api';

function createValidatedEntry(
  date: string,
  message: string,
  timeSpent: string,
  type: number
): Entry {
  // Validate date
  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) {
    throw new Error('Invalid date format');
  }

  // Validate message
  if (!message || message.trim().length === 0) {
    throw new Error('Message cannot be empty');
  }

  // Validate time
  TimeHelper.validateTimeString(timeSpent);

  // Create and validate entry
  const entry = new Entry(parsedDate, message.trim(), timeSpent, type);
  entry.validate();

  return entry;
}
```

### Q: How do I schedule automated reports?

**A:** Use cron jobs or task schedulers:

```typescript
import cron from 'node-cron';

// Run every weekday at 6 PM
cron.schedule('0 18 * * 1-5', async () => {
  console.log('Creating daily report...');

  const entry = new Entry(
    new Date(),
    'Daily work completed',
    '08:00',
    EntryType.BETRIEB
  );

  try {
    await session.writeReports([entry]);
    console.log('Daily report created successfully');
  } catch (error) {
    console.error('Failed to create daily report:', error);
  }
});
```

### Q: Can I integrate this with CI/CD pipelines?

**A:** Yes! Example GitHub Actions workflow:

```yaml
name: Weekly Report
on:
  schedule:
    - cron: '0 18 * * 5'  # Every Friday at 6 PM

jobs:
  generate-report:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'

      - run: npm install
      - run: npm run generate-weekly-report
        env:
          AZUBIHEFT_USERNAME: ${{ secrets.AZUBIHEFT_USERNAME }}
          AZUBIHEFT_PASSWORD: ${{ secrets.AZUBIHEFT_PASSWORD }}
```

---

## 🤝 Contributing & Support

### Q: How do I report bugs or request features?

**A:**
1. Check existing [GitHub Issues](https://github.com/StandartCoder/azubiheft-api/issues)
2. Search for similar problems or requests
3. Create a new issue with:
   - Clear description of the problem/feature
   - Steps to reproduce (for bugs)
   - Your environment details
   - Code examples if applicable

### Q: Can I contribute to the project?

**A:** Absolutely! We welcome contributions:
- Bug fixes
- New features
- Documentation improvements
- Example additions
- Performance optimizations

See the contributing guidelines in the repository.

### Q: How do I stay updated?

**A:**
- Watch the [GitHub repository](https://github.com/StandartCoder/azubiheft-api) for updates
- Check the [changelog](./CHANGELOG.md) for version updates
- Follow semantic versioning for breaking changes

### Q: Is there a Discord/Slack community?

**A:** Currently, the best place for discussions is:
- GitHub Issues for bugs and features
- GitHub Discussions for general questions
- Stack Overflow with the `azubiheft-api` tag

### Q: Can I hire someone to implement this for me?

**A:** While we don't provide commercial support directly, you can:
- Hire freelance developers familiar with Node.js/TypeScript
- Consult with automation specialists
- Reach out to the community for recommendations

### Q: How stable is the API?

**A:** The library follows semantic versioning:
- **Major versions** (1.x to 2.x): Breaking changes
- **Minor versions** (1.1 to 1.2): New features, backward compatible
- **Patch versions** (1.1.1 to 1.1.2): Bug fixes, backward compatible

The underlying azubiheft.de website may change, which could require library updates.

---

## 🔍 Still have questions?

If your question isn't answered here:

1. **Check the documentation:**
   - [Basic Usage Guide](../README.md)
   - [Advanced Usage](./ADVANCED.md)
   - [Troubleshooting](./TROUBLESHOOTING.md)
   - [Examples](../examples/)

2. **Search existing resources:**
   - [GitHub Issues](https://github.com/StandartCoder/azubiheft-api/issues)
   - [GitHub Discussions](https://github.com/StandartCoder/azubiheft-api/discussions)

3. **Create a new issue or discussion:**
   - Be specific about your use case
   - Include code examples when relevant
   - Mention your environment (Node.js version, OS, etc.)

---

<div align="center">

**Found this FAQ helpful? Consider starring the project on GitHub! ⭐**

[📚 Documentation](../README.md) | [🐛 Report Issues](https://github.com/StandartCoder/azubiheft-api/issues) | [💬 Discussions](https://github.com/StandartCoder/azubiheft-api/discussions)

</div>