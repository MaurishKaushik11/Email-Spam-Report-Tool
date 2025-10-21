const nodemailer = require('nodemailer');

interface EmailNotificationConfig {
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  fromEmail?: string;
}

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
  reportUrl?: string;
}

export class EmailNotificationService {
  private transporter: any;
  private config: EmailNotificationConfig;

  constructor(config: EmailNotificationConfig = {}) {
    this.config = {
      smtpHost: config.smtpHost || process.env.SMTP_HOST || 'smtp.gmail.com',
      smtpPort: config.smtpPort || parseInt(process.env.SMTP_PORT || '587'),
      smtpUser: config.smtpUser || process.env.SMTP_USER,
      smtpPass: config.smtpPass || process.env.SMTP_PASS,
      fromEmail: config.fromEmail || process.env.SMTP_USER || 'noreply@inboxreport.dev',
      ...config
    };

    this.initializeTransporter();
  }

  private initializeTransporter() {
    if (!this.config.smtpUser || !this.config.smtpPass) {
      console.warn('SMTP credentials not configured. Email notifications will not work.');
      return;
    }

    this.transporter = nodemailer.createTransporter({
      host: this.config.smtpHost,
      port: this.config.smtpPort,
      secure: this.config.smtpPort === 465, // true for 465, false for other ports
      auth: {
        user: this.config.smtpUser,
        pass: this.config.smtpPass,
      },
      tls: {
        rejectUnauthorized: false
      }
    });
  }

  /**
   * Send test completion notification with results
   */
  async sendTestResults(reportData: ReportData): Promise<boolean> {
    if (!this.transporter) {
      console.error('Email transporter not initialized');
      return false;
    }

    try {
      const subject = `Email Deliverability Test Results - ${reportData.deliverabilityScore}% Score`;

      const htmlContent = this.generateResultsHTML(reportData);
      const textContent = this.generateResultsText(reportData);

      const mailOptions = {
        from: `"Email Spam Report Tool" <${this.config.fromEmail}>`,
        to: reportData.userEmail,
        subject,
        text: textContent,
        html: htmlContent,
      };

      await this.transporter.sendMail(mailOptions);

      console.log(`Test results sent to ${reportData.userEmail}`);
      return true;

    } catch (error) {
      console.error('Failed to send test results email:', error);
      return false;
    }
  }

  /**
   * Send test creation confirmation
   */
  async sendTestCreated(testCode: string, userEmail: string, testInboxes: string[]): Promise<boolean> {
    if (!this.transporter) {
      console.error('Email transporter not initialized');
      return false;
    }

    try {
      const subject = 'Email Deliverability Test Created';
      const testInboxesList = testInboxes.map(addr => `• ${addr}`).join('\n');

      const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Email Deliverability Test Created</h2>
          <p>Your test has been created successfully!</p>

          <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Test Code: <strong style="color: #2563eb;">${testCode}</strong></h3>
            <p>Include this code in your email subject or body when sending to the test addresses.</p>
          </div>

          <h3>Test Email Addresses:</h3>
          <ul>
            ${testInboxes.map(addr => `<li>${addr}</li>`).join('')}
          </ul>

          <div style="background: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h4 style="margin-top: 0; color: #92400e;">Next Steps:</h4>
            <ol>
              <li>Send an email from your account to ALL addresses above</li>
              <li>Include the test code <strong>${testCode}</strong> in the subject or body</li>
              <li>Wait 2-5 minutes for our analysis</li>
              <li>Check your email for the detailed report</li>
            </ol>
          </div>

          <p>Questions? Contact our support team.</p>
        </div>
      `;

      const textContent = `
Email Deliverability Test Created

Your test has been created successfully!

Test Code: ${testCode}
Include this code in your email subject or body when sending to the test addresses.

Test Email Addresses:
${testInboxes.map(addr => `• ${addr}`).join('\n')}

Next Steps:
1. Send an email from your account to ALL addresses above
2. Include the test code ${testCode} in the subject or body
3. Wait 2-5 minutes for our analysis
4. Check your email for the detailed report

Questions? Contact our support team.
      `;

      const mailOptions = {
        from: `"Email Spam Report Tool" <${this.config.fromEmail}>`,
        to: userEmail,
        subject,
        text: textContent,
        html: htmlContent,
      };

      await this.transporter.sendMail(mailOptions);

      console.log(`Test creation confirmation sent to ${userEmail}`);
      return true;

    } catch (error) {
      console.error('Failed to send test creation email:', error);
      return false;
    }
  }

  private generateResultsHTML(reportData: ReportData): string {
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
      <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto;">
        <h1 style="color: #2563eb; text-align: center;">Email Deliverability Report</h1>

        <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
          <h2 style="margin: 0; color: #2563eb; font-size: 48px;">${reportData.deliverabilityScore}%</h2>
          <p style="margin: 8px 0 0 0; color: #6b7280;">Deliverability Score</p>
        </div>

        <h2>Test Results</h2>
        <table style="width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden;">
          <thead>
            <tr style="background: #f9fafb;">
              <th style="padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb;">Provider</th>
              <th style="padding: 12px; text-align: center; border-bottom: 1px solid #e5e7eb;">Status</th>
              <th style="padding: 12px; text-align: center; border-bottom: 1px solid #e5e7eb;">Folder</th>
            </tr>
          </thead>
          <tbody>
            ${resultsHTML}
          </tbody>
        </table>

        <h2 style="margin-top: 30px;">Recommendations</h2>
        ${recommendationsHTML}

        ${reportData.reportUrl ? `
          <div style="text-align: center; margin: 30px 0;">
            <a href="${reportData.reportUrl}"
               style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              View Detailed Report
            </a>
          </div>
        ` : ''}

        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 14px; color: #6b7280;">
          <p>Test completed on: ${reportData.completedAt.toLocaleString()}</p>
          <p>Test code: ${reportData.testCode}</p>
          <p>This report was generated by Email Spam Report Tool</p>
        </div>
      </div>
    `;
  }

  private generateResultsText(reportData: ReportData): string {
    const resultsText = reportData.results.map(result =>
      `${result.provider} (${result.emailAddress}): ${result.status === 'found' ? `Found in ${result.folder}` : 'Not Found'}`
    ).join('\n');

    const recommendationsText = reportData.recommendations.map(rec =>
      `${rec.type.toUpperCase()}: ${rec.message}`
    ).join('\n\n');

    return `
Email Deliverability Report

DELIVERABILITY SCORE: ${reportData.deliverabilityScore}%

TEST RESULTS:
${resultsText}

RECOMMENDATIONS:
${recommendationsText}

Test completed on: ${reportData.completedAt.toLocaleString()}
Test code: ${reportData.testCode}

${reportData.reportUrl ? `View detailed report: ${reportData.reportUrl}` : ''}

This report was generated by Email Spam Report Tool
    `.trim();
  }

  /**
   * Check if email service is configured
   */
  isConfigured(): boolean {
    return !!(this.config.smtpUser && this.config.smtpPass && this.transporter);
  }
}