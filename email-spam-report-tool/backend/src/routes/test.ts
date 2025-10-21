const express = require('express');
const router = express.Router();
const { mongoose } = require('../models/Test');

// Check if MongoDB is connected
const isDatabaseConnected = () => {
  return mongoose && mongoose.connection.readyState === 1;
};

// Demo data for when database is not available
const DEMO_RESULTS = [
  {
    provider: 'Gmail',
    emailAddress: 'test-gmail@inboxreport.dev',
    status: 'found',
    folder: 'Inbox',
    messageId: 'demo-001',
    checkedAt: new Date()
  },
  {
    provider: 'Outlook',
    emailAddress: 'test-outlook@inboxreport.dev',
    status: 'found',
    folder: 'Inbox',
    messageId: 'demo-002',
    checkedAt: new Date()
  },
  {
    provider: 'Yahoo',
    emailAddress: 'test-yahoo@inboxreport.dev',
    status: 'found',
    folder: 'Spam',
    messageId: 'demo-003',
    checkedAt: new Date()
  },
  {
    provider: 'AOL',
    emailAddress: 'test-aol@inboxreport.dev',
    status: 'not_found',
    error: 'Email not found in AOL',
    checkedAt: new Date()
  },
  {
    provider: 'ProtonMail',
    emailAddress: 'test-proton@inboxreport.dev',
    status: 'error',
    error: 'Service not configured',
    checkedAt: new Date()
  }
];

// Test inbox providers configuration
const TEST_INBOXES = [
  { provider: 'Gmail', address: 'test-gmail@inboxreport.dev' },
  { provider: 'Outlook', address: 'test-outlook@inboxreport.dev' },
  { provider: 'Yahoo', address: 'test-yahoo@inboxreport.dev' },
  { provider: 'AOL', address: 'test-aol@inboxreport.dev' },
  { provider: 'ProtonMail', address: 'test-proton@inboxreport.dev' },
];

/**
 * POST /api/test/create
 * Create a new email deliverability test
 */
router.post('/create', async (req, res) => {
  try {
    const { userEmail } = req.body;

    if (!userEmail) {
      return res.status(400).json({
        success: false,
        error: 'User email is required'
      });
    }

    // Generate unique test code
    const testCode = Math.random().toString(36).substring(2, 10).toUpperCase();

    if (isDatabaseConnected()) {
      const Test = require('../models/Test');
      const test = new Test({
        testCode,
        userEmail,
        status: 'pending',
        results: TEST_INBOXES.map(inbox => ({
          provider: inbox.provider,
          emailAddress: inbox.address,
          status: 'pending'
        }))
      });

      await test.save();
    }

    res.json({
      success: true,
      testId: `demo-${Date.now()}`,
      testCode,
      testInboxes: TEST_INBOXES,
      demoMode: !isDatabaseConnected()
    });

  } catch (error: any) {
    console.error('Error creating test:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create test',
      demoMode: !isDatabaseConnected()
    });
  }
});

/**
 * POST /api/test/:id/process
 * Process a test (scan for emails)
 */
router.post('/:id/process', async (req, res) => {
  try {
    // In demo mode, return mock results
    if (!isDatabaseConnected()) {
      return res.json({
        success: true,
        test: {
          id: req.params.id,
          testCode: 'DEMO123',
          status: 'completed',
          completedAt: new Date(),
          results: DEMO_RESULTS,
          reportUrl: `http://localhost:5000/api/test/${req.params.id}/report`,
          deliverabilityScore: 75,
          recommendations: [
            {
              type: 'warning',
              message: '1 email(s) landed in spam. Consider improving your sender reputation and email content.'
            },
            {
              type: 'info',
              message: 'Your email deliverability looks good. Keep monitoring for any changes.'
            }
          ],
          demoMode: true
        }
      });
    }

    const Test = require('../models/Test');
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({
        success: false,
        error: 'Test not found'
      });
    }

    if (test.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: 'Test already processed'
      });
    }

    // Update status to processing
    test.status = 'processing';
    await test.save();

    // Scan for emails (mock for demo)
    const scanResults = DEMO_RESULTS;

    // Update test results
    test.results = scanResults.map(result => ({
      provider: result.provider,
      emailAddress: result.emailAddress,
      status: result.status,
      folder: result.folder,
      messageId: result.messageId,
      error: result.error,
      checkedAt: result.checkedAt
    }));

    // Calculate deliverability score
    const successfulTests = scanResults.filter(r => r.status === 'found').length;
    const inboxDeliveries = scanResults.filter(r => r.folder === 'Inbox').length;
    test.deliverabilityScore = Math.round((successfulTests / scanResults.length) * 100);

    // Generate recommendations
    const recommendations = [];
    const spamResults = scanResults.filter(r => r.folder === 'Spam');
    if (spamResults.length > 0) {
      recommendations.push({
        type: 'warning',
        message: `${spamResults.length} email(s) landed in spam. Consider improving your sender reputation and email content.`
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        type: 'info',
        message: 'Your email deliverability looks good. Keep monitoring for any changes.'
      });
    }

    test.recommendations = recommendations;

    // Mark as completed
    test.status = 'completed';
    test.completedAt = new Date();

    await test.save();

    res.json({
      success: true,
      test: {
        id: test._id,
        testCode: test.testCode,
        status: test.status,
        completedAt: test.completedAt,
        results: test.results,
        reportUrl: `http://localhost:5000/api/test/${test._id}/report`,
        deliverabilityScore: test.deliverabilityScore,
        recommendations: test.recommendations
      }
    });

  } catch (error: any) {
    console.error('Error processing test:', error);

    // Update test status to failed if database is connected
    if (isDatabaseConnected() && req.params.id) {
      try {
        const Test = require('../models/Test');
        const test = await Test.findById(req.params.id);
        if (test) {
          test.status = 'failed';
          await test.save();
        }
      } catch (updateError: any) {
        console.error('Failed to update test status:', updateError);
      }
    }

    res.status(500).json({
      success: false,
      error: 'Failed to process test'
    });
  }
});

/**
 * GET /api/test/:id
 * Get test results
 */
router.get('/:id', async (req, res) => {
  try {
    // In demo mode, return mock data
    if (!isDatabaseConnected()) {
      return res.json({
        success: true,
        test: {
          id: req.params.id,
          testCode: 'DEMO123',
          status: 'completed',
          createdAt: new Date(),
          completedAt: new Date(),
          results: DEMO_RESULTS,
          reportUrl: `http://localhost:5000/api/test/${req.params.id}/report`,
          deliverabilityScore: 75,
          recommendations: [
            {
              type: 'warning',
              message: '1 email(s) landed in spam.'
            }
          ],
          userEmail: 'demo@example.com',
          demoMode: true
        }
      });
    }

    const Test = require('../models/Test');
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({
        success: false,
        error: 'Test not found'
      });
    }

    res.json({
      success: true,
      test: {
        id: test._id,
        testCode: test.testCode,
        status: test.status,
        createdAt: test.createdAt,
        completedAt: test.completedAt,
        results: test.results,
        reportUrl: test.reportUrl,
        deliverabilityScore: test.deliverabilityScore,
        recommendations: test.recommendations,
        userEmail: test.userEmail
      }
    });

  } catch (error: any) {
    console.error('Error fetching test:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch test results'
    });
  }
});

/**
 * GET /api/test/:id/report
 * Get shareable report
 */
router.get('/:id/report', async (req, res) => {
  try {
    // In demo mode, return mock report
    if (!isDatabaseConnected()) {
      return res.json({
        success: true,
        report: {
          testId: req.params.id,
          testCode: 'DEMO123',
          completedAt: new Date(),
          userEmail: 'demo@example.com',
          results: DEMO_RESULTS,
          deliverabilityScore: 75,
          recommendations: [
            {
              type: 'warning',
              message: '1 email(s) landed in spam. Consider improving your sender reputation and email content.'
            },
            {
              type: 'info',
              message: 'Your email deliverability looks good. Keep monitoring for any changes.'
            }
          ],
          summary: {
            totalTests: 5,
            successfulTests: 3,
            inboxDeliveries: 2,
            spamDeliveries: 1,
            successRate: 60,
            inboxRate: 67
          },
          reportUrl: `http://localhost:5000/api/test/${req.params.id}/report`,
          demoMode: true
        }
      });
    }

    const Test = require('../models/Test');
    const test = await Test.findById(req.params.id);

    if (!test) {
      return res.status(404).json({
        success: false,
        error: 'Test not found'
      });
    }

    if (test.status !== 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Test not completed yet'
      });
    }

    // Generate report data
    const reportData = {
      testId: test._id,
      testCode: test.testCode,
      completedAt: test.completedAt,
      userEmail: test.userEmail,
      results: test.results,
      deliverabilityScore: test.deliverabilityScore,
      recommendations: test.recommendations,
      summary: generateReportSummary(test.results),
      reportUrl: test.reportUrl
    };

    res.json({
      success: true,
      report: reportData
    });

  } catch (error: any) {
    console.error('Error generating report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate report'
    });
  }
});

/**
 * GET /api/providers
 * Get available email providers and their status
 */
router.get('/providers/status', async (req, res) => {
  try {
    const providers = [
      { name: 'Gmail', email: 'test-gmail@inboxreport.dev', type: 'oauth', configured: false },
      { name: 'Outlook', email: 'test-outlook@inboxreport.dev', type: 'oauth', configured: false },
      { name: 'Yahoo', email: 'test-yahoo@inboxreport.dev', type: 'oauth', configured: false },
      { name: 'AOL', email: 'test-aol@inboxreport.dev', type: 'oauth', configured: false },
      { name: 'ProtonMail', email: 'test-proton@inboxreport.dev', type: 'imap', configured: false }
    ];

    res.json({
      success: true,
      providers,
      demoMode: !isDatabaseConnected()
    });

  } catch (error: any) {
    console.error('Error getting providers status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get providers status'
    });
  }
});

/**
 * Helper function to generate report summary
 */
function generateReportSummary(results: any[]) {
  const totalTests = results.length;
  const successfulTests = results.filter((r: any) => r.status === 'found').length;
  const inboxDeliveries = results.filter((r: any) => r.folder === 'Inbox').length;
  const spamDeliveries = results.filter((r: any) => r.folder === 'Spam').length;

  return {
    totalTests,
    successfulTests,
    inboxDeliveries,
    spamDeliveries,
    successRate: Math.round((successfulTests / totalTests) * 100),
    inboxRate: Math.round((inboxDeliveries / successfulTests) * 100) || 0
  };
};

module.exports = router;
