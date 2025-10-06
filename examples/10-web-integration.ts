/**
 * 🌐 Web Integration Example
 *
 * This example demonstrates integrating azubiheft-api with web applications:
 * - Express.js REST API server
 * - Authentication middleware
 * - Real-time updates with WebSockets
 * - Frontend integration patterns
 * - Security best practices
 * - Rate limiting and caching
 */

import {
  Session,
  Entry,
  EntryType,
  TimeHelper,
  isAuthError,
  isNotLoggedInError,
  ApiError
} from '../src/index.js';

// Mock Express.js types for the example
interface Request {
  body: any;
  params: any;
  query: any;
  session?: any;
  user?: any;
}

interface Response {
  status: (code: number) => Response;
  json: (data: any) => void;
  send: (data: any) => void;
}

interface NextFunction {
  (error?: any): void;
}

// Session store for managing multiple user sessions
class SessionStore {
  private sessions: Map<string, { session: Session; lastUsed: Date }> = new Map();
  private readonly SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

  async getSession(userId: string): Promise<Session | null> {
    const sessionData = this.sessions.get(userId);

    if (!sessionData) {
      return null;
    }

    // Check if session has expired
    if (Date.now() - sessionData.lastUsed.getTime() > this.SESSION_TIMEOUT) {
      this.sessions.delete(userId);
      return null;
    }

    // Update last used time
    sessionData.lastUsed = new Date();
    return sessionData.session;
  }

  async createSession(userId: string, credentials: { username: string; password: string }): Promise<Session> {
    const session = new Session();
    await session.login(credentials);

    this.sessions.set(userId, {
      session,
      lastUsed: new Date()
    });

    return session;
  }

  async removeSession(userId: string): Promise<void> {
    const sessionData = this.sessions.get(userId);
    if (sessionData) {
      try {
        await sessionData.session.logout();
      } catch (error) {
        console.warn('Error during logout:', error.message);
      }
      this.sessions.delete(userId);
    }
  }

  cleanup(): void {
    const now = Date.now();
    for (const [userId, sessionData] of this.sessions) {
      if (now - sessionData.lastUsed.getTime() > this.SESSION_TIMEOUT) {
        this.removeSession(userId);
      }
    }
  }
}

// API Controller class
class AzubiheftAPIController {
  private sessionStore: SessionStore;

  constructor() {
    this.sessionStore = new SessionStore();

    // Cleanup expired sessions every 10 minutes
    setInterval(() => this.sessionStore.cleanup(), 10 * 60 * 1000);
  }

  // Authentication middleware
  async authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.session?.userId || req.user?.id;

      if (!userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const session = await this.sessionStore.getSession(userId);

      if (!session) {
        res.status(401).json({ error: 'Session expired, please login again' });
        return;
      }

      // Verify session is still valid
      const isValid = await session.isLoggedIn();
      if (!isValid) {
        await this.sessionStore.removeSession(userId);
        res.status(401).json({ error: 'Session invalid, please login again' });
        return;
      }

      req.azubiheftSession = session;
      next();
    } catch (error) {
      console.error('Authentication error:', error);
      res.status(500).json({ error: 'Authentication service error' });
    }
  }

  // Login endpoint
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        res.status(400).json({ error: 'Username and password are required' });
        return;
      }

      // Generate user session ID (in real app, this would be from your auth system)
      const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const session = await this.sessionStore.createSession(userId, { username, password });

      // Store user session (in real app, you'd use proper session management)
      req.session = { userId };

      res.json({
        success: true,
        message: 'Login successful',
        userId: userId
      });

    } catch (error) {
      if (isAuthError(error)) {
        res.status(401).json({ error: 'Invalid credentials' });
      } else {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login service error' });
      }
    }
  }

  // Logout endpoint
  async logout(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.session?.userId;

      if (userId) {
        await this.sessionStore.removeSession(userId);
        req.session = null;
      }

      res.json({ success: true, message: 'Logout successful' });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Logout service error' });
    }
  }

  // Get reports endpoint
  async getReports(req: Request, res: Response): Promise<void> {
    try {
      const session: Session = req.azubiheftSession;
      const { date, includeFormatting } = req.query;

      const reportDate = date ? new Date(date) : new Date();
      const reports = await session.getReport(reportDate, includeFormatting === 'true');

      res.json({
        success: true,
        date: reportDate.toISOString().split('T')[0],
        reports,
        totalEntries: reports.length
      });

    } catch (error) {
      console.error('Get reports error:', error);
      res.status(500).json({ error: 'Failed to fetch reports' });
    }
  }

  // Add report endpoint
  async addReport(req: Request, res: Response): Promise<void> {
    try {
      const session: Session = req.azubiheftSession;
      const { message, timeSpent, entryType, date } = req.body;

      // Validate input
      if (!message || !timeSpent) {
        res.status(400).json({ error: 'Message and timeSpent are required' });
        return;
      }

      const reportDate = date ? new Date(date) : new Date();
      const type = entryType || EntryType.BETRIEB;

      const entry = new Entry(reportDate, message, timeSpent, type);

      // Validate entry
      entry.validate();

      await session.writeReports([entry]);

      res.json({
        success: true,
        message: 'Report added successfully',
        entry: {
          date: reportDate.toISOString().split('T')[0],
          message,
          timeSpent,
          entryType: type
        }
      });

    } catch (error) {
      if (error.message.includes('Invalid') || error.message.includes('format')) {
        res.status(400).json({ error: error.message });
      } else {
        console.error('Add report error:', error);
        res.status(500).json({ error: 'Failed to add report' });
      }
    }
  }

  // Delete report endpoint
  async deleteReport(req: Request, res: Response): Promise<void> {
    try {
      const session: Session = req.azubiheftSession;
      const { date } = req.params;
      const { entryNumber } = req.query;

      const reportDate = new Date(date);
      const entryNum = entryNumber ? parseInt(entryNumber as string) : undefined;

      await session.deleteReport(reportDate, entryNum);

      res.json({
        success: true,
        message: entryNum ? `Entry ${entryNum} deleted` : 'All entries deleted',
        date: date
      });

    } catch (error) {
      console.error('Delete report error:', error);
      res.status(500).json({ error: 'Failed to delete report' });
    }
  }

  // Get subjects endpoint
  async getSubjects(req: Request, res: Response): Promise<void> {
    try {
      const session: Session = req.azubiheftSession;
      const subjects = await session.getSubjects();

      res.json({
        success: true,
        subjects,
        totalSubjects: subjects.length
      });

    } catch (error) {
      console.error('Get subjects error:', error);
      res.status(500).json({ error: 'Failed to fetch subjects' });
    }
  }

  // Add subject endpoint
  async addSubject(req: Request, res: Response): Promise<void> {
    try {
      const session: Session = req.azubiheftSession;
      const { name } = req.body;

      if (!name) {
        res.status(400).json({ error: 'Subject name is required' });
        return;
      }

      await session.addSubject(name);

      res.json({
        success: true,
        message: 'Subject added successfully',
        subjectName: name
      });

    } catch (error) {
      console.error('Add subject error:', error);
      res.status(500).json({ error: 'Failed to add subject' });
    }
  }

  // Weekly summary endpoint
  async getWeeklySummary(req: Request, res: Response): Promise<void> {
    try {
      const session: Session = req.azubiheftSession;
      const { date } = req.query;

      const targetDate = date ? new Date(date) : new Date();
      const weekInfo = TimeHelper.getISOWeek(targetDate);

      // Collect week data (simplified implementation)
      const summary = await this.calculateWeeklySummary(session, weekInfo);

      res.json({
        success: true,
        week: weekInfo.week,
        year: weekInfo.year,
        summary
      });

    } catch (error) {
      console.error('Weekly summary error:', error);
      res.status(500).json({ error: 'Failed to generate weekly summary' });
    }
  }

  private async calculateWeeklySummary(session: Session, weekInfo: { week: number; year: number }) {
    // This is a simplified implementation
    // In a real app, you'd calculate the actual week boundaries and collect all data
    const today = new Date();
    const reports = await session.getReport(today);

    const totalMinutes = reports.reduce((sum, report) => {
      return sum + TimeHelper.timeStringToMinutes(report.duration);
    }, 0);

    return {
      totalHours: TimeHelper.minutesToTimeString(totalMinutes),
      entriesCount: reports.length,
      averageDaily: TimeHelper.minutesToTimeString(Math.round(totalMinutes / 7)) // Approximate
    };
  }
}

// WebSocket handler for real-time updates
class WebSocketHandler {
  private connections: Set<any> = new Set();

  handleConnection(ws: any): void {
    console.log('New WebSocket connection');
    this.connections.add(ws);

    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message);
        this.handleMessage(ws, data);
      } catch (error) {
        ws.send(JSON.stringify({ error: 'Invalid message format' }));
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
      this.connections.delete(ws);
    });

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'WebSocket connection established'
    }));
  }

  private handleMessage(ws: any, data: any): void {
    switch (data.type) {
      case 'subscribe':
        ws.userId = data.userId;
        ws.send(JSON.stringify({
          type: 'subscribed',
          message: 'Subscribed to real-time updates'
        }));
        break;

      case 'ping':
        ws.send(JSON.stringify({ type: 'pong' }));
        break;

      default:
        ws.send(JSON.stringify({ error: 'Unknown message type' }));
    }
  }

  broadcastUpdate(userId: string, update: any): void {
    const message = JSON.stringify({
      type: 'update',
      userId,
      data: update
    });

    this.connections.forEach(ws => {
      if (ws.userId === userId && ws.readyState === 1) { // WebSocket.OPEN
        ws.send(message);
      }
    });
  }
}

// Frontend integration examples
const frontendExamples = {
  // React component example
  reactComponent: `
import React, { useState, useEffect } from 'react';

function AzubiheftDashboard() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await fetch('/api/azubiheft/reports', {
        credentials: 'include'
      });
      const data = await response.json();

      if (data.success) {
        setReports(data.reports);
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const addReport = async (message, timeSpent) => {
    try {
      const response = await fetch('/api/azubiheft/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          message,
          timeSpent,
          entryType: 1 // BETRIEB
        })
      });

      const data = await response.json();

      if (data.success) {
        fetchReports(); // Refresh the list
      }
    } catch (error) {
      console.error('Failed to add report:', error);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h1>Today's Reports</h1>
      <div>
        {reports.map((report, index) => (
          <div key={index} className="report-item">
            <span className="duration">{report.duration}</span>
            <span className="type">{report.type}</span>
            <span className="text">{report.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AzubiheftDashboard;
  `,

  // JavaScript API client
  apiClient: `
class AzubiheftAPIClient {
  constructor(baseURL = '/api/azubiheft') {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const response = await fetch(\`\${this.baseURL}\${endpoint}\`, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    return data;
  }

  async login(username, password) {
    return this.request('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
  }

  async getReports(date = null) {
    const params = date ? \`?date=\${date}\` : '';
    return this.request(\`/reports\${params}\`);
  }

  async addReport(message, timeSpent, entryType = 1) {
    return this.request('/reports', {
      method: 'POST',
      body: JSON.stringify({ message, timeSpent, entryType })
    });
  }

  async deleteReport(date, entryNumber = null) {
    const params = entryNumber ? \`?entryNumber=\${entryNumber}\` : '';
    return this.request(\`/reports/\${date}\${params}\`, {
      method: 'DELETE'
    });
  }

  async getSubjects() {
    return this.request('/subjects');
  }

  async addSubject(name) {
    return this.request('/subjects', {
      method: 'POST',
      body: JSON.stringify({ name })
    });
  }
}
  `
};

// Mock Express server setup
async function webIntegrationExample() {
  console.log('🌐 Starting Web Integration Example\n');

  console.log('This example demonstrates how to integrate azubiheft-api with web applications.\n');

  console.log('📋 API Endpoints that would be available:');
  console.log('═'.repeat(60));
  console.log('POST   /api/azubiheft/login           - User authentication');
  console.log('POST   /api/azubiheft/logout          - User logout');
  console.log('GET    /api/azubiheft/reports         - Get reports for date');
  console.log('POST   /api/azubiheft/reports         - Add new report');
  console.log('DELETE /api/azubiheft/reports/:date   - Delete reports');
  console.log('GET    /api/azubiheft/subjects        - Get all subjects');
  console.log('POST   /api/azubiheft/subjects        - Add new subject');
  console.log('GET    /api/azubiheft/weekly          - Get weekly summary');

  console.log('\n🔧 Express.js Server Setup:');
  console.log('─'.repeat(50));
  console.log(`
const express = require('express');
const session = require('express-session');
const { AzubiheftAPIController } = require('./web-integration');

const app = express();
const controller = new AzubiheftAPIController();

// Middleware
app.use(express.json());
app.use(session({
  secret: 'your-secret-key',
  resave: false,
  saveUninitialized: false
}));

// Authentication routes
app.post('/api/azubiheft/login', controller.login.bind(controller));
app.post('/api/azubiheft/logout', controller.logout.bind(controller));

// Authenticated routes
app.use('/api/azubiheft/*', controller.authenticate.bind(controller));
app.get('/api/azubiheft/reports', controller.getReports.bind(controller));
app.post('/api/azubiheft/reports', controller.addReport.bind(controller));
app.delete('/api/azubiheft/reports/:date', controller.deleteReport.bind(controller));
app.get('/api/azubiheft/subjects', controller.getSubjects.bind(controller));
app.post('/api/azubiheft/subjects', controller.addSubject.bind(controller));
app.get('/api/azubiheft/weekly', controller.getWeeklySummary.bind(controller));

app.listen(3000, () => {
  console.log('🚀 Azubiheft API server running on port 3000');
});
`);

  console.log('\n📡 WebSocket Integration:');
  console.log('─'.repeat(50));
  console.log(`
const WebSocket = require('ws');
const { WebSocketHandler } = require('./web-integration');

const wss = new WebSocket.Server({ port: 8080 });
const wsHandler = new WebSocketHandler();

wss.on('connection', (ws) => {
  wsHandler.handleConnection(ws);
});

// Send real-time updates when reports are added/modified
// wsHandler.broadcastUpdate(userId, { type: 'reportAdded', data: newReport });
`);

  console.log('\n🎨 Frontend Integration Examples:');
  console.log('─'.repeat(50));

  // Demonstrate the controller functionality
  console.log('\n🧪 Testing API Controller:');
  const controller = new AzubiheftAPIController();

  // Mock request/response objects
  const mockReq: Request = {
    body: { username: 'test', password: 'test' },
    params: {},
    query: {},
    session: {}
  };

  const mockRes: Response = {
    status: (code: number) => mockRes,
    json: (data: any) => console.log(`   Response [${mockRes.statusCode || 200}]:`, JSON.stringify(data, null, 2)),
    send: (data: any) => console.log(`   Response:`, data)
  };

  console.log('\n🔐 Simulating login request...');
  try {
    await controller.login(mockReq, mockRes);
  } catch (error) {
    console.log(`   Login simulation completed (would require real credentials)`);
  }

  console.log('\n📊 Frontend Examples:');
  console.log('\n🔹 React Component (simplified):');
  console.log(frontendExamples.reactComponent.substring(0, 500) + '...');

  console.log('\n🔹 JavaScript API Client:');
  console.log(frontendExamples.apiClient.substring(0, 500) + '...');

  console.log('\n🔒 Security Considerations:');
  console.log('─'.repeat(50));
  console.log('• Use HTTPS in production');
  console.log('• Implement proper CORS policies');
  console.log('• Add rate limiting for API endpoints');
  console.log('• Validate and sanitize all inputs');
  console.log('• Use secure session management');
  console.log('• Implement proper error handling');
  console.log('• Add request logging and monitoring');
  console.log('• Use environment variables for secrets');

  console.log('\n⚡ Performance Optimizations:');
  console.log('─'.repeat(50));
  console.log('• Implement Redis for session storage');
  console.log('• Add caching for frequently accessed data');
  console.log('• Use connection pooling for database operations');
  console.log('• Implement request batching where possible');
  console.log('• Add compression middleware');
  console.log('• Use CDN for static assets');

  console.log('\n🎉 Web integration example completed!');
  console.log('\n💡 To implement this in your project:');
  console.log('1. Install required dependencies: express, express-session, ws');
  console.log('2. Set up the Express routes and middleware');
  console.log('3. Implement authentication in your frontend');
  console.log('4. Connect your UI components to the API endpoints');
  console.log('5. Add WebSocket support for real-time updates');
}

export {
  webIntegrationExample,
  AzubiheftAPIController,
  WebSocketHandler,
  SessionStore,
  frontendExamples
};

// Run the example
if (import.meta.url === `file://${process.argv[1]}`) {
  webIntegrationExample().catch(error => {
    console.error('💥 Web integration example failed:', error);
    process.exit(1);
  });
}