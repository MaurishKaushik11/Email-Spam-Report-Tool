const ImapClient = require('imap-simple');
const fs = require('fs').promises;

interface ProtonMessage {
  id: string;
  subject: string;
  body: string;
  date: Date;
  uid: number;
}

interface ProtonServiceConfig {
  email?: string;
  password?: string;
  imapHost?: string;
  imapPort?: number;
}

export class ProtonService {
  private config: ProtonServiceConfig;
  private connection: any = null;

  constructor(config: ProtonServiceConfig = {}) {
    this.config = {
      email: config.email || process.env.PROTON_EMAIL,
      password: config.password || process.env.PROTON_PASSWORD,
      imapHost: config.imapHost || '127.0.0.1', // ProtonMail IMAP via proxy
      imapPort: config.imapPort || 1143,
      ...config
    };
  }

  /**
   * Connect to ProtonMail IMAP
   */
  private async connect(): Promise<void> {
    if (this.connection) {
      return; // Already connected
    }

    try {
      this.connection = await ImapClient.connect({
        imap: {
          user: this.config.email!,
          password: this.config.password!,
          host: this.config.imapHost!,
          port: this.config.imapPort!,
          tls: true,
          tlsOptions: {
            rejectUnauthorized: false
          }
        }
      });

      // Wait for the connection to be ready
      await new Promise((resolve, reject) => {
        this.connection.imap.once('ready', resolve);
        this.connection.imap.once('error', reject);
      });

      console.log('Connected to ProtonMail IMAP');
    } catch (error) {
      console.error('Failed to connect to ProtonMail IMAP:', error);
      throw error;
    }
  }

  /**
   * Disconnect from IMAP
   */
  private async disconnect(): Promise<void> {
    if (this.connection) {
      this.connection.end();
      this.connection = null;
    }
  }

  /**
   * Search for emails with specific test code
   */
  async findEmailByTestCode(testCode: string): Promise<ProtonMessage | null> {
    try {
      await this.connect();

      // Open INBOX
      await this.connection.openBox('INBOX');

      // Search for emails containing the test code in subject or body
      const searchCriteria = [
        ['OR',
          ['SUBJECT', testCode],
          ['BODY', testCode]
        ]
      ];

      const results = await this.connection.search(searchCriteria, {
        bodies: ['HEADER', 'TEXT'],
        struct: true
      });

      if (results.length === 0) {
        await this.disconnect();
        return null;
      }

      // Get the first message
      const messages = await this.connection.getMessages(results.slice(0, 1), {
        bodies: ['HEADER', 'TEXT'],
        struct: true
      });

      if (messages.length === 0) {
        await this.disconnect();
        return null;
      }

      const message = messages[0];
      const header = message.parts.find((part: any) => part.which === 'HEADER');
      const text = message.parts.find((part: any) => part.which === 'TEXT');

      const protonMessage: ProtonMessage = {
        id: message.attributes.uid.toString(),
        subject: header.body.subject?.[0] || 'No Subject',
        body: text?.body || '',
        date: new Date(message.attributes.date),
        uid: message.attributes.uid
      };

      await this.disconnect();
      return protonMessage;

    } catch (error) {
      console.error('Failed to find email by test code in ProtonMail:', error);
      await this.disconnect();
      throw error;
    }
  }

  /**
   * Get folder information for an email
   * ProtonMail uses IMAP folders
   */
  async getEmailFolder(messageId: string): Promise<string> {
    try {
      await this.connect();

      // Open INBOX (default)
      await this.connection.openBox('INBOX');

      // Get message attributes to check flags
      const messages = await this.connection.getMessages([parseInt(messageId)], {
        bodies: ['HEADER'],
        struct: true
      });

      if (messages.length === 0) {
        await this.disconnect();
        return 'Unknown';
      }

      // ProtonMail doesn't have traditional spam/promotions folders like Gmail
      // We'll check if it's in INBOX (which is the main folder)
      await this.disconnect();
      return 'Inbox';

    } catch (error) {
      console.error('Failed to get email folder in ProtonMail:', error);
      await this.disconnect();
      return 'Unknown';
    }
  }

  /**
   * Search all folders for the email
   */
  async searchAllFolders(testCode: string): Promise<{ folder: string; message: ProtonMessage } | null> {
    const folders = ['INBOX', 'Spam', 'Archive', 'Sent', 'Drafts', 'Trash'];

    for (const folder of folders) {
      try {
        await this.connect();
        await this.connection.openBox(folder);

        const searchCriteria = [
          ['OR',
            ['SUBJECT', testCode],
            ['BODY', testCode]
          ]
        ];

        const results = await this.connection.search(searchCriteria);

        if (results.length > 0) {
          const messages = await this.connection.getMessages(results.slice(0, 1), {
            bodies: ['HEADER', 'TEXT'],
            struct: true
          });

          if (messages.length > 0) {
            const message = messages[0];
            const header = message.parts.find((part: any) => part.which === 'HEADER');
            const text = message.parts.find((part: any) => part.which === 'TEXT');

            const protonMessage: ProtonMessage = {
              id: message.attributes.uid.toString(),
              subject: header.body.subject?.[0] || 'No Subject',
              body: text?.body || '',
              date: new Date(message.attributes.date),
              uid: message.attributes.uid
            };

            await this.disconnect();
            return { folder, message: protonMessage };
          }
        }

        await this.disconnect();
      } catch (error) {
        console.error(`Error searching folder ${folder}:`, error);
        await this.disconnect();
      }
    }

    return null;
  }

  /**
   * Check if the service is configured
   */
  isConfigured(): boolean {
    return !!(this.config.email && this.config.password);
  }
}