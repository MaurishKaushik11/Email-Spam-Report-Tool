const fs = require('fs').promises;
const path = require('path');

interface TestResult {
  provider: string;
  emailAddress: string;
  status: string;
  folder?: string;
  error?: string;
}

interface ReportData {
  testId: string;
  testCode: string;
  completedAt: Date;
  userEmail: string;
  results: TestResult[];
  deliverabilityScore: number;
  recommendations: Array<{type: string, message: string}>;
}

export class ReportService {
  private reportsDir: string;

  constructor() {
    this.reportsDir = path.join(__dirname, '../../reports');
    this.ensureReportsDir();
  }

  private async ensureReportsDir() {
    try {
      await fs.mkdir(this.reportsDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create reports directory:', error);
    }
  }

  /**
   * Generate a shareable report
   */
  async generateReport(reportData: ReportData): Promise<string> {
    const reportId = `report_${reportData.testId}_${Date.now()}`;
    const reportPath = path.join(this.reportsDir, `${reportId}.json`);

    try {
      // Save report data to file
      await fs.writeFile(reportPath, JSON.stringify(reportData, null, 2));

      // Generate public URL (in production, this would be a proper domain)
      const reportUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/report/${reportId}`;

      console.log(`Report generated: ${reportUrl}`);
      return reportUrl;

    } catch (error) {
      console.error('Failed to generate report:', error);
      throw error;
    }
  }

  /**
   * Get report data by ID
   */
  async getReport(reportId: string): Promise<ReportData | null> {
    const reportPath = path.join(this.reportsDir, `${reportId}.json`);

    try {
      const reportData = await fs.readFile(reportPath, 'utf8');
      return JSON.parse(reportData);
    } catch (error) {
      console.error('Failed to get report:', error);
      return null;
    }
  }

  /**
   * Generate HTML report for sharing
   */
  generateHTMLReport(reportData: ReportData): string {
    const resultsHTML = reportData.results.map(result => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
          <strong>${result.provider}</strong><br>
          <small style="color: #6b7280;">${result.emailAddress}</small>
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">
          <span style="background: ${result.status === 'found' ? '#dcfce7' : '#fef2f2'};
                       color: ${result.status === 'found' ? '#166534' : '#991b1b'};
                       padding: 4px 8px; border-radius: 4px; font-size: 12px;">
            ${result.status === 'found' ? 'Found' : 'Not Found'}
          </span>
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">
          ${result.folder ? `<span style="font-weight: bold;">${result.folder}</span>` : '-'}
        </td>
      </tr>
    `).join('');

    const recommendationsHTML = reportData.recommendations.map(rec => `
      <div style="background: ${rec.type === 'warning' ? '#fef3c7' : rec.type === 'success' ? '#dcfce7' : '#eff6ff'};
                  border-left: 4px solid ${rec.type === 'warning' ? '#f59e0b' : rec.type === 'success' ? '#10b981' : '#3b82f6'};
                  padding: 12px; margin: 8px 0; border-radius: 4px;">
        ${rec.message}
      </div>
    `).join('');

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Deliverability Report</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #374151;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background: #f9fafb;
          }
          .header {
            text-align: center;
            background: white;
            padding: 40px;
            border-radius: 12px;
            margin-bottom: 30px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          }
          .score {
            font-size: 64px;
            font-weight: bold;
            color: #2563eb;
            margin: 0;
          }
          .score-label {
            color: #6b7280;
            font-size: 18px;
            margin-top: 8px;
          }
          .section {
            background: white;
            padding: 30px;
            border-radius: 12px;
            margin-bottom: 20px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          }
          table {
            width: 100%;
            border-collapse: collapse;
            background: white;
            border-radius: 8px;
            overflow: hidden;
          }
          th {
            background: #f9fafb;
            padding: 12px;
            text-align: left;
            font-weight: 600;
            color: #374151;
          }
          td {
            padding: 12px;
            border-bottom: 1px solid #e5e7eb;
          }
          .footer {
            text-align: center;
            color: #6b7280;
            font-size: 14px;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Email Deliverability Report</h1>
          <div class="score">${reportData.deliverabilityScore}%</div>
          <div class="score-label">Deliverability Score</div>
        </div>

        <div class="section">
          <h2>Test Results</h2>
          <table>
            <thead>
              <tr>
                <th>Provider</th>
                <th>Status</th>
                <th>Folder</th>
              </tr>
            </thead>
            <tbody>
              ${resultsHTML}
            </tbody>
          </table>
        </div>

        <div class="section">
          <h2>Recommendations</h2>
          ${recommendationsHTML}
        </div>

        <div class="footer">
          <p>Test completed on: ${reportData.completedAt.toLocaleString()}</p>
          <p>Test code: ${reportData.testCode}</p>
          <p>Generated by Email Spam Report Tool</p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Clean up old reports (older than 30 days)
   */
  async cleanupOldReports(): Promise<void> {
    try {
      const files = await fs.readdir(this.reportsDir);
      const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);

      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(this.reportsDir, file);
          const stats = await fs.stat(filePath);

          if (stats.mtime.getTime() < thirtyDaysAgo) {
            await fs.unlink(filePath);
            console.log(`Cleaned up old report: ${file}`);
          }
        }
      }
    } catch (error) {
      console.error('Failed to cleanup old reports:', error);
    }
  }
}