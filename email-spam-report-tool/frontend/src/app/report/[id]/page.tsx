'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Mail, CheckCircle, XCircle, AlertTriangle, Info, Download, Share2, RefreshCw } from 'lucide-react';

interface TestResult {
  provider: string;
  emailAddress: string;
  status: 'found' | 'not_found' | 'error';
  folder?: string;
  error?: string;
}

interface ReportData {
  testId: string;
  testCode: string;
  completedAt: string;
  userEmail: string;
  results: TestResult[];
  deliverabilityScore: number;
  summary: {
    totalTests: number;
    successfulTests: number;
    inboxDeliveries: number;
    spamDeliveries: number;
    successRate: number;
    inboxRate: number;
  };
  recommendations: Array<{
    type: 'warning' | 'success' | 'info';
    message: string;
  }>;
}

export default function ReportPage() {
  const params = useParams();
  const reportId = params.id as string;
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (reportId) {
      fetchReport();
    }
  }, [reportId]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/test/${reportId}/report`);

      if (!response.ok) {
        throw new Error('Failed to fetch report');
      }

      const data = await response.json();

      if (data.success) {
        setReportData(data.report);
      } else {
        setError(data.error || 'Failed to load report');
      }
    } catch (err) {
      setError('Failed to load report');
      console.error('Error fetching report:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'found':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'not_found':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'error':
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      default:
        return <Mail className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'found':
        return <Badge className="bg-green-100 text-green-800">Found</Badge>;
      case 'not_found':
        return <Badge className="bg-red-100 text-red-800">Not Found</Badge>;
      case 'error':
        return <Badge className="bg-yellow-100 text-yellow-800">Error</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'info':
        return <Info className="h-5 w-5 text-blue-600" />;
      default:
        return <Info className="h-5 w-5 text-gray-600" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading report...</p>
        </div>
      </div>
    );
  }

  if (error || !reportData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardContent className="pt-6 text-center">
            <XCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Report Not Found</h2>
            <p className="text-gray-600 mb-4">{error || 'The requested report could not be found.'}</p>
            <Button onClick={() => window.location.href = '/'}>
              Go Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Mail className="h-8 w-8 text-blue-600" />
              <span className="text-2xl font-bold text-gray-900">Email Deliverability Report</span>
            </div>
            <div className="flex space-x-3">
              <Button variant="outline" size="sm">
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                PDF
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Score Overview */}
        <Card className="mb-8">
          <CardHeader className="text-center">
            <div className={`text-6xl font-bold ${getScoreColor(reportData.deliverabilityScore)}`}>
              {reportData.deliverabilityScore}%
            </div>
            <CardTitle className="text-2xl">Deliverability Score</CardTitle>
            <CardDescription>
              Test completed on {new Date(reportData.completedAt).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">{reportData.summary.totalTests}</div>
                <div className="text-sm text-gray-600">Total Tests</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{reportData.summary.successfulTests}</div>
                <div className="text-sm text-gray-600">Successful</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{reportData.summary.inboxDeliveries}</div>
                <div className="text-sm text-gray-600">Inbox</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{reportData.summary.spamDeliveries}</div>
                <div className="text-sm text-gray-600">Spam</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Test Results */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Test Results</CardTitle>
                <CardDescription>
                  Detailed results for each email provider tested
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {reportData.results.map((result, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(result.status)}
                        <div>
                          <div className="font-medium">{result.provider}</div>
                          <div className="text-sm text-gray-600">{result.emailAddress}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        {getStatusBadge(result.status)}
                        {result.folder && (
                          <div className="text-sm text-gray-600 mt-1">
                            {result.folder}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recommendations */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Recommendations</CardTitle>
                <CardDescription>
                  Actionable insights based on your results
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {reportData.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50">
                      {getRecommendationIcon(rec.type)}
                      <div className="text-sm">
                        {rec.message}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Test Info */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Test Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Test Code:</span>
                  <span className="font-mono text-sm">{reportData.testCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Completed:</span>
                  <span className="text-sm">{new Date(reportData.completedAt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Success Rate:</span>
                  <span className="text-sm">{reportData.summary.successRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Inbox Rate:</span>
                  <span className="text-sm">{reportData.summary.inboxRate}%</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-600">
          <p>Report generated by Email Spam Report Tool</p>
          <p className="text-sm mt-1">
            For questions or support, please contact our team
          </p>
        </footer>
      </div>
    </div>
  );
}
