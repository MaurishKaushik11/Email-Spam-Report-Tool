const { google } = require('googleapis');
const fs = require('fs').promises;

interface GmailMessage {
  id: string;
  threadId: string;
  snippet: string;
  internalDate: string;
  labelIds: string[];
}

interface GmailServiceConfig {
  credentialsPath?: string;
  tokenPath?: string;
}

export class GmailService {
  private oauth2Client: any;
  private gmail: any;
  private config: GmailServiceConfig;

  constructor(config: GmailServiceConfig = {}) {
    this.config = {
      credentialsPath: config.credentialsPath || './credentials/gmail-credentials.json',
      tokenPath: config.tokenPath || './credentials/gmail-token.json',
      ...config
    };

    this.initializeAuth();
  }

  private async initializeAuth() {
    try {
      // Load credentials
      const credentials = JSON.parse(
        await fs.readFile(this.config.credentialsPath!, 'utf8')
      );

      const { client_id, client_secret, redirect_uris } = credentials.web || credentials.installed;

      // Create OAuth2 client
      this.oauth2Client = new google.auth.OAuth2(
        client_id,
        client_secret,
        redirect_uris[0]
      );

      // Load token if it exists
      try {
        const token = JSON.parse(
          await fs.readFile(this.config.tokenPath!, 'utf8')
        );
        this.oauth2Client.setCredentials(token);
      } catch (error) {
        console.log('No token found, authentication required');
      }

      // Initialize Gmail API
      this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    } catch (error) {
      console.error('Failed to initialize Gmail service:', error);
      throw error;
    }
  }

  /**
   * Get authorization URL for Gmail API
   */
  getAuthUrl() {
    const scopes = [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.modify'
    ];

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
    });
  }

  /**
   * Set access token after OAuth callback
   */
  async setAccessToken(code: string) {
    try {
      const { tokens } = await this.oauth2Client.getAccessToken(code);
      this.oauth2Client.setCredentials(tokens);

      // Save token for future use
      await fs.mkdir('./credentials', { recursive: true });
      await fs.writeFile(
        this.config.tokenPath!,
        JSON.stringify(tokens, null, 2)
      );

      return tokens;
    } catch (error) {
      console.error('Failed to set access token:', error);
      throw error;
    }
  }

  /**
   * Search for emails with specific test code
   */
  async findEmailByTestCode(testCode: string, maxResults: number = 10): Promise<GmailMessage | null> {
    try {
      const query = `subject:"${testCode}" OR body:"${testCode}"`;

      const response = await this.gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults: maxResults,
      });

      const messages = response.data.messages || [];

      if (messages.length === 0) {
        return null;
      }

      // Get the first message details
      const messageId = messages[0].id;
      const message = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
      });

      return {
        id: message.data.id,
        threadId: message.data.threadId,
        snippet: message.data.snippet,
        internalDate: message.data.internalDate,
        labelIds: message.data.labelIds || [],
      };
    } catch (error) {
      console.error('Failed to find email by test code:', error);
      throw error;
    }
  }

  /**
   * Get folder/category information for an email
   */
  getEmailFolder(message: GmailMessage): string {
    const labelIds = message.labelIds;

    // Gmail label IDs for different folders
    const inboxLabel = 'INBOX';
    const spamLabel = 'SPAM';
    const promotionsLabel = 'CATEGORY_PROMOTIONS';
    const socialLabel = 'CATEGORY_SOCIAL';
    const updatesLabel = 'CATEGORY_UPDATES';

    if (labelIds.includes(spamLabel)) {
      return 'Spam';
    }

    if (labelIds.includes(promotionsLabel)) {
      return 'Promotions';
    }

    if (labelIds.includes(socialLabel)) {
      return 'Social';
    }

    if (labelIds.includes(updatesLabel)) {
      return 'Updates';
    }

    if (labelIds.includes(inboxLabel)) {
      return 'Inbox';
    }

    // Default to Inbox if no specific category found
    return 'Inbox';
  }

  /**
   * Check if the service is authenticated
   */
  isAuthenticated(): boolean {
    return this.oauth2Client && this.oauth2Client.credentials && this.oauth2Client.credentials.access_token;
  }

  /**
   * Get current user's email address
   */
  async getUserEmail(): Promise<string | null> {
    try {
      const profile = await this.gmail.users.getProfile({
        userId: 'me',
      });

      return profile.data.emailAddress;
    } catch (error) {
      console.error('Failed to get user email:', error);
      return null;
    }
  }
}

module.exports = { GmailService };
