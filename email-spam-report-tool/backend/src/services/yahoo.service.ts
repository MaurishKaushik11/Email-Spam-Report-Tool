const axios = require('axios');
const fs = require('fs').promises;

interface YahooMessage {
  id: string;
  subject: string;
  body: {
    text: string;
  };
  receivedDate: string;
}

interface YahooServiceConfig {
  clientId?: string;
  clientSecret?: string;
  tokenPath?: string;
}

export class YahooService {
  private config: YahooServiceConfig;
  private accessToken: string | null = null;

  constructor(config: YahooServiceConfig = {}) {
    this.config = {
      clientId: config.clientId || process.env.YAHOO_CLIENT_ID,
      clientSecret: config.clientSecret || process.env.YAHOO_CLIENT_SECRET,
      tokenPath: config.tokenPath || './credentials/yahoo-token.json',
      ...config
    };
  }

  /**
   * Get authorization URL for Yahoo API
   */
  getAuthUrl() {
    const scopes = ['mail-r'];
    const params = new URLSearchParams({
      client_id: this.config.clientId!,
      response_type: 'code',
      redirect_uri: process.env.YAHOO_REDIRECT_URI || 'http://localhost:5000/auth/yahoo/callback',
      scope: scopes.join(' '),
      response_mode: 'query',
    });

    return `https://api.login.yahoo.com/oauth2/request_auth?${params}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async setAccessToken(code: string) {
    try {
      const tokenResponse = await axios.post(
        'https://api.login.yahoo.com/oauth2/get_token',
        new URLSearchParams({
          client_id: this.config.clientId!,
          client_secret: this.config.clientSecret!,
          code: code,
          grant_type: 'authorization_code',
          redirect_uri: process.env.YAHOO_REDIRECT_URI || 'http://localhost:5000/auth/yahoo/callback',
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
      console.error('Failed to set Yahoo access token:', error);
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
      console.log('No valid Yahoo token found');
    }
  }

  /**
   * Refresh expired access token
   */
  private async refreshAccessToken(refreshToken: string) {
    try {
      const tokenResponse = await axios.post(
        'https://api.login.yahoo.com/oauth2/get_token',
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
      console.error('Failed to refresh Yahoo token:', error);
      throw error;
    }
  }

  /**
   * Search for emails with specific test code
   */
  async findEmailByTestCode(testCode: string): Promise<YahooMessage | null> {
    if (!this.accessToken) {
      await this.loadToken();
    }

    if (!this.accessToken) {
      throw new Error('Yahoo service not authenticated');
    }

    try {
      // Get user's email address first
      const profileResponse = await axios.get(
        'https://api.login.yahoo.com/openid/v1/userinfo',
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        }
      );

      const userEmail = profileResponse.data.email;

      // Search for emails containing the test code
      const searchResponse = await axios.get(
        `https://mail.yahooapis.com/ws/v3/messages`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
          params: {
            q: `"${testCode}"`,
            count: 10,
          },
        }
      );

      const messages = searchResponse.data.messages || [];

      if (messages.length === 0) {
        return null;
      }

      // Return the first matching message
      return {
        id: messages[0].id,
        subject: messages[0].subject,
        body: messages[0].body,
        receivedDate: messages[0].receivedDate,
      };
    } catch (error) {
      console.error('Failed to find email by test code in Yahoo:', error);
      throw error;
    }
  }

  /**
   * Get folder information for an email
   */
  async getEmailFolder(messageId: string): Promise<string> {
    if (!this.accessToken) {
      await this.loadToken();
    }

    if (!this.accessToken) {
      throw new Error('Yahoo service not authenticated');
    }

    try {
      // Get message details with folder information
      const messageResponse = await axios.get(
        `https://mail.yahooapis.com/ws/v3/messages/${messageId}`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        }
      );

      // Yahoo uses folder IDs, we need to map common ones
      const folderId = messageResponse.data.folderId;

      switch (folderId) {
        case 'Inbox':
        case 'INBOX':
          return 'Inbox';
        case 'Spam':
        case 'Bulk':
          return 'Spam';
        default:
          return 'Inbox'; // Default assumption
      }
    } catch (error) {
      console.error('Failed to get email folder in Yahoo:', error);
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

module.exports = { YahooService };
