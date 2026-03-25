import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import HumanBody from "@/components/ui/human-body";
import {
  Heart, Activity, TrendingUp, Calendar, User, Scale,
  ArrowLeft, Droplets, Brain, Gauge, Clock, Target,
  AlertTriangle, CheckCircle, Zap, BarChart3, MapPin,
  Stethoscope, Bell, Settings, Download, Share2, Plus,
  Award, Flame, Moon, Apple, Dumbbell, Eye, RefreshCw,
  Calculator, FileText, Trash2
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { userDataService, type UserProfile } from "@/lib/userDataService";
import { generateDashboardReport, generateHealthReport, type DashboardData as PDFDashboardData } from "@/utils/pdf";

interface DashboardData {
  predictionResult?: any;
  assessmentData?: any;
  lastAssessment?: string;
  riskTrend?: "improving" | "stable" | "concerning";
}

interface HealthGoal {
  id: string;
  title: string;
  target: string;
  current: string;
  progress: number;
  category: "fitness" | "nutrition" | "sleep" | "mental";
  dueDate: string;
}

interface SavedReport {
  id: number;
  type: string;
  risk_percentage: number;
  risk_category: string;
  timestamp: string;
  assessmentData: any;
  predictionResult: any;
}

export default function Dashboard() {
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("72");
  const [bmiResult, setBmiResult] = useState<number | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData>({});
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<"overview" | "body" | "goals" | "trends">("overview");
  const [refreshing, setRefreshing] = useState(false);
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string>("");

  useEffect(() => {
    loadDashboardData();
    loadSavedReports();
  }, []);

  const loadSavedReports = () => {
    const reports = JSON.parse(localStorage.getItem("savedReports") || "[]");
    setSavedReports(reports);
  };

  const exportSelectedReport = () => {
    if (!selectedReportId) {
      toast({ title: "No Report Selected", description: "Please select a report from the dropdown to export." });
      return;
    }

    const report = savedReports.find(r => r.id.toString() === selectedReportId);
    if (report) {
      try {
        const filename = generateHealthReport(
          report.predictionResult,
          report.assessmentData,
          healthMetrics,
          { predictionResult: report.predictionResult, assessmentData: report.assessmentData }
        );
        toast({ title: "PDF Exported Successfully", description: `Saved as ${filename}` });
      } catch (e) {
        console.error(e);
        toast({ title: "Export failed", description: "Please try again." });
      }
    }
  };

  const deleteReport = (reportId: number) => {
    const updatedReports = savedReports.filter(r => r.id !== reportId);
    localStorage.setItem("savedReports", JSON.stringify(updatedReports));
    setSavedReports(updatedReports);
    if (selectedReportId === reportId.toString()) {
      setSelectedReportId("");
    }
    toast({ title: "Report Deleted", description: "The report has been removed from your history." });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getReportTypeLabel = (type: string) => {
    switch (type) {
      case 'diabetes': return 'Diabetes';
      case 'hypertension': return 'Hypertension';
      case 'stroke': return 'Heart Disease';
      default: return type;
    }
  };

  const loadDashboardData = async () => {
    setRefreshing(true);

    // Load user profile from service
    const profile = userDataService.getUserProfile();
    setUserProfile(profile);

    // Get latest assessment
    const latestAssessment = userDataService.getLatestAssessment();

    // Load stored assessment data (fallback)
    const storedResult = localStorage.getItem("predictionResult");
    const storedAssessment = localStorage.getItem("assessmentData");

    if (latestAssessment || (storedResult && storedAssessment)) {
      setDashboardData({
        predictionResult: latestAssessment ? {
          risk_percentage: latestAssessment.riskScore,
          risk_category: latestAssessment.riskCategory,
          assessmentType: latestAssessment.type,
          timestamp: latestAssessment.timestamp,
          confidence_score: 0.95
        } : JSON.parse(storedResult),
        assessmentData: profile?.healthData || (storedAssessment ? JSON.parse(storedAssessment) : null),
        lastAssessment: latestAssessment?.timestamp || (storedResult ? JSON.parse(storedResult).timestamp : undefined),
        riskTrend: "stable"
      });
    }

    // Pre-fill BMI calculator if user data exists
    if (profile?.healthData) {
      if (profile.healthData.height) setHeight(profile.healthData.height);
      if (profile.healthData.weight) setWeight(profile.healthData.weight);
      if (profile.healthData.bmi) setBmiResult(profile.healthData.bmi);
    }

    setTimeout(() => setRefreshing(false), 1000);
  };

  const calculateBMI = () => {
    const h = parseFloat(height) / 100;
    const w = parseFloat(weight);
    if (h && w) {
      const bmi = w / (h * h);
      setBmiResult(parseFloat(bmi.toFixed(1)));

      // Update user profile
      userDataService.saveUserProfile({
        healthData: {
          ...userProfile?.healthData,
          height,
          weight,
          bmi: parseFloat(bmi.toFixed(1))
        }
      });
    }
  };

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { category: "Underweight", color: "text-blue-600", bgColor: "bg-blue-100" };
    if (bmi < 25) return { category: "Normal", color: "text-green-600", bgColor: "bg-green-100" };
    if (bmi < 30) return { category: "Overweight", color: "text-orange-600", bgColor: "bg-orange-100" };
    return { category: "Obese", color: "text-red-600", bgColor: "bg-red-100" };
  };

  const getRiskColor = (percentage: number) => {
    if (percentage < 20) return "text-green-600";
    if (percentage < 50) return "text-yellow-600";
    if (percentage < 75) return "text-orange-600";
    return "text-red-600";
  };

  const getHealthMetrics = () => {
    const vitals = userProfile?.vitals || dashboardData.assessmentData;

    if (vitals) {
      return {
        bloodSugar: {
          value: vitals.fastingGlucose || 85,
          unit: "mg/dL",
          status: (parseInt(vitals.fastingGlucose) || 85) < 100 ? "Normal" : "Elevated",
          trend: "+2%",
          icon: Droplets,
          color: "red"
        },
        heartRate: {
          value: vitals.heartRate || 68,
          unit: "bpm",
          status: "Normal",
          trend: "-1%",
          icon: Heart,
          color: "pink"
        },
        bloodPressure: {
          value: `${vitals.systolicBP || 120}/${vitals.diastolicBP || 80}`,
          unit: "mmHg",
          status: (parseInt(vitals.systolicBP) || 120) < 120 && (parseInt(vitals.diastolicBP) || 80) < 80 ? "Normal" : "Elevated",
          trend: "stable",
          icon: Gauge,
          color: "blue"
        }
      };
    }

    return {
      bloodSugar: { value: 85, unit: "mg/dL", status: "Normal", trend: "+2%", icon: Droplets, color: "red" },
      heartRate: { value: 68, unit: "bpm", status: "Normal", trend: "-1%", icon: Heart, color: "pink" },
      bloodPressure: { value: "120/80", unit: "mmHg", status: "Normal", trend: "stable", icon: Gauge, color: "blue" }
    };
  };

  const healthMetrics = getHealthMetrics();

  // Mock health goals
  const healthGoals: HealthGoal[] = [
    {
      id: "1",
      title: "Weekly Exercise Goal",
      target: "150 minutes",
      current: "120 minutes",
      progress: 80,
      category: "fitness",
      dueDate: "2024-03-15"
    },
    {
      id: "2",
      title: "Daily Water Intake",
      target: "8 glasses",
      current: "6 glasses",
      progress: 75,
      category: "nutrition",
      dueDate: "2024-03-08"
    },
    {
      id: "3",
      title: "Sleep Quality",
      target: "8 hours",
      current: "7.5 hours",
      progress: 94,
      category: "sleep",
      dueDate: "2024-03-08"
    }
  ];

  const getGoalIcon = (category: string) => {
    switch (category) {
      case "fitness": return Dumbbell;
      case "nutrition": return Apple;
      case "sleep": return Moon;
      case "mental": return Brain;
      default: return Target;
    }
  };

  const getWelcomeMessage = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      {/* Enhanced Navigation */}
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Heart className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">TrackZEN</span>
          </div>
          <div className="hidden md:flex space-x-6">
            <Link to="/" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">Home</Link>
            <Link to="/assessment" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">Assessment</Link>
            <Link to="/results" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">Results</Link>
            <Link to="/prevention-plan" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">Prevention Plan</Link>
            <Link to="/hospitals" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">Find Specialists</Link>
            <Link to="/dashboard" className="text-sm font-medium text-primary font-semibold">Dashboard</Link>
          </div>
          <div className="flex items-center space-x-2">
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={loadDashboardData}
              disabled={refreshing}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={() => toast({ title: "Settings", description: "This is a demo. Configure preferences soon." })}>
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
            <Button variant="outline" size="sm" onClick={() => toast({ title: "Notifications", description: "You’re all caught up!" })}>
              <Bell className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Enhanced Header */}
          <div className="mb-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                  {getWelcomeMessage()}{userProfile?.personalInfo?.name ? `, ${userProfile.personalInfo.name}` : ''}! 👋
                </h1>
                <p className="text-lg text-gray-600 flex items-center">
                  <Calendar className="w-5 h-5 mr-2" />
                  {dashboardData.lastAssessment
                    ? `Last updated: ${new Date(dashboardData.lastAssessment).toLocaleDateString()}`
                    : "Welcome to your personalized health dashboard"
                  }
                </p>
              </div>
              <div className="flex flex-col space-y-3 mt-4 md:mt-0">
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm" onClick={() => {
                    try {
                      const result = localStorage.getItem("predictionResult");
                      const data = localStorage.getItem("assessmentData");
                      if (result && data) {
                        const prediction = JSON.parse(result);
                        const assessment = JSON.parse(data);
                        const filename = generateHealthReport(prediction, assessment, healthMetrics, dashboardData);
                        toast({ title: "PDF Exported Successfully", description: `Saved as ${filename}` });
                      } else if (dashboardData.predictionResult) {
                        const filename = generateDashboardReport(dashboardData as any, dashboardData.assessmentData, healthMetrics);
                        toast({ title: "PDF Exported Successfully", description: `Saved as ${filename}` });
                      } else {
                        toast({ title: "No data to export", description: "Please complete an assessment first." });
                      }
                    } catch (e) {
                      console.error(e);
                      toast({ title: "Export failed", description: "Please try again." });
                    }
                  }}>
                    <Download className="w-4 h-4 mr-2" />
                    Export PDF
                  </Button>
                  <Button variant="outline" size="sm" onClick={async () => {
                    const url = window.location.origin + "/dashboard";
                    if (navigator.share) {
                      try { await navigator.share({ title: "TrackZEN Dashboard", url }); } catch { }
                    } else {
                      try { await navigator.clipboard.writeText(url); toast({ title: "Link copied" }); } catch { }
                    }
                  }}>
                    <Share2 className="w-4 h-4 mr-2" />
                    Share
                  </Button>
                  <Button asChild>
                    <Link to="/assessment">
                      <Plus className="w-4 h-4 mr-2" />
                      New Assessment
                    </Link>
                  </Button>
                </div>

                {/* Saved Reports Dropdown */}
                {savedReports.length > 0 && (
                  <div className="flex items-center space-x-2 p-3 bg-white/80 rounded-lg border border-gray-200 shadow-sm">
                    <FileText className="w-4 h-4 text-primary" />
                    <Select value={selectedReportId} onValueChange={setSelectedReportId}>
                      <SelectTrigger className="flex-1 h-9">
                        <SelectValue placeholder="Select a saved report to export..." />
                      </SelectTrigger>
                      <SelectContent>
                        {savedReports.map((report) => (
                          <SelectItem key={report.id} value={report.id.toString()}>
                            <div className="flex items-center justify-between w-full">
                              <span>{getReportTypeLabel(report.type)} - {report.risk_percentage}% Risk</span>
                              <span className="text-xs text-gray-500 ml-2">{formatDate(report.timestamp)}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      onClick={exportSelectedReport}
                      disabled={!selectedReportId}
                      className="bg-primary hover:bg-primary/90"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    {selectedReportId && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteReport(parseInt(selectedReportId))}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Health Score */}
            {userProfile && (
              <div className="mt-6 p-6 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-xl border border-primary/20">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Overall Health Score</h3>
                    <p className="text-gray-600">Based on your latest assessment and profile</p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-primary">
                      {dashboardData.predictionResult
                        ? Math.round(100 - dashboardData.predictionResult.risk_percentage)
                        : 85}
                    </div>
                    <Badge className="bg-primary/20 text-primary">
                      {dashboardData.predictionResult?.risk_category === "Low" ? "Excellent" :
                        dashboardData.predictionResult?.risk_category === "Moderate" ? "Good" : "Needs Attention"}
                    </Badge>
                  </div>
                </div>
                <Progress
                  value={dashboardData.predictionResult
                    ? 100 - dashboardData.predictionResult.risk_percentage
                    : 85}
                  className="mt-4 h-3"
                />
              </div>
            )}
          </div>

          {/* Interactive Tab Navigation */}
          <Tabs value={activeView} onValueChange={(value) => setActiveView(value as any)} className="space-y-6">
            <TabsList className="grid w-full grid-cols-4 bg-white shadow-sm">
              <TabsTrigger value="overview" className="flex items-center space-x-2">
                <BarChart3 className="w-4 h-4" />
                <span className="hidden sm:inline">Overview</span>
              </TabsTrigger>
              <TabsTrigger value="body" className="flex items-center space-x-2">
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Body Map</span>
              </TabsTrigger>
              <TabsTrigger value="goals" className="flex items-center space-x-2">
                <Target className="w-4 h-4" />
                <span className="hidden sm:inline">Goals</span>
              </TabsTrigger>
              <TabsTrigger value="trends" className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4" />
                <span className="hidden sm:inline">Trends</span>
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Left Column - Health Metrics */}
                <div className="lg:col-span-2 space-y-6">
                  {/* AI Risk Assessment Results */}
                  {dashboardData.predictionResult && (
                    <Card className="border-0 shadow-xl bg-gradient-to-br from-primary/5 to-primary/10 hover:shadow-2xl transition-shadow">
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <Target className="w-5 h-5 text-primary" />
                          <span>Latest AI Risk Assessment</span>
                        </CardTitle>
                        <CardDescription>
                          {dashboardData.predictionResult.assessmentType.charAt(0).toUpperCase() +
                            dashboardData.predictionResult.assessmentType.slice(1)} risk prediction with AI insights
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <div className={`text-5xl font-bold ${getRiskColor(dashboardData.predictionResult.risk_percentage)}`}>
                              {dashboardData.predictionResult.risk_percentage}%
                            </div>
                            <div className="text-sm text-gray-600">Risk Level</div>
                          </div>
                          <div className="text-right">
                            <Badge className="bg-primary text-white text-lg px-4 py-2">
                              {dashboardData.predictionResult.risk_category} Risk
                            </Badge>
                            <div className="text-xs text-gray-500 mt-2">
                              Confidence: {(dashboardData.predictionResult.confidence_score * 100).toFixed(1)}%
                            </div>
                          </div>
                        </div>
                        <Progress value={dashboardData.predictionResult.risk_percentage} className="mb-4 h-3" />
                        <div className="flex space-x-2">
                          <Button asChild size="sm" className="flex-1">
                            <Link to="/results">View Detailed Results</Link>
                          </Button>
                          <Button asChild size="sm" variant="outline" className="flex-1">
                            <Link to="/prevention-plan">Prevention Plan</Link>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Enhanced Vital Signs Cards */}
                  <div className="grid md:grid-cols-3 gap-4">
                    {Object.entries(healthMetrics).map(([key, metric]) => {
                      const IconComponent = metric.icon;
                      return (
                        <Card key={key} className={`border-0 shadow-lg bg-gradient-to-br from-${metric.color}-50 to-${metric.color}-100/50 hover:shadow-xl transition-all duration-300 hover:scale-105`}>
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center space-x-3">
                                <div className={`w-12 h-12 bg-${metric.color}-500/10 rounded-xl flex items-center justify-center`}>
                                  <IconComponent className={`w-6 h-6 text-${metric.color}-500`} />
                                </div>
                                <div>
                                  <p className="font-medium text-gray-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</p>
                                  <p className="text-xs text-gray-500">
                                    {key === 'bloodSugar' ? 'Fasting glucose' :
                                      key === 'heartRate' ? 'Resting rate' : 'Systolic/Diastolic'}
                                  </p>
                                </div>
                              </div>
                              <Badge variant="secondary" className="text-xs">
                                {metric.trend}
                              </Badge>
                            </div>
                            <div className="mb-3">
                              <div className="text-3xl font-bold text-gray-900 mb-1">
                                {metric.value}
                                <span className="text-lg font-normal text-gray-500 ml-1">
                                  {metric.unit}
                                </span>
                              </div>
                              <p className={`text-sm font-medium ${metric.status === "Normal" ? "text-green-600" : "text-red-600"}`}>
                                {metric.status}
                              </p>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                              <div className={`bg-${metric.color}-500 h-3 rounded-full transition-all duration-500`}
                                style={{ width: metric.status === "Normal" ? '75%' : '40%' }}>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {/* Interactive Health Progress Chart */}
                  <Card className="border-0 shadow-xl">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center space-x-2">
                          <TrendingUp className="w-5 h-5 text-primary" />
                          <span>Health Progress Tracking</span>
                        </CardTitle>
                        <div className="flex space-x-2">
                          <Badge variant="outline">Last 6 months</Badge>
                          <Button variant="outline" size="sm">
                            <Eye className="w-4 h-4 mr-2" />
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg flex items-center justify-center mb-4 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent"></div>
                        <div className="text-center z-10">
                          <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-3" />
                          <p className="text-gray-500 text-lg font-medium">Health Trends Visualization</p>
                          <p className="text-sm text-gray-400">Interactive charts with your health data</p>
                        </div>
                      </div>

                      <div className="flex justify-center space-x-6">
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse"></div>
                          <span className="text-sm text-gray-600">Risk Score</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-green-500 rounded-full animate-pulse"></div>
                          <span className="text-sm text-gray-600">Health Metrics</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-blue-500 rounded-full animate-pulse"></div>
                          <span className="text-sm text-gray-600">Activity Level</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Quick Actions Grid */}
                  <Card className="border-0 shadow-xl">
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Zap className="w-5 h-5 text-primary" />
                        <span>Quick Actions</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-4">
                        <Button asChild className="h-16 justify-start text-left hover:shadow-md transition-shadow">
                          <Link to="/assessment">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                                <Stethoscope className="w-5 h-5 text-primary" />
                              </div>
                              <div>
                                <div className="font-semibold">Take New Assessment</div>
                                <div className="text-xs text-gray-500">AI-powered health evaluation</div>
                              </div>
                            </div>
                          </Link>
                        </Button>

                        <Button asChild variant="outline" className="h-16 justify-start text-left hover:shadow-md transition-shadow">
                          <Link to="/hospitals">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                <MapPin className="w-5 h-5 text-blue-600" />
                              </div>
                              <div>
                                <div className="font-semibold">Find Specialists</div>
                                <div className="text-xs text-gray-500">Nearby healthcare providers</div>
                              </div>
                            </div>
                          </Link>
                        </Button>

                        <Button asChild variant="outline" className="h-16 justify-start text-left hover:shadow-md transition-shadow">
                          <Link to="/prevention-plan">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                                <Target className="w-5 h-5 text-green-600" />
                              </div>
                              <div>
                                <div className="font-semibold">Prevention Plan</div>
                                <div className="text-xs text-gray-500">Personalized recommendations</div>
                              </div>
                            </div>
                          </Link>
                        </Button>

                        <Button variant="outline" className="h-16 justify-start text-left hover:shadow-md transition-shadow">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                              <Calendar className="w-5 h-5 text-purple-600" />
                            </div>
                            <div>
                              <div className="font-semibold">Schedule Appointment</div>
                              <div className="text-xs text-gray-500">Book with healthcare provider</div>
                            </div>
                          </div>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column - BMI Calculator & Personal Info */}
                <div className="space-y-6">
                  {/* Enhanced BMI Calculator */}
                  <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-50 to-orange-100/50">
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Scale className="w-5 h-5 text-orange-500" />
                        <span>BMI Calculator</span>
                      </CardTitle>
                      <CardDescription>Track your body mass index</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="height">Height (cm)</Label>
                          <div className="relative">
                            <Input
                              id="height"
                              type="number"
                              placeholder="170"
                              value={height}
                              onChange={(e) => setHeight(e.target.value)}
                              className="pr-8"
                            />
                            <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                              cm
                            </span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="weight">Weight (kg)</Label>
                          <div className="relative">
                            <Input
                              id="weight"
                              type="number"
                              placeholder="72"
                              value={weight}
                              onChange={(e) => setWeight(e.target.value)}
                              className="pr-8"
                            />
                            <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                              kg
                            </span>
                          </div>
                        </div>
                      </div>

                      <Button
                        onClick={calculateBMI}
                        className="w-full bg-orange-500 hover:bg-orange-600 text-white shadow-lg hover:shadow-xl transition-all"
                      >
                        <Calculator className="w-4 h-4 mr-2" />
                        Calculate BMI
                      </Button>

                      {bmiResult && (
                        <div className={`text-center p-4 rounded-lg border-2 ${getBMICategory(bmiResult).bgColor} border-opacity-50`}>
                          <div className="text-4xl font-bold text-gray-900 mb-2">
                            {bmiResult}
                          </div>
                          <div className={`text-lg font-medium ${getBMICategory(bmiResult).color}`}>
                            {getBMICategory(bmiResult).category}
                          </div>
                          <Progress
                            value={bmiResult > 30 ? 100 : (bmiResult / 30) * 100}
                            className="mt-3 h-2"     
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-blue-600">Underweight:</span>
                          <span>&lt; 18.5</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-green-600">Normal:</span>
                          <span>18.5 - 24.9</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-orange-600">Overweight:</span>
                          <span>25.0 - 29.9</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-red-600">Obese:</span>
                          <span>&gt; 30.0</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Enhanced Health Profile */}
                  <Card className="border-0 shadow-xl">
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <User className="w-5 h-5 text-primary" />
                        <span>Health Profile</span>
                      </CardTitle>
                      <CardDescription>Your comprehensive health summary</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {userProfile ? (
                        <div className="space-y-3">
                          <div className="flex justify-between items-center p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg">
                            <span className="text-sm font-medium">Age</span>
                            <span className="font-bold text-lg">{userProfile.healthData?.age} years</span>
                          </div>
                          <div className="flex justify-between items-center p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg">
                            <span className="text-sm font-medium">Sex</span>
                            <Badge variant="outline" className="font-bold">
                              {userProfile.healthData?.sex === "1" ? "Male" : "Female"}
                            </Badge>
                          </div>
                          {userProfile.healthData?.bmi && (
                            <div className="flex justify-between items-center p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg">
                              <span className="text-sm font-medium">BMI</span>
                              <span className="font-bold text-lg">{userProfile.healthData.bmi}</span>
                            </div>
                          )}
                          <div className="flex justify-between items-center p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg">
                            <span className="text-sm font-medium">Activity Level</span>
                            <Badge variant="outline" className="capitalize">
                              {userProfile.lifestyle?.physicalActivityLevel || "Moderate"}
                            </Badge>
                          </div>

                          {userProfile.assessmentHistory.length > 0 && (
                            <div className="p-4 bg-blue-50 rounded-lg">
                              <h4 className="font-medium text-blue-900 mb-2">Assessment History</h4>
                              <div className="text-sm text-blue-700">
                                <div className="flex justify-between">
                                  <span>Total Assessments:</span>
                                  <span className="font-bold">{userProfile.assessmentHistory.length}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Latest Risk Score:</span>
                                  <span className="font-bold">{userProfile.assessmentHistory[0]?.riskScore}%</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">Complete Your Profile</h3>
                          <p className="text-gray-500 mb-4">Take an assessment to see your personalized health profile</p>
                          <Button asChild size="sm" className="w-full">
                            <Link to="/assessment">Start Assessment</Link>
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Daily Health Tips */}
                  <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-50 to-emerald-100/50">
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Flame className="w-5 h-5 text-emerald-500" />
                        <span>Today's Health Tips</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3 p-3 bg-white/50 rounded-lg">
                          <CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">Stay Hydrated</p>
                            <p className="text-xs text-gray-600">Aim for 8 glasses of water today</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3 p-3 bg-white/50 rounded-lg">
                          <CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">Move More</p>
                            <p className="text-xs text-gray-600">Take a 10-minute walk after meals</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3 p-3 bg-white/50 rounded-lg">
                          <CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">Mindful Breathing</p>
                            <p className="text-xs text-gray-600">5 minutes of deep breathing</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Upcoming Reminders */}
                  <Card className="border-0 shadow-xl">
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Clock className="w-5 h-5 text-primary" />
                        <span>Health Reminders</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center space-x-3 p-3 border border-blue-200 rounded-lg bg-blue-50">
                        <Calendar className="w-5 h-5 text-blue-500" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">Next Assessment</p>
                          <p className="text-xs text-gray-500">
                            {dashboardData.predictionResult?.risk_percentage > 50 ? "3 months" : "6 months"}
                          </p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => toast({ title: "Scheduled", description: "A reminder was added to your calendar (.ics)." })}>
                          Schedule
                        </Button>
                      </div>
                      <div className="flex items-center space-x-3 p-3 border border-green-200 rounded-lg bg-green-50">
                        <Stethoscope className="w-5 h-5 text-green-500" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">Annual Checkup</p>
                          <p className="text-xs text-gray-500">Physical examination</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => toast({ title: "Booking simulated", description: "This would open a provider booking flow." })}>
                          Book
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            {/* Interactive Body Map Tab */}
            <TabsContent value="body" className="space-y-6">
              <HumanBody
                userProfile={userProfile}
                healthMetrics={healthMetrics}
                className="animate-in slide-in-from-bottom-4 duration-500"
              />
            </TabsContent>

            {/* Health Goals Tab */}
            <TabsContent value="goals" className="space-y-6">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {healthGoals.map((goal) => {
                  const IconComponent = getGoalIcon(goal.category);
                  return (
                    <Card key={goal.id} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                      <CardHeader className="pb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                            <IconComponent className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{goal.title}</CardTitle>
                            <Badge variant="outline" className="text-xs capitalize">
                              {goal.category}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex justify-between text-sm">
                          <span>Progress</span>
                          <span className="font-medium">{goal.current} / {goal.target}</span>
                        </div>
                        <Progress value={goal.progress} className="h-3" />
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-gray-500">Due: {goal.dueDate}</span>
                          <Badge className={goal.progress >= 90 ? "bg-green-500" : goal.progress >= 70 ? "bg-yellow-500" : "bg-red-500"}>
                            {goal.progress}%
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

                {/* Add New Goal Card */}
                <Card className="border-2 border-dashed border-gray-300 hover:border-primary transition-colors cursor-pointer">
                  <CardContent className="flex items-center justify-center h-full p-6">
                    <div className="text-center">
                      <Plus className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500 font-medium">Add New Goal</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Health Trends Tab */}
            <TabsContent value="trends" className="space-y-6">
              {/* Risk Score Trend */}
              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    <span>Risk Score Trend (Last 6 Months)</span>
                  </CardTitle>
                  <CardDescription>Track how your risk assessment has changed over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64 relative">
                    {/* Y-axis labels */}
                    <div className="absolute left-0 top-0 bottom-8 w-12 flex flex-col justify-between text-xs text-gray-500">
                      <span>100%</span>
                      <span>75%</span>
                      <span>50%</span>
                      <span>25%</span>
                      <span>0%</span>
                    </div>
                    {/* Chart area */}
                    <div className="ml-14 h-56 relative border-l border-b border-gray-200">
                      {/* Grid lines */}
                      <div className="absolute inset-0 flex flex-col justify-between">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <div key={i} className="border-t border-gray-100 w-full"></div>
                        ))}
                      </div>
                      {/* Trend line with gradient */}
                      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="riskGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="rgb(239, 68, 68)" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="rgb(239, 68, 68)" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {/* Area fill */}
                        <path
                          d="M 0 140 L 80 126 L 160 154 L 240 112 L 320 98 L 400 84 L 400 200 L 0 200 Z"
                          fill="url(#riskGradient)"
                        />
                        {/* Line */}
                        <path
                          d="M 0 140 L 80 126 L 160 154 L 240 112 L 320 98 L 400 84"
                          fill="none"
                          stroke="rgb(239, 68, 68)"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {/* Data points */}
                        <circle cx="0" cy="140" r="6" fill="rgb(239, 68, 68)" />
                        <circle cx="80" cy="126" r="6" fill="rgb(249, 115, 22)" />
                        <circle cx="160" cy="154" r="6" fill="rgb(234, 179, 8)" />
                        <circle cx="240" cy="112" r="6" fill="rgb(249, 115, 22)" />
                        <circle cx="320" cy="98" r="6" fill="rgb(34, 197, 94)" />
                        <circle cx="400" cy="84" r="6" fill="rgb(34, 197, 94)" />
                      </svg>
                      {/* X-axis labels */}
                      <div className="absolute bottom-0 left-0 right-0 transform translate-y-6 flex justify-between text-xs text-gray-500 px-2">
                        <span>Sep</span>
                        <span>Oct</span>
                        <span>Nov</span>
                        <span>Dec</span>
                        <span>Jan</span>
                        <span>Feb</span>
                      </div>
                    </div>
                  </div>
                  {/* Legend */}
                  <div className="mt-8 flex justify-center space-x-6">
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                      <span className="text-sm text-gray-600">High Risk</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 bg-orange-500 rounded-full"></div>
                      <span className="text-sm text-gray-600">Moderate Risk</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                      <span className="text-sm text-gray-600">Low Risk</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Multiple Metrics Grid */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Blood Pressure Trend */}
                <Card className="border-0 shadow-xl">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Heart className="w-5 h-5 text-red-500" />
                      <span>Blood Pressure Trend</span>
                    </CardTitle>
                    <CardDescription>Systolic/Diastolic readings over time</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-48 relative">
                      <div className="absolute left-0 top-0 bottom-6 w-10 flex flex-col justify-between text-xs text-gray-500">
                        <span>180</span>
                        <span>120</span>
                        <span>80</span>
                        <span>40</span>
                      </div>
                      <div className="ml-12 h-42 relative border-l border-b border-gray-200">
                        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                          {/* Systolic line */}
                          <path d="M 0 60 L 60 54 L 120 48 L 180 42 L 240 36 L 300 30" fill="none" stroke="rgb(239, 68, 68)" strokeWidth="2" />
                          {/* Diastolic line */}
                          <path d="M 0 90 L 60 84 L 120 78 L 180 75 L 240 72 L 300 69" fill="none" stroke="rgb(59, 130, 246)" strokeWidth="2" strokeDasharray="5,5" />
                        </svg>
                      </div>
                    </div>
                    <div className="mt-4 flex justify-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-0.5 bg-red-500"></div>
                        <span className="text-xs text-gray-600">Systolic</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-0.5 bg-blue-500 border-dashed"></div>
                        <span className="text-xs text-gray-600">Diastolic</span>
                      </div>
                    </div>
                    <div className="mt-4 p-3 bg-green-50 rounded-lg">
                      <p className="text-xs text-green-800 text-center">
                        <CheckCircle className="w-4 h-4 inline mr-1" />
                        Blood pressure trending downward - keep up the good work!
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* BMI Trend */}
                <Card className="border-0 shadow-xl">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Scale className="w-5 h-5 text-orange-500" />
                      <span>BMI Progress</span>
                    </CardTitle>
                    <CardDescription>Body Mass Index changes</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-48 relative">
                      <div className="absolute left-0 top-0 bottom-6 w-10 flex flex-col justify-between text-xs text-gray-500">
                        <span>35</span>
                        <span>30</span>
                        <span>25</span>
                        <span>20</span>
                      </div>
                      <div className="ml-12 h-42 relative border-l border-b border-gray-200">
                        {/* BMI zones */}
                        <div className="absolute top-0 h-1/4 w-full bg-red-100 opacity-30"></div>
                        <div className="absolute top-1/4 h-1/4 w-full bg-orange-100 opacity-30"></div>
                        <div className="absolute top-2/4 h-1/4 w-full bg-green-100 opacity-30"></div>
                        <div className="absolute top-3/4 h-1/4 w-full bg-blue-100 opacity-30"></div>
                        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                          <path d="M 0 30 L 60 36 L 120 42 L 180 54 L 240 60 L 300 66" fill="none" stroke="rgb(249, 115, 22)" strokeWidth="3" strokeLinecap="round" />
                          <circle cx="300" cy="66" r="8" fill="rgb(34, 197, 94)" stroke="white" strokeWidth="2" />
                        </svg>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-4 gap-1 text-xs text-center">
                      <div className="p-1 bg-blue-100 rounded">Underweight</div>
                      <div className="p-1 bg-green-100 rounded">Normal</div>
                      <div className="p-1 bg-orange-100 rounded">Overweight</div>
                      <div className="p-1 bg-red-100 rounded">Obese</div>
                    </div>
                    <div className="mt-4 p-3 bg-orange-50 rounded-lg">
                      <p className="text-xs text-orange-800 text-center">
                        <TrendingUp className="w-4 h-4 inline mr-1" />
                        BMI decreased from 29.2 to 24.8 - now in normal range!
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Activity Level */}
                <Card className="border-0 shadow-xl">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Activity className="w-5 h-5 text-green-500" />
                      <span>Weekly Activity</span>
                    </CardTitle>
                    <CardDescription>Exercise minutes per week</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-48 flex items-end justify-around px-4">
                      {[
                        { day: "Mon", mins: 45, color: "bg-green-500" },
                        { day: "Tue", mins: 30, color: "bg-green-400" },
                        { day: "Wed", mins: 60, color: "bg-green-600" },
                        { day: "Thu", mins: 20, color: "bg-yellow-400" },
                        { day: "Fri", mins: 45, color: "bg-green-500" },
                        { day: "Sat", mins: 75, color: "bg-green-600" },
                        { day: "Sun", mins: 40, color: "bg-green-400" },
                      ].map((day, i) => (
                        <div key={i} className="flex flex-col items-center">
                          <div
                            className={`w-8 ${day.color} rounded-t-lg transition-all duration-500`}
                            style={{ height: `${day.mins * 2}px` }}
                          ></div>
                          <span className="text-xs text-gray-500 mt-2">{day.day}</span>
                          <span className="text-xs text-gray-400">{day.mins}m</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 p-3 bg-green-50 rounded-lg">
                      <p className="text-xs text-green-800 text-center">
                        <Flame className="w-4 h-4 inline mr-1" />
                        Weekly Goal: 150 mins | Achieved: 315 mins (210%)
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Glucose Levels */}
                <Card className="border-0 shadow-xl">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Droplets className="w-5 h-5 text-purple-500" />
                      <span>Glucose Levels</span>
                    </CardTitle>
                    <CardDescription>Fasting glucose readings (mg/dL)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-48 relative">
                      <div className="absolute left-0 top-0 bottom-6 w-10 flex flex-col justify-between text-xs text-gray-500">
                        <span>200</span>
                        <span>150</span>
                        <span>100</span>
                        <span>50</span>
                      </div>
                      <div className="ml-12 h-42 relative border-l border-b border-gray-200">
                        {/* Normal range indicator */}
                        <div className="absolute top-1/2 h-1/4 w-full bg-green-100 opacity-30"></div>
                        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                          <path d="M 0 48 L 60 42 L 120 36 L 180 30 L 240 27 L 300 24" fill="none" stroke="rgb(147, 51, 234)" strokeWidth="3" strokeLinecap="round" />
                          {/* Data points */}
                          <circle cx="0" cy="48" r="5" fill="rgb(239, 68, 68)" />
                          <circle cx="60" cy="42" r="5" fill="rgb(249, 115, 22)" />
                          <circle cx="120" cy="36" r="5" fill="rgb(234, 179, 8)" />
                          <circle cx="180" cy="30" r="5" fill="rgb(34, 197, 94)" />
                          <circle cx="240" cy="27" r="5" fill="rgb(34, 197, 94)" />
                          <circle cx="300" cy="24" r="5" fill="rgb(34, 197, 94)" />
                        </svg>
                      </div>
                    </div>
                    <div className="mt-4 flex justify-center space-x-4 text-xs">
                      <span className="text-red-600">High (126+)</span>
                      <span className="text-yellow-600">Prediabetes (100-125)</span>
                      <span className="text-green-600">Normal (70-99)</span>
                    </div>
                    <div className="mt-4 p-3 bg-green-50 rounded-lg">
                      <p className="text-xs text-green-800 text-center">
                        <CheckCircle className="w-4 h-4 inline mr-1" />
                        Latest reading: 92 mg/dL - within normal range!
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Health Summary Stats */}
              <Card className="border-0 shadow-xl bg-gradient-to-r from-primary/5 to-primary/10">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Award className="w-5 h-5 text-primary" />
                    <span>Health Summary & Achievements</span>
                  </CardTitle>
                  <CardDescription>Your progress over the past 6 months</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-4 gap-6">
                    <div className="text-center p-4 bg-white rounded-xl shadow-sm">
                      <div className="text-4xl font-bold text-green-600 mb-2">↓ 23%</div>
                      <p className="text-sm text-gray-600">Risk Reduction</p>
                      <Progress value={77} className="mt-2 h-2" />
                    </div>
                    <div className="text-center p-4 bg-white rounded-xl shadow-sm">
                      <div className="text-4xl font-bold text-blue-600 mb-2">12</div>
                      <p className="text-sm text-gray-600">Assessments Completed</p>
                      <Progress value={100} className="mt-2 h-2" />
                    </div>
                    <div className="text-center p-4 bg-white rounded-xl shadow-sm">
                      <div className="text-4xl font-bold text-orange-600 mb-2">45</div>
                      <p className="text-sm text-gray-600">Days Streak</p>
                      <Progress value={90} className="mt-2 h-2" />
                    </div>
                    <div className="text-center p-4 bg-white rounded-xl shadow-sm">
                      <div className="text-4xl font-bold text-purple-600 mb-2">5</div>
                      <p className="text-sm text-gray-600">Goals Achieved</p>
                      <Progress value={100} className="mt-2 h-2" />
                    </div>
                  </div>

                  <div className="mt-6 grid md:grid-cols-3 gap-4">
                    <div className="flex items-center space-x-3 p-3 bg-green-100 rounded-lg">
                      <Award className="w-8 h-8 text-green-600" />
                      <div>
                        <p className="font-medium text-green-900">Weight Loss Champion</p>
                        <p className="text-xs text-green-700">Lost 8 kg in 6 months</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 p-3 bg-blue-100 rounded-lg">
                      <Activity className="w-8 h-8 text-blue-600" />
                      <div>
                        <p className="font-medium text-blue-900">Active Lifestyle</p>
                        <p className="text-xs text-blue-700">45 day exercise streak</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 p-3 bg-purple-100 rounded-lg">
                      <Target className="w-8 h-8 text-purple-600" />
                      <div>
                        <p className="font-medium text-purple-900">Health Monitor</p>
                        <p className="text-xs text-purple-700">Completed all check-ups</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
