'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Mail, CheckCircle, AlertCircle, Clock, TrendingUp } from 'lucide-react';

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);

  const testInboxes = [
    { provider: 'Gmail', address: 'test-gmail@inboxreport.dev', status: 'active' },
    { provider: 'Outlook', address: 'test-outlook@inboxreport.dev', status: 'active' },
    { provider: 'Yahoo', address: 'test-yahoo@inboxreport.dev', status: 'active' },
    { provider: 'AOL', address: 'test-aol@inboxreport.dev', status: 'active' },
    { provider: 'ProtonMail', address: 'test-proton@inboxreport.dev', status: 'active' },
  ];

  const features = [
    'Test across 5 major email providers',
    'Real-time inbox detection',
    'Detailed deliverability reports',
    'Shareable report links',
    'Email notifications',
    'Historical test tracking'
  ];

  const handleStartTest = () => {
    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      window.location.href = '/test';
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-2">
              <Mail className="h-8 w-8 text-blue-600" />
              <span className="text-2xl font-bold text-gray-900">Email Spam Report Tool</span>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="#features" className="text-gray-600 hover:text-gray-900">Features</a>
              <a href="#how-it-works" className="text-gray-600 hover:text-gray-900">How It Works</a>
              <a href="#pricing" className="text-gray-600 hover:text-gray-900">Pricing</a>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h1 className="text-4xl sm:text-6xl font-bold text-gray-900 mb-6">
              Test Your Email
              <span className="text-blue-600 block">Deliverability</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Discover where your emails land across major email providers. Get detailed reports
              on inbox placement, spam detection, and deliverability scores.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                onClick={handleStartTest}
                disabled={isLoading}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3"
              >
                {isLoading ? 'Creating Test...' : 'Start Free Test'}
              </Button>
              <Button variant="outline" size="lg">
                View Demo Report
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Test Inboxes Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Test Across Major Providers</h2>
            <p className="text-gray-600">Your emails will be tested across these popular email services</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {testInboxes.map((inbox, index) => (
              <Card key={index} className="text-center hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-center mb-2">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <Mail className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                  <CardTitle className="text-lg">{inbox.provider}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-3">{inbox.address}</p>
                  <Badge variant="outline" className="text-green-600 border-green-600">
                    {inbox.status}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Everything You Need</h2>
            <p className="text-gray-600">Professional email deliverability testing made simple</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="flex items-start space-x-3">
                <CheckCircle className="h-6 w-6 text-green-600 mt-1 flex-shrink-0" />
                <p className="text-gray-700">{feature}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">How It Works</h2>
            <p className="text-gray-600">Get your deliverability report in three simple steps</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-blue-600">1</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Send Test Email</h3>
              <p className="text-gray-600">Send an email to our test inboxes with your unique test code</p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-blue-600">2</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">We Analyze</h3>
              <p className="text-gray-600">Our system checks each inbox and detects where your email landed</p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-blue-600">3</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Get Report</h3>
              <p className="text-gray-600">Receive a detailed report with scores and recommendations</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to Improve Your Email Deliverability?</h2>
          <p className="text-blue-100 mb-8">Start your free test today and get actionable insights</p>
          <Button
            size="lg"
            onClick={handleStartTest}
            disabled={isLoading}
            className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-3"
          >
            {isLoading ? 'Creating Test...' : 'Start Free Test'}
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Mail className="h-6 w-6" />
            <span className="text-xl font-bold">Email Spam Report Tool</span>
          </div>
          <p className="text-gray-400 text-center">Professional email deliverability testing for modern businesses</p>
        </div>
      </footer>
    </div>
  );
}
