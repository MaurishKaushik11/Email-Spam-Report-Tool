const { GmailService } = require('./gmail.service');
const { OutlookService } = require('./outlook.service');
const { YahooService } = require('./yahoo.service');
const { AOLService } = require('./aol.service');
const { ProtonService } = require('./proton.service');

interface EmailProvider {
  name: string;
  email: string;
  service: any;
  type: 'oauth' | 'imap';
}

interface TestResult {
  provider: string;
  emailAddress: string;
  status: 'found' | 'not_found' | 'error';
  folder?: string;
  messageId?: string;
  error?: string;
  checkedAt: Date;
}

class EmailScannerService {
  private providers: EmailProvider[] = [];

  constructor() {
    this.initializeProviders();
  }

  private initializeProviders() {
    // Gmail provider
    if (process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET) {
      this.providers.push({
        name: 'Gmail',
        email: 'test-gmail@inboxreport.dev',
        service: new GmailService(),
        type: 'oauth'
      });
    }

    // Outlook provider
    if (process.env.OUTLOOK_CLIENT_ID && process.env.OUTLOOK_CLIENT_SECRET) {
      this.providers.push({
        name: 'Outlook',
        email: 'test-outlook@inboxreport.dev',
        service: new OutlookService(),
        type: 'oauth'
      });
    }

    // Yahoo provider
    if (process.env.YAHOO_CLIENT_ID && process.env.YAHOO_CLIENT_SECRET) {
      this.providers.push({
        name: 'Yahoo',
        email: 'test-yahoo@inboxreport.dev',
        service: new YahooService(),
        type: 'oauth'
      });
    }

    // AOL provider
    if (process.env.AOL_CLIENT_ID && process.env.AOL_CLIENT_SECRET) {
      this.providers.push({
        name: 'AOL',
        email: 'test-aol@inboxreport.dev',
        service: new AOLService(),
        type: 'oauth'
      });
    }

    // ProtonMail provider (IMAP)
    if (process.env.PROTON_EMAIL && process.env.PROTON_PASSWORD) {
      this.providers.push({
        name: 'ProtonMail',
        email: 'test-proton@inboxreport.dev',
        service: new ProtonService(),
        type: 'imap'
      });
    }

    console.log(`Initialized ${this.providers.length} email providers`);
  }

  /**
   * Scan all providers for a specific test code
   */
  async scanForTestCode(testCode: string): Promise<TestResult[]> {
    const results: TestResult[] = [];

    for (const provider of this.providers) {
      const startTime = Date.now();

      try {
        console.log(`Scanning ${provider.name} for test code: ${testCode}`);

        let emailFound = null;

        if (provider.type === 'oauth') {
          emailFound = await provider.service.findEmailByTestCode(testCode);
        } else if (provider.type === 'imap') {
          // For ProtonMail, search all folders
          const result = await provider.service.searchAllFolders(testCode);
          if (result) {
            emailFound = result.message;
          }
        }

        if (emailFound) {
          let folder = 'Inbox'; // Default

          try {
            if (provider.type === 'oauth') {
              folder = await provider.service.getEmailFolder(emailFound.id);
            } else if (provider.type === 'imap') {
              // For IMAP services, we need to determine folder differently
              folder = 'Inbox'; // Simplified for now
            }
          } catch (error) {
            console.error(`Failed to get folder for ${provider.name}:`, error);
          }

          results.push({
            provider: provider.name,
            emailAddress: provider.email,
            status: 'found',
            folder,
            messageId: emailFound.id,
            checkedAt: new Date()
          });

          console.log(`✅ Found email in ${provider.name} (${folder})`);
        } else {
          results.push({
            provider: provider.name,
            emailAddress: provider.email,
            status: 'not_found',
            checkedAt: new Date()
          });

          console.log(`❌ Email not found in ${provider.name}`);
        }

      } catch (error) {
        console.error(`Error scanning ${provider.name}:`, error);

        results.push({
          provider: provider.name,
          emailAddress: provider.email,
          status: 'error',
          error: error instanceof Error ? error.message : String(error),
          checkedAt: new Date()
        });
      }

      // Add delay between providers to avoid rate limiting
      const elapsed = Date.now() - startTime;
      if (elapsed < 1000) {
        await new Promise(resolve => setTimeout(resolve, 1000 - elapsed));
      }
    }

    return results;
  }

  /**
   * Get available providers
   */
  getAvailableProviders() {
    return this.providers.map(p => ({
      name: p.name,
      email: p.email,
      type: p.type,
      configured: p.type === 'oauth' ?
        p.service.isAuthenticated() :
        p.service.isConfigured()
    }));
  }

  /**
   * Get authentication URLs for OAuth providers
   */
  getAuthUrls() {
    const authUrls: Record<string, string> = {};

    for (const provider of this.providers) {
      if (provider.type === 'oauth') {
        try {
          authUrls[provider.name.toLowerCase()] = provider.service.getAuthUrl();
        } catch (error) {
          console.error(`Failed to get auth URL for ${provider.name}:`, error);
        }
      }
    }

    return authUrls;
  }

  /**
   * Calculate deliverability score based on results
   */
  calculateDeliverabilityScore(results: TestResult[]): number {
    const totalProviders = results.length;
    const successfulDeliveries = results.filter(r => r.status === 'found').length;
    const inboxDeliveries = results.filter(r => r.folder === 'Inbox').length;

    if (totalProviders === 0) return 0;

    // Score based on inbox delivery rate
    const inboxRate = inboxDeliveries / successfulDeliveries;
    const baseScore = (successfulDeliveries / totalProviders) * 100;

    // Bonus for inbox delivery
    const inboxBonus = inboxRate * 20; // Up to 20 points bonus

    return Math.min(100, Math.round(baseScore + inboxBonus));
  }

  /**
   * Generate recommendations based on results
   */
  generateRecommendations(results: TestResult[]): Array<{type: string, message: string}> {
    const recommendations = [];
    const spamResults = results.filter(r => r.folder === 'Spam');
    const notFoundResults = results.filter(r => r.status === 'not_found');

    if (spamResults.length > 0) {
      recommendations.push({
        type: 'warning',
        message: `${spamResults.length} email(s) landed in spam. Consider improving your sender reputation and email content.`
      });
    }

    if (notFoundResults.length > 0) {
      recommendations.push({
        type: 'info',
        message: `${notFoundResults.length} email(s) were not found. This could indicate delivery issues or delays.`
      });
    }

    const inboxResults = results.filter(r => r.folder === 'Inbox');
    if (inboxResults.length >= 3) {
      recommendations.push({
        type: 'success',
        message: 'Great deliverability! Most of your emails reached the inbox.'
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        type: 'info',
        message: 'Your email deliverability looks good. Keep monitoring for any changes.'
      });
    }

    return recommendations;
  }
}

module.exports = { EmailScannerService };
