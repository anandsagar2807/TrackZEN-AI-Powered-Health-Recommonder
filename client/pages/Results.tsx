import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Heart, Brain, TrendingUp, AlertTriangle, CheckCircle,
  Target, Shield, BarChart3, Activity, MapPin,
  ArrowRight, Download, Share2, Calendar, Pill, FileText, Stethoscope
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { generateHealthReport } from "@/utils/pdf";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  purpose: string;
  type: "prescription" | "otc" | "supplement";
}

interface PredictionResult {
  risk_percentage: number;
  risk_category: string;
  confidence_score: number;
  key_factors: string[];
  recommendations: string[];
  assessmentType: string;
  timestamp: string;
  medicines?: Medicine[];
  disease_description?: string;
}

interface AssessmentData {
  age: string;
  sex: string;
  bmi: number | null;
  [key: string]: any;
}

export default function Results() {
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null);
  const [assessmentData, setAssessmentData] = useState<AssessmentData | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const storedResult = localStorage.getItem("predictionResult");
    const storedData = localStorage.getItem("assessmentData");

    if (storedResult && storedData) {
      setPredictionResult(JSON.parse(storedResult));
      setAssessmentData(JSON.parse(storedData));
    } else {
      navigate("/assessment");
    }
  }, [navigate]);

  if (!predictionResult || !assessmentData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Loading your results...</p>
        </div>
      </div>
    );
  }

  const getRiskColor = (percentage: number) => {
    if (percentage < 20) return "text-green-600";
    if (percentage < 50) return "text-yellow-600";
    if (percentage < 75) return "text-orange-600";
    return "text-red-600";
  };

  const getRiskColorBg = (percentage: number) => {
    if (percentage < 20) return "from-green-50 to-green-100";
    if (percentage < 50) return "from-yellow-50 to-yellow-100";
    if (percentage < 75) return "from-orange-50 to-orange-100";
    return "from-red-50 to-red-100";
  };

  const getAssessmentIcon = (type: string) => {
    switch (type) {
      case "diabetes": return <Target className="w-8 h-8 text-purple-500" />;
      case "hypertension": return <Heart className="w-8 h-8 text-red-500" />;
      case "stroke": return <Brain className="w-8 h-8 text-orange-500" />;
      default: return <Activity className="w-8 h-8 text-primary" />;
    }
  };

  const getAssessmentColor = (type: string) => {
    switch (type) {
      case "diabetes": return "purple";
      case "hypertension": return "red";
      case "stroke": return "orange";
      default: return "primary";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      {/* Navigation */}
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Heart className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">TrackZEN</span>
          </div>
          <div className="hidden md:flex space-x-6">
            <Link to="/" className="text-sm font-medium text-gray-600 hover:text-gray-900">Home</Link>
            <Link to="/assessment" className="text-sm font-medium text-gray-600 hover:text-gray-900">Assessment</Link>
            <Link to="/results" className="text-sm font-medium text-gray-900">Results</Link>
            <Link to="/dashboard" className="text-sm font-medium text-gray-600 hover:text-gray-900">Dashboard</Link>
          </div>
          <div className="flex items-center space-x-2">
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={() => {
              try {
                const result = localStorage.getItem("predictionResult");
                const data = localStorage.getItem("assessmentData");
                if (!result || !data) {
                  return toast({ title: "No results to export", description: "Please complete an assessment first." });
                }
                const prediction = JSON.parse(result);
                const assessment = JSON.parse(data);
                const filename = generateHealthReport(prediction, assessment);
                toast({ title: "PDF Exported Successfully", description: `Saved as ${filename}` });
              } catch (e) {
                console.error(e);
                toast({ title: "Export failed", description: "Please try again." });
              }
            }}>
              <Download className="w-4 h-4 mr-2" />
              Export PDF
            </Button>
            <Button variant="outline" size="sm" onClick={async () => {
              const url = window.location.origin + "/results";
              if (navigator.share) {
                try { await navigator.share({ title: "My AI Results", url }); }
                catch { }
              } else {
                try { await navigator.clipboard.writeText(url); toast({ title: "Link copied" }); } catch { }
              }
            }}>
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              AI Risk Assessment Results
            </h1>
            <p className="text-lg text-gray-600 mb-2">
              Comprehensive analysis completed on {new Date(predictionResult.timestamp).toLocaleDateString()}
            </p>
            <Badge variant="secondary" className="text-sm">
              Assessment ID: {predictionResult.timestamp.slice(-8)}
            </Badge>
          </div>

          {/* Main Risk Score */}
          <Card className={`border-0 shadow-2xl bg-gradient-to-br ${getRiskColorBg(predictionResult.risk_percentage)}`}>
            <CardContent className="p-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  {getAssessmentIcon(predictionResult.assessmentType)}
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 capitalize">
                      {predictionResult.assessmentType} Risk Assessment
                    </h2>
                    <p className="text-gray-600">AI-powered prediction with {(predictionResult.confidence_score * 100).toFixed(1)}% confidence</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-6xl font-bold ${getRiskColor(predictionResult.risk_percentage)}`}>
                    {predictionResult.risk_percentage}%
                  </div>
                  <Badge
                    className={`mt-2 text-lg px-4 py-1 bg-${getAssessmentColor(predictionResult.assessmentType)}-500 text-white`}
                  >
                    {predictionResult.risk_category} Risk
                  </Badge>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Risk Level</span>
                    <span className="text-sm text-gray-600">{predictionResult.risk_percentage}%</span>
                  </div>
                  <Progress value={predictionResult.risk_percentage} className="h-3" />
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Prediction Confidence</span>
                    <span className="text-sm text-gray-600">{(predictionResult.confidence_score * 100).toFixed(1)}%</span>
                  </div>
                  <Progress value={predictionResult.confidence_score * 100} className="h-3" />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Key Risk Factors (Explainability) */}
            <Card className="border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  <span>Key Risk Factors</span>
                </CardTitle>
                <CardDescription>
                  AI-identified factors contributing to your risk score
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {predictionResult.key_factors.map((factor, index) => (
                  <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <div className={`w-2 h-2 rounded-full bg-${getAssessmentColor(predictionResult.assessmentType)}-500`}></div>
                    <span className="text-sm font-medium text-gray-800">{factor}</span>
                  </div>
                ))}

                <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-start space-x-3">
                    <BarChart3 className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-900 mb-1">AI Explainability</h4>
                      <p className="text-sm text-blue-700">
                        These factors were identified by our machine learning model as the most significant
                        contributors to your risk assessment. Focus on modifiable factors for the best impact.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Health Profile Summary */}
            <Card className="border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Activity className="w-5 h-5 text-primary" />
                  <span>Health Profile Summary</span>
                </CardTitle>
                <CardDescription>
                  Your key health metrics at a glance
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <div className="text-lg font-bold text-gray-900">{assessmentData.age}</div>
                    <div className="text-sm text-gray-600">Age (years)</div>
                  </div>
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <div className="text-lg font-bold text-gray-900">
                      {assessmentData.sex === "1" ? "Male" : "Female"}
                    </div>
                    <div className="text-sm text-gray-600">Sex</div>
                  </div>
                  {assessmentData.bmi && (
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <div className="text-lg font-bold text-gray-900">{assessmentData.bmi}</div>
                      <div className="text-sm text-gray-600">BMI</div>
                    </div>
                  )}
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <div className="text-lg font-bold text-gray-900">
                      {assessmentData.systolicBP || "N/A"}/{assessmentData.diastolicBP || "N/A"}
                    </div>
                    <div className="text-sm text-gray-600">Blood Pressure</div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-gray-800">Risk Category Breakdown</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Genetic Factors</span>
                      <Badge variant="outline" className="text-xs">
                        {assessmentData.familyDiabetes || assessmentData.familyHeartDisease ? "Present" : "None"}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Lifestyle Factors</span>
                      <Badge variant="outline" className="text-xs">
                        {assessmentData.smokingStatus === "current" ? "High Risk" : "Low Risk"}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Metabolic Health</span>
                      <Badge variant="outline" className="text-xs">
                        {assessmentData.bmi && assessmentData.bmi > 30 ? "Attention Needed" : "Good"}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Immediate Recommendations */}
          <Card className="border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Target className="w-5 h-5 text-primary" />
                <span>Personalized Recommendations</span>
              </CardTitle>
              <CardDescription>
                AI-generated action plan based on your risk profile
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-800 flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                    Immediate Actions
                  </h4>
                  <div className="space-y-3">
                    {predictionResult.recommendations.slice(0, 3).map((rec, index) => (
                      <div key={index} className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg border border-green-200">
                        <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                        <span className="text-sm text-green-800">{rec}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium text-gray-800 flex items-center">
                    <TrendingUp className="w-4 h-4 text-blue-500 mr-2" />
                    Long-term Goals
                  </h4>
                  <div className="space-y-3">
                    {predictionResult.recommendations.slice(3).map((rec, index) => (
                      <div key={index} className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <TrendingUp className="w-4 h-4 text-blue-600 mt-0.5" />
                        <span className="text-sm text-blue-800">{rec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Disease Description & Prediction */}
          <Card className="border-0 shadow-xl bg-gradient-to-br from-slate-50 to-slate-100/50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-primary" />
                <span>Disease Prediction & Analysis</span>
              </CardTitle>
              <CardDescription>
                Detailed description based on your assessment results
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Disease Description */}
                <div className="p-6 bg-white rounded-xl border border-gray-200">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <Stethoscope className="w-5 h-5 text-primary mr-2" />
                    About {predictionResult.assessmentType.charAt(0).toUpperCase() + predictionResult.assessmentType.slice(1)} Risk
                  </h4>
                  {predictionResult.assessmentType === "diabetes" && (
                    <div className="text-gray-700 space-y-3">
                      <p>
                        <strong>Diabetes Mellitus</strong> is a chronic metabolic condition characterized by elevated blood sugar levels
                        due to insufficient insulin production or insulin resistance. Based on your assessment, your risk factors suggest
                        {predictionResult.risk_percentage > 50 ? " an elevated" : " a moderate"} likelihood of developing Type 2 Diabetes.
                      </p>
                      <p>
                        <strong>Key Indicators Identified:</strong> Your glucose levels, BMI, and lifestyle factors have been analyzed
                        to determine your risk profile. {predictionResult.risk_percentage > 50 ? "Immediate lifestyle modifications are recommended." : "Continue maintaining healthy habits."}
                      </p>
                      <div className="mt-4 p-4 bg-purple-50 rounded-lg">
                        <p className="text-sm text-purple-800">
                          <strong>Note:</strong> Early detection and management can significantly reduce complications.
                          Regular monitoring of HbA1c levels and fasting glucose is essential.
                        </p>
                      </div>
                    </div>
                  )}
                  {predictionResult.assessmentType === "hypertension" && (
                    <div className="text-gray-700 space-y-3">
                      <p>
                        <strong>Hypertension (High Blood Pressure)</strong> is a common condition where the force of blood against
                        your artery walls is consistently too high. Your assessment indicates
                        {predictionResult.risk_percentage > 50 ? " elevated cardiovascular strain" : " manageable blood pressure patterns"}.
                      </p>
                      <p>
                        <strong>Clinical Significance:</strong> Uncontrolled hypertension can lead to heart disease, stroke,
                        and kidney problems. Your blood pressure readings and risk factors have been evaluated.
                      </p>
                      <div className="mt-4 p-4 bg-red-50 rounded-lg">
                        <p className="text-sm text-red-800">
                          <strong>Note:</strong> Blood pressure management through diet, exercise, and medication (if prescribed)
                          is crucial for preventing cardiovascular complications.
                        </p>
                      </div>
                    </div>
                  )}
                  {predictionResult.assessmentType === "stroke" && (
                    <div className="text-gray-700 space-y-3">
                      <p>
                        <strong>Stroke Risk</strong> is determined by analyzing factors that affect blood flow to the brain.
                        Your assessment shows {predictionResult.risk_percentage > 50 ? "significant risk factors" : "manageable risk factors"}
                        that require attention.
                      </p>
                      <p>
                        <strong>Prevention Focus:</strong> Strokes can often be prevented by managing risk factors such as
                        high blood pressure, diabetes, and lifestyle choices. Early intervention is key.
                      </p>
                      <div className="mt-4 p-4 bg-orange-50 rounded-lg">
                        <p className="text-sm text-orange-800">
                          <strong>Warning Signs:</strong> Remember FAST - Face drooping, Arm weakness, Speech difficulty, Time to call emergency services.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Medicine Prescriptions */}
          <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-50 to-indigo-50/50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Pill className="w-5 h-5 text-primary" />
                <span>Suggested Medications & Supplements</span>
              </CardTitle>
              <CardDescription>
                AI-recommended options based on your risk profile (consult a doctor before use)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {predictionResult.assessmentType === "diabetes" && (
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white rounded-lg border border-purple-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Metformin</h5>
                        <Badge className="bg-purple-100 text-purple-800">Prescription</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">First-line medication for Type 2 Diabetes</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 500mg - 1000mg twice daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Helps control blood sugar levels</p>
                    </div>
                    <div className="p-4 bg-white rounded-lg border border-green-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Chromium Picolinate</h5>
                        <Badge className="bg-green-100 text-green-800">Supplement</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">May improve insulin sensitivity</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 200-400mcg daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Supports glucose metabolism</p>
                    </div>
                    <div className="p-4 bg-white rounded-lg border border-blue-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Omega-3 Fish Oil</h5>
                        <Badge className="bg-blue-100 text-blue-800">OTC</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Cardiovascular support for diabetics</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 1000-2000mg daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Reduces inflammation, supports heart health</p>
                    </div>
                    <div className="p-4 bg-white rounded-lg border border-amber-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Vitamin D3</h5>
                        <Badge className="bg-amber-100 text-amber-800">Supplement</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Often deficient in diabetics</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 1000-4000 IU daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Supports insulin function</p>
                    </div>
                  </div>
                </div>
              )}
              {predictionResult.assessmentType === "hypertension" && (
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white rounded-lg border border-red-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Lisinopril (ACE Inhibitor)</h5>
                        <Badge className="bg-red-100 text-red-800">Prescription</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">First-line treatment for hypertension</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 10-40mg once daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Relaxes blood vessels</p>
                    </div>
                    <div className="p-4 bg-white rounded-lg border border-orange-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Amlodipine (CCB)</h5>
                        <Badge className="bg-orange-100 text-orange-800">Prescription</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Calcium channel blocker</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 5-10mg once daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Lowers blood pressure</p>
                    </div>
                    <div className="p-4 bg-white rounded-lg border border-green-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">CoQ10 (Coenzyme Q10)</h5>
                        <Badge className="bg-green-100 text-green-800">Supplement</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Natural heart health support</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 100-200mg daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Supports heart muscle function</p>
                    </div>
                    <div className="p-4 bg-white rounded-lg border border-blue-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Magnesium Glycinate</h5>
                        <Badge className="bg-blue-100 text-blue-800">Supplement</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Natural blood pressure support</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 400mg daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Helps relax blood vessels</p>
                    </div>
                  </div>
                </div>
              )}
              {predictionResult.assessmentType === "stroke" && (
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white rounded-lg border border-orange-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Aspirin (Low-dose)</h5>
                        <Badge className="bg-orange-100 text-orange-800">OTC/Prescription</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Blood thinner for stroke prevention</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 81-325mg daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Prevents blood clots</p>
                    </div>
                    <div className="p-4 bg-white rounded-lg border border-red-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Clopidogrel (Plavix)</h5>
                        <Badge className="bg-red-100 text-red-800">Prescription</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Antiplatelet medication</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 75mg once daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Prevents platelet aggregation</p>
                    </div>
                    <div className="p-4 bg-white rounded-lg border border-blue-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Omega-3 Fish Oil</h5>
                        <Badge className="bg-blue-100 text-blue-800">OTC</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Cardiovascular protection</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 2000-4000mg daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Reduces stroke risk</p>
                    </div>
                    <div className="p-4 bg-white rounded-lg border border-purple-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-900">Ginkgo Biloba</h5>
                        <Badge className="bg-purple-100 text-purple-800">Supplement</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">May improve circulation</p>
                      <p className="text-xs text-gray-500"><strong>Dosage:</strong> 120-240mg daily</p>
                      <p className="text-xs text-gray-500"><strong>Purpose:</strong> Supports brain health</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-amber-900 mb-1">Important Medicine Disclaimer</h4>
                    <p className="text-sm text-amber-800">
                      These medication suggestions are AI-generated and for informational purposes only.
                      <strong> Never start, stop, or change medications without consulting a qualified healthcare provider.</strong>
                      Dosages vary based on individual health conditions. Some medications may interact with other drugs.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Risk Timeline & Monitoring */}
          <Card className="border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-primary" />
                <span>Risk Monitoring Schedule</span>
              </CardTitle>
              <CardDescription>
                Recommended follow-up timeline based on your risk level
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                  <Calendar className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <div className="font-semibold text-green-900">Next Assessment</div>
                  <div className="text-sm text-green-700 mt-1">
                    {predictionResult.risk_percentage > 50 ? "3 months" : "6 months"}
                  </div>
                </div>

                <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <Shield className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <div className="font-semibold text-blue-900">Health Checkup</div>
                  <div className="text-sm text-blue-700 mt-1">
                    {predictionResult.risk_percentage > 75 ? "1 month" : "Annual"}
                  </div>
                </div>

                <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                  <Activity className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <div className="font-semibold text-purple-900">Lifestyle Review</div>
                  <div className="text-sm text-purple-700 mt-1">Monthly</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-primary hover:bg-primary/90">
              <Link to="/prevention-plan">
                View Detailed Prevention Plan
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>

            <Button asChild size="lg" variant="outline">
              <Link to="/hospitals">
                <MapPin className="w-4 h-4 mr-2" />
                Find Nearby Specialists
              </Link>
            </Button>

            <Button asChild size="lg" variant="outline">
              <Link to="/dashboard">
                Go to Dashboard
              </Link>
            </Button>
          </div>

          {/* Disclaimer */}
          <div className="bg-amber-50 p-6 rounded-xl border border-amber-200">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-amber-900 mb-2">Important Medical Disclaimer</h4>
                <p className="text-sm text-amber-800">
                  This AI assessment is for educational and screening purposes only. It does not constitute
                  medical diagnosis, treatment, or professional medical advice. Please consult with qualified
                  healthcare professionals for proper medical evaluation, diagnosis, and treatment decisions.
                  Do not delay seeking medical care based on these results.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
