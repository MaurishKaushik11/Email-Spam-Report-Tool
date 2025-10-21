'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Mail, Copy, CheckCircle, Clock, AlertCircle } from 'lucide-react';

interface TestInbox {
  provider: string;
  address: string;
  status: string;
}

export default function TestPage() {
  const [testCode, setTestCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isCreated, setIsCreated] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [copiedAddresses, setCopiedAddresses] = useState<string[]>([]);

  const testInboxes: TestInbox[] = [
    { provider: 'Gmail', address: 'test-gmail@inboxreport.dev', status: 'active' },
    { provider: 'Outlook', address: 'test-outlook@inboxreport.dev', status: 'active' },
    { provider: 'Yahoo', address: 'test-yahoo@inboxreport.dev', status: 'active' },
    { provider: 'AOL', address: 'test-aol@inboxreport.dev', status: 'active' },
    { provider: 'ProtonMail', address: 'test-proton@inboxreport.dev', status: 'active' },
  ];

  const generateTestCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleCreateTest = async () => {
    if (!userEmail) return;

    setIsCreating(true);

    try {
      // Try to call the backend API
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/test/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userEmail }),
      });

      const data = await response.json();

      if (data.success) {
        setTestCode(data.testCode);
        setIsCreated(true);
      } else {
        // If backend fails, show demo mode
        console.log('Backend not available, switching to demo mode');
        setTestCode(generateTestCode());
        setIsCreated(true);
      }
    } catch (error) {
      // If fetch fails completely, use demo mode
      console.error('Backend unavailable, using demo mode:', error);
      setTestCode(generateTestCode());
      setIsCreated(true);
    } finally {
      setIsCreating(false);
    }
  };

  const copyToClipboard = async (text: string, provider: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAddresses([...copiedAddresses, provider]);
      setTimeout(() => {
        setCopiedAddresses(copiedAddresses.filter(p => p !== provider));
      }, 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  const copyAllAddresses = async () => {
    const allAddresses = testInboxes.map(inbox => inbox.address).join(', ');
    try {
      await navigator.clipboard.writeText(allAddresses);
      setCopiedAddresses(['all']);
      setTimeout(() => {
        setCopiedAddresses([]);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  if (!isCreated) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Email Deliverability Test</h1>
            <p className="text-gray-600">Start a new test to check where your emails land across different providers</p>
          </div>

          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Test Setup</CardTitle>
              <CardDescription>
                Enter your email address to receive the test results and notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="email">Your Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                />
              </div>

              <Button
                onClick={handleCreateTest}
                disabled={isCreating || !userEmail}
                className="w-full"
                size="lg"
              >
                {isCreating ? 'Creating Test...' : 'Create Test'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Test Created Successfully!</h1>
          <p className="text-gray-600">Your test code is: <span className="font-mono font-bold text-blue-600">{testCode}</span></p>
          <div className="mt-2 inline-flex items-center px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800">
            <AlertCircle className="w-4 h-4 mr-1" />
            Demo Mode - No backend connection
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Instructions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Mail className="h-5 w-5 mr-2" />
                Next Steps
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-sm font-bold text-blue-600 mt-0.5">1</div>
                  <div>
                    <p className="font-medium">Send test email</p>
                    <p className="text-sm text-gray-600">Send an email from your account to all the addresses below</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-sm font-bold text-blue-600 mt-0.5">2</div>
                  <div>
                    <p className="font-medium">Include test code</p>
                    <p className="text-sm text-gray-600">Put <span className="font-mono bg-gray-100 px-1 rounded">{testCode}</span> in the subject or body</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-sm font-bold text-blue-600 mt-0.5">3</div>
                  <div>
                    <p className="font-medium">Wait for results</p>
                    <p className="text-sm text-gray-600">We'll analyze each inbox and send you a report in 2-5 minutes</p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t">
                <p className="text-sm text-gray-600 mb-2">Your results will be sent to:</p>
                <p className="font-medium">{userEmail}</p>
              </div>
            </CardContent>
          </Card>

          {/* Test Inboxes */}
          <Card>
            <CardHeader>
              <CardTitle>Test Email Addresses</CardTitle>
              <CardDescription>
                Send your test email to all these addresses
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 mb-4">
                {testInboxes.map((inbox, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Badge variant="outline">{inbox.provider}</Badge>
                      <span className="font-mono text-sm">{inbox.address}</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(inbox.address, inbox.provider)}
                    >
                      {copiedAddresses.includes(inbox.provider) ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>

              <Button
                onClick={copyAllAddresses}
                className="w-full"
                variant="outline"
              >
                {copiedAddresses.includes('all') ? (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                    Copied All Addresses!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy All Addresses
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Progress indicator */}
        <Card className="mt-8">
          <CardContent className="pt-6">
            <div className="flex items-center justify-center space-x-2 text-gray-600">
              <Clock className="h-5 w-5" />
              <span>We'll start checking inboxes in a few moments. Check your email for the results!</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
