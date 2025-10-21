const axios = require('axios');
const fs = require('fs').promises;

interface OutlookMessage {
  id: string;
  subject: string;
  body: {
    content: string;
  };
  receivedDateTime: string;
  isRead: boolean;
}

interface OutlookServiceConfig {
  clientId?: string;
  clientSecret?: string;
  tenantId?: string;
  tokenPath?: string;
}

export class OutlookService {
  private config: OutlookServiceConfig;
  private accessToken: string | null = null;

  constructor(config: OutlookServiceConfig = {}) {
    this.config = {
      clientId: config.clientId || process.env.OUTLOOK_CLIENT_ID,
      clientSecret: config.clientSecret || process.env.OUTLOOK_CLIENT_SECRET,
      tenantId: config.tenantId || process.env.OUTLOOK_TENANT_ID,
      tokenPath: config.tokenPath || './credentials/outlook-token.json',
      ...config
    };
  }

  /**
   * Get authorization URL for Outlook API
   */
  getAuthUrl() {
    const scopes = ['https://graph.microsoft.com/Mail.ReadWrite'];
    const params = new URLSearchParams({
      client_id: this.config.clientId!,
      response_type: 'code',
      redirect_uri: process.env.OUTLOOK_REDIRECT_URI || 'http://localhost:5000/auth/outlook/callback',
      scope: scopes.join(' '),
      response_mode: 'query',
    });

    return `https://login.microsoftonline.com/${this.config.tenantId}/oauth2/v2.0/authorize?${params}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async setAccessToken(code: string) {
    try {
      const tokenResponse = await axios.post(
        `https://login.microsoftonline.com/${this.config.tenantId}/oauth2/v2.0/token`,
        new URLSearchParams({
          client_id: this.config.clientId!,
          client_secret: this.config.clientSecret!,
          code: code,
          grant_type: 'authorization_code',
          redirect_uri: process.env.OUTLOOK_REDIRECT_URI || 'http://localhost:5000/auth/outlook/callback',
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      this.accessToken = tokenResponse.data.access_token;

      // Save token for future use
      await fs.mkdir('./credentials', { recursive: true });
      await fs.writeFile(
        this.config.tokenPath!,
        JSON.stringify({
          access_token: this.accessToken,
          refresh_token: tokenResponse.data.refresh_token,
          expires_at: Date.now() + (tokenResponse.data.expires_in * 1000),
        }, null, 2)
      );

      return tokenResponse.data;
    } catch (error) {
      console.error('Failed to set Outlook access token:', error);
      throw error;
    }
  }

  /**
   * Load saved token from file
   */
  async loadToken() {
    try {
      const tokenData = JSON.parse(
        await fs.readFile(this.config.tokenPath!, 'utf8')
      );

      // Check if token is still valid
      if (tokenData.expires_at > Date.now()) {
        this.accessToken = tokenData.access_token;
      } else {
        // Token expired, try to refresh
        await this.refreshAccessToken(tokenData.refresh_token);
      }
    } catch (error) {
      console.log('No valid Outlook token found');
    }
  }

  /**
   * Refresh expired access token
   */
  private async refreshAccessToken(refreshToken: string) {
    try {
      const tokenResponse = await axios.post(
        `https://login.microsoftonline.com/${this.config.tenantId}/oauth2/v2.0/token`,
        new URLSearchParams({
          client_id: this.config.clientId!,
          client_secret: this.config.clientSecret!,
          refresh_token: refreshToken,
          grant_type: 'refresh_token',
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      this.accessToken = tokenResponse.data.access_token;

      // Update saved token
      const tokenData = JSON.parse(
        await fs.readFile(this.config.tokenPath!, 'utf8')
      );
      tokenData.access_token = this.accessToken;
      tokenData.expires_at = Date.now() + (tokenResponse.data.expires_in * 1000);

      await fs.writeFile(
        this.config.tokenPath!,
        JSON.stringify(tokenData, null, 2)
      );
    } catch (error) {
      console.error('Failed to refresh Outlook token:', error);
      throw error;
    }
  }

  /**
   * Search for emails with specific test code
   */
  async findEmailByTestCode(testCode: string): Promise<OutlookMessage | null> {
    if (!this.accessToken) {
      await this.loadToken();
    }

    if (!this.accessToken) {
      throw new Error('Outlook service not authenticated');
    }

    try {
      // Search for emails containing the test code
      const searchResponse = await axios.get(
        'https://graph.microsoft.com/v1.0/me/messages',
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
          params: {
            $search: `"${testCode}"`,
            $top: 10,
            $select: 'id,subject,body,receivedDateTime,isRead',
          },
        }
      );

      const messages = searchResponse.data.value || [];

      if (messages.length === 0) {
        return null;
      }

      // Return the first matching message
      return {
        id: messages[0].id,
        subject: messages[0].subject,
        body: messages[0].body,
        receivedDateTime: messages[0].receivedDateTime,
        isRead: messages[0].isRead,
      };
    } catch (error) {
      console.error('Failed to find email by test code in Outlook:', error);
      throw error;
    }
  }

  /**
   * Get folder information for an email
   * Note: Outlook uses a different approach - we need to check the parent folder
   */
  async getEmailFolder(messageId: string): Promise<string> {
    if (!this.accessToken) {
      await this.loadToken();
    }

    if (!this.accessToken) {
      throw new Error('Outlook service not authenticated');
    }

    try {
      // Get message with folder information
      const messageResponse = await axios.get(
        `https://graph.microsoft.com/v1.0/me/messages/${messageId}?$expand=parentFolder`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        }
      );

      const parentFolder = messageResponse.data.parentFolder;

      if (parentFolder && parentFolder.displayName) {
        const folderName = parentFolder.displayName.toLowerCase();

        if (folderName.includes('junk') || folderName.includes('spam')) {
          return 'Spam';
        }

        if (folderName.includes('inbox')) {
          return 'Inbox';
        }

        // Check for other common folder names
        return parentFolder.displayName;
      }

      return 'Inbox'; // Default
    } catch (error) {
      console.error('Failed to get email folder in Outlook:', error);
      return 'Unknown';
    }
  }

  /**
   * Check if the service is authenticated
   */
  isAuthenticated(): boolean {
    return this.accessToken !== null;
  }
}

module.exports = { OutlookService };
