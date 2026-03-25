import { jsPDF } from "jspdf";

export type UserProfile = {
  age: number;
  gender: "male" | "female" | "other";
  smoker: boolean;
  sedentary: boolean;
  alcohol: "none" | "moderate" | "high";
  familyHistory: string[];
};

export type Plan = {
  title: string;
  vaccines: string[];
  screenings: string[];
  lifestyle: string[];
};

export type PredictionResult = {
  risk_percentage: number;
  risk_category: string;
  confidence_score: number;
  key_factors: string[];
  recommendations: string[];
  assessmentType: string;
  timestamp: string;
  medicines?: Medicine[];
  disease_description?: string;
};

export type Medicine = {
  name: string;
  dosage: string;
  frequency: string;
  purpose: string;
  type: "prescription" | "otc" | "supplement";
};

export type AssessmentData = {
  age: string;
  sex: string;
  bmi: number | null;
  systolicBP?: string;
  diastolicBP?: string;
  fastingGlucose?: string;
  heartRate?: string;
  height?: string;
  weight?: string;
  smokingStatus?: string;
  familyDiabetes?: boolean;
  familyHeartDisease?: boolean;
  [key: string]: any;
};

export type HealthMetrics = {
  bloodSugar: { value: number | string; unit: string; status: string; trend: string };
  heartRate: { value: number | string; unit: string; status: string; trend: string };
  bloodPressure: { value: number | string; unit: string; status: string; trend: string };
};

export type DashboardData = {
  predictionResult?: PredictionResult;
  assessmentData?: AssessmentData;
  lastAssessment?: string;
  riskTrend?: "improving" | "stable" | "concerning";
};

// Color definitions for PDF
const COLORS = {
  primary: [16, 185, 129] as [number, number, number], // Emerald
  secondary: [59, 130, 246] as [number, number, number], // Blue
  warning: [245, 158, 11] as [number, number, number], // Amber
  danger: [239, 68, 68] as [number, number, number], // Red
  success: [34, 197, 94] as [number, number, number], // Green
  purple: [147, 51, 234] as [number, number, number], // Purple
  gray: [107, 114, 128] as [number, number, number], // Gray
  dark: [31, 41, 55] as [number, number, number], // Dark gray
};

export function downloadPlanPDF(user: UserProfile, plan: Plan) {
  const doc = new jsPDF();
  const mm = 10;
  let y = 20;

  doc.setFontSize(18);
  doc.text("Personalized Preventive Care Plan", mm, y);
  y += 8;

  doc.setFontSize(12);
  doc.text(`Profile: Age ${user.age}, Gender ${user.gender}`, mm, y);
  y += 6;
  doc.text(`Lifestyle: ${user.smoker ? "Smoker" : "Non-smoker"}, ${user.sedentary ? "Sedentary" : "Active"}, Alcohol: ${user.alcohol}`, mm, y);
  y += 6;
  if (user.familyHistory.length) {
    doc.text(`Family history: ${user.familyHistory.join(", ")}`, mm, y);
  } else {
    doc.text("Family history: None reported", mm, y);
  }
  y += 10;

  doc.setFontSize(14);
  doc.text(plan.title, mm, y);
  y += 8;

  const section = (title: string, items: string[]) => {
    doc.setFontSize(13);
    doc.text(title, mm, y);
    y += 6;
    doc.setFontSize(12);
    items.forEach((it) => {
      const lines = doc.splitTextToSize("• " + it, 190);
      lines.forEach((line: string) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.text(line, mm, y);
        y += 6;
      });
    });
    y += 4;
  };

  section("Vaccines", plan.vaccines);
  section("Screenings", plan.screenings);
  section("Lifestyle Goals", plan.lifestyle);

  doc.save("preventive-care-plan.pdf");
}

// Helper function to add a styled header
function addHeader(doc: jsPDF, text: string, y: number, fontSize: number = 16): number {
  doc.setFontSize(fontSize);
  doc.setTextColor(...COLORS.dark);
  doc.setFont("helvetica", "bold");
  doc.text(text, 15, y);
  // Add underline
  doc.setDrawColor(...COLORS.primary);
  doc.setLineWidth(0.5);
  doc.line(15, y + 2, 195, y + 2);
  return y + 10;
}

// Helper function to add section title
function addSectionTitle(doc: jsPDF, text: string, y: number): number {
  if (y > 260) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.primary);
  doc.setFont("helvetica", "bold");
  doc.text(text, 15, y);
  return y + 7;
}

// Helper function to add text with word wrap
function addText(doc: jsPDF, text: string, y: number, indent: number = 15, maxWidth: number = 180): number {
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.gray);
  doc.setFont("helvetica", "normal");
  const lines = doc.splitTextToSize(text, maxWidth);
  lines.forEach((line: string) => {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    doc.text(line, indent, y);
    y += 5;
  });
  return y + 2;
}

// Helper function to add a key-value pair
function addKeyValue(doc: jsPDF, key: string, value: string, y: number): number {
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.dark);
  doc.text(key + ":", 15, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.gray);
  doc.text(value, 70, y);
  return y + 6;
}

// Helper function to add a bullet point
function addBullet(doc: jsPDF, text: string, y: number, indent: number = 20): number {
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.gray);
  doc.setFont("helvetica", "normal");
  const lines = doc.splitTextToSize("• " + text, 170 - indent + 15);
  lines.forEach((line: string, index: number) => {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    doc.text(line, index === 0 ? indent : indent + 5, y);
    y += 5;
  });
  return y + 2;
}

// Helper function to add a colored badge
function addBadge(doc: jsPDF, text: string, x: number, y: number, color: [number, number, number]): void {
  doc.setFillColor(...color);
  doc.roundedRect(x, y - 4, doc.getTextWidth(text) + 8, 7, 2, 2, "F");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text(text, x + 4, y);
}

// Main function to generate comprehensive health report
export function generateHealthReport(
  predictionResult: PredictionResult,
  assessmentData: AssessmentData,
  healthMetrics?: HealthMetrics,
  dashboardData?: DashboardData
) {
  const doc = new jsPDF();
  let y = 20;

  // === HEADER ===
  doc.setFillColor(...COLORS.primary);
  doc.rect(0, 0, 210, 40, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.text("TrackZEN", 15, 18);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("AI-Powered Health Risk Assessment Report", 15, 28);

  doc.setFontSize(9);
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })}`, 15, 36);

  doc.text(`Assessment ID: ${predictionResult.timestamp.slice(-8)}`, 130, 36);

  y = 55;

  // === RISK SCORE SUMMARY ===
  y = addHeader(doc, "Risk Assessment Summary", y);

  // Risk score box
  const riskColor = predictionResult.risk_percentage < 20 ? COLORS.success :
    predictionResult.risk_percentage < 50 ? COLORS.warning :
      predictionResult.risk_percentage < 75 ? [249, 115, 22] as [number, number, number] :
        COLORS.danger;

  // Draw risk score box
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(15, y, 180, 35, 3, 3, "F");

  // Risk percentage circle
  doc.setFontSize(32);
  doc.setTextColor(...riskColor);
  doc.setFont("helvetica", "bold");
  doc.text(`${predictionResult.risk_percentage}%`, 35, y + 22);

  // Risk category badge
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.dark);
  doc.text(`${predictionResult.assessmentType.charAt(0).toUpperCase() + predictionResult.assessmentType.slice(1)} Risk`, 80, y + 15);

  addBadge(doc, predictionResult.risk_category.toUpperCase() + " RISK", 80, y + 22, riskColor);

  doc.setFontSize(9);
  doc.setTextColor(...COLORS.gray);
  doc.text(`Confidence Score: ${(predictionResult.confidence_score * 100).toFixed(1)}%`, 80, y + 32);

  y += 45;

  // === PATIENT PROFILE ===
  y = addHeader(doc, "Patient Health Profile", y);

  // Profile info in grid
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(15, y, 85, 45, 3, 3, "F");
  doc.roundedRect(110, y, 85, 45, 3, 3, "F");

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.dark);
  doc.text("Personal Information", 20, y + 8);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.gray);
  doc.text(`Age: ${assessmentData.age} years`, 20, y + 18);
  doc.text(`Sex: ${assessmentData.sex === "1" ? "Male" : "Female"}`, 20, y + 26);
  doc.text(`BMI: ${assessmentData.bmi || "N/A"}`, 20, y + 34);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.dark);
  doc.text("Vital Signs", 115, y + 8);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.gray);
  doc.text(`Blood Pressure: ${assessmentData.systolicBP || "N/A"}/${assessmentData.diastolicBP || "N/A"} mmHg`, 115, y + 18);
  doc.text(`Heart Rate: ${assessmentData.heartRate || "N/A"} bpm`, 115, y + 26);
  doc.text(`Glucose: ${assessmentData.fastingGlucose || "N/A"} mg/dL`, 115, y + 34);

  y += 55;

  // === KEY RISK FACTORS ===
  y = addSectionTitle(doc, "Key Risk Factors Identified", y);

  predictionResult.key_factors.forEach((factor) => {
    y = addBullet(doc, factor, y);
  });

  y += 5;

  // === DISEASE DESCRIPTION ===
  y = addHeader(doc, "Disease Analysis & Prediction", y);

  const diseaseInfo = getDiseaseDescription(predictionResult.assessmentType, predictionResult.risk_percentage);

  y = addSectionTitle(doc, `About ${diseaseInfo.name}`, y);
  y = addText(doc, diseaseInfo.description, y);

  if (diseaseInfo.warning) {
    doc.setFillColor(254, 243, 199);
    doc.roundedRect(15, y, 180, 20, 2, 2, "F");
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.warning);
    doc.setFont("helvetica", "bold");
    doc.text("⚠ Important:", 20, y + 8);
    doc.setFont("helvetica", "normal");
    const warningLines = doc.splitTextToSize(diseaseInfo.warning, 165);
    doc.text(warningLines, 20, y + 14);
    y += 25;
  }

  // === MEDICATION RECOMMENDATIONS ===
  y = addHeader(doc, "Medication & Supplement Recommendations", y);

  const medications = getMedications(predictionResult.assessmentType);

  doc.setFontSize(9);
  doc.setTextColor(...COLORS.warning);
  doc.text("⚠ These recommendations are AI-generated. Consult a healthcare provider before use.", 15, y);
  y += 8;

  medications.forEach((med, index) => {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    // Medication card
    const cardHeight = 28;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(15, y, 180, cardHeight, 2, 2, "F");

    // Badge color based on type
    const badgeColor = med.type === "prescription" ? COLORS.danger :
      med.type === "otc" ? COLORS.secondary :
        COLORS.success;

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.dark);
    doc.text(med.name, 20, y + 8);

    addBadge(doc, med.type.toUpperCase(), 20 + doc.getTextWidth(med.name) + 5, y + 4, badgeColor);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...COLORS.gray);
    doc.text(`Dosage: ${med.dosage}`, 20, y + 15);
    doc.text(`Purpose: ${med.purpose}`, 20, y + 22);

    y += cardHeight + 5;
  });

  // === RECOMMENDATIONS ===
  y += 5;
  if (y > 230) {
    doc.addPage();
    y = 20;
  }

  y = addHeader(doc, "Personalized Recommendations", y);

  // Immediate actions
  y = addSectionTitle(doc, "Immediate Actions", y);
  predictionResult.recommendations.slice(0, 3).forEach((rec) => {
    y = addBullet(doc, rec, y);
  });

  // Long-term goals
  y = addSectionTitle(doc, "Long-term Health Goals", y);
  predictionResult.recommendations.slice(3).forEach((rec) => {
    y = addBullet(doc, rec, y);
  });

  // === FOLLOW-UP SCHEDULE ===
  y += 5;
  if (y > 230) {
    doc.addPage();
    y = 20;
  }

  y = addHeader(doc, "Follow-up Schedule", y);

  const nextAssessment = predictionResult.risk_percentage > 50 ? "3 months" : "6 months";
  const healthCheckup = predictionResult.risk_percentage > 75 ? "1 month" : "Annual";

  doc.setFillColor(220, 252, 231);
  doc.roundedRect(15, y, 55, 25, 2, 2, "F");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.success);
  doc.setFont("helvetica", "bold");
  doc.text("Next Assessment", 20, y + 8);
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.dark);
  doc.text(nextAssessment, 20, y + 18);

  doc.setFillColor(219, 234, 254);
  doc.roundedRect(77, y, 55, 25, 2, 2, "F");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.secondary);
  doc.setFont("helvetica", "bold");
  doc.text("Health Checkup", 82, y + 8);
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.dark);
  doc.text(healthCheckup, 82, y + 18);

  doc.setFillColor(243, 232, 255);
  doc.roundedRect(139, y, 55, 25, 2, 2, "F");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.purple);
  doc.setFont("helvetica", "bold");
  doc.text("Lifestyle Review", 144, y + 8);
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.dark);
  doc.text("Monthly", 144, y + 18);

  y += 35;

  // === HEALTH TRENDS (if dashboard data available) ===
  if (dashboardData) {
    if (y > 200) {
      doc.addPage();
      y = 20;
    }

    y = addHeader(doc, "Health Trends Summary", y);

    // Trend indicators
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.gray);

    y = addKeyValue(doc, "Risk Trend", dashboardData.riskTrend || "Stable", y);

    if (healthMetrics) {
      y = addKeyValue(doc, "Blood Sugar", `${healthMetrics.bloodSugar.value} ${healthMetrics.bloodSugar.unit} (${healthMetrics.bloodSugar.status})`, y);
      y = addKeyValue(doc, "Heart Rate", `${healthMetrics.heartRate.value} ${healthMetrics.heartRate.unit} (${healthMetrics.heartRate.status})`, y);
      y = addKeyValue(doc, "Blood Pressure", `${healthMetrics.bloodPressure.value} ${healthMetrics.bloodPressure.unit} (${healthMetrics.bloodPressure.status})`, y);
    }
  }

  // === FOOTER/DISCLAIMER ===
  if (y > 240) {
    doc.addPage();
    y = 20;
  }

  doc.setFillColor(254, 243, 199);
  doc.roundedRect(15, y, 180, 35, 3, 3, "F");

  doc.setFontSize(10);
  doc.setTextColor(...COLORS.warning);
  doc.setFont("helvetica", "bold");
  doc.text("Medical Disclaimer", 20, y + 10);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  const disclaimerText = "This AI assessment is for educational and screening purposes only. It does not constitute medical diagnosis, treatment, or professional medical advice. Please consult with qualified healthcare professionals for proper medical evaluation, diagnosis, and treatment decisions. Do not delay seeking medical care based on these results.";
  const disclaimerLines = doc.splitTextToSize(disclaimerText, 170);
  disclaimerLines.forEach((line: string, index: number) => {
    doc.text(line, 20, y + 17 + (index * 4));
  });

  y += 42;

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.gray);
  doc.text("© 2024 TrackZEN - Empowering preventive healthcare through AI technology", 105, y + 5, { align: "center" });
  doc.text("Developed by: Juluri Bhavani Koushik & Anand Sagar Gurram", 105, y + 10, { align: "center" });

  // Save the document
  const filename = `TrackZEN_Report_${predictionResult.assessmentType}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(filename);

  return filename;
}

// Helper function to get disease description
function getDiseaseDescription(type: string, riskPercentage: number): { name: string; description: string; warning?: string } {
  const riskLevel = riskPercentage > 50 ? "an elevated" : "a moderate";

  switch (type) {
    case "diabetes":
      return {
        name: "Diabetes Mellitus",
        description: `Diabetes Mellitus is a chronic metabolic condition characterized by elevated blood sugar levels due to insufficient insulin production or insulin resistance. Based on your assessment, your risk factors suggest ${riskLevel} likelihood of developing Type 2 Diabetes. Key indicators including glucose levels, BMI, and lifestyle factors have been analyzed to determine your risk profile. ${riskPercentage > 50 ? "Immediate lifestyle modifications are recommended." : "Continue maintaining healthy habits."}`,
        warning: "Early detection and management can significantly reduce complications. Regular monitoring of HbA1c levels and fasting glucose is essential."
      };
    case "hypertension":
      return {
        name: "Hypertension (High Blood Pressure)",
        description: `Hypertension is a common condition where the force of blood against your artery walls is consistently too high. Your assessment indicates ${riskPercentage > 50 ? "elevated cardiovascular strain" : "manageable blood pressure patterns"}. Uncontrolled hypertension can lead to heart disease, stroke, and kidney problems.`,
        warning: "Blood pressure management through diet, exercise, and medication (if prescribed) is crucial for preventing cardiovascular complications."
      };
    case "stroke":
      return {
        name: "Stroke Risk Assessment",
        description: `Stroke risk is determined by analyzing factors that affect blood flow to the brain. Your assessment shows ${riskPercentage > 50 ? "significant risk factors" : "manageable risk factors"} that require attention. Strokes can often be prevented by managing risk factors such as high blood pressure, diabetes, and lifestyle choices.`,
        warning: "Remember FAST - Face drooping, Arm weakness, Speech difficulty, Time to call emergency services."
      };
    default:
      return {
        name: "Health Risk Assessment",
        description: "Your health assessment has been completed. Please consult with a healthcare provider for detailed analysis."
      };
  }
}

// Helper function to get medications
function getMedications(type: string): Medicine[] {
  switch (type) {
    case "diabetes":
      return [
        { name: "Metformin", dosage: "500mg - 1000mg twice daily", frequency: "Twice daily", purpose: "First-line medication for blood sugar control", type: "prescription" },
        { name: "Chromium Picolinate", dosage: "200-400mcg daily", frequency: "Once daily", purpose: "May improve insulin sensitivity", type: "supplement" },
        { name: "Omega-3 Fish Oil", dosage: "1000-2000mg daily", frequency: "Once daily", purpose: "Cardiovascular support for diabetics", type: "otc" },
        { name: "Vitamin D3", dosage: "1000-4000 IU daily", frequency: "Once daily", purpose: "Supports insulin function", type: "supplement" }
      ];
    case "hypertension":
      return [
        { name: "Lisinopril (ACE Inhibitor)", dosage: "10-40mg once daily", frequency: "Once daily", purpose: "First-line treatment for hypertension", type: "prescription" },
        { name: "Amlodipine (CCB)", dosage: "5-10mg once daily", frequency: "Once daily", purpose: "Lowers blood pressure", type: "prescription" },
        { name: "CoQ10 (Coenzyme Q10)", dosage: "100-200mg daily", frequency: "Once daily", purpose: "Natural heart health support", type: "supplement" },
        { name: "Magnesium Glycinate", dosage: "400mg daily", frequency: "Once daily", purpose: "Helps relax blood vessels", type: "supplement" }
      ];
    case "stroke":
      return [
        { name: "Aspirin (Low-dose)", dosage: "81-325mg daily", frequency: "Once daily", purpose: "Blood thinner for stroke prevention", type: "otc" },
        { name: "Clopidogrel (Plavix)", dosage: "75mg once daily", frequency: "Once daily", purpose: "Prevents platelet aggregation", type: "prescription" },
        { name: "Omega-3 Fish Oil", dosage: "2000-4000mg daily", frequency: "Once daily", purpose: "Cardiovascular protection", type: "otc" },
        { name: "Ginkgo Biloba", dosage: "120-240mg daily", frequency: "Once daily", purpose: "Supports brain health", type: "supplement" }
      ];
    default:
      return [];
  }
}

// Dashboard report generation
export function generateDashboardReport(
  dashboardData: DashboardData,
  userProfile?: AssessmentData,
  healthMetrics?: HealthMetrics
) {
  const doc = new jsPDF();
  let y = 20;

  // === HEADER ===
  doc.setFillColor(...COLORS.primary);
  doc.rect(0, 0, 210, 40, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.text("TrackZEN", 15, 18);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Comprehensive Health Dashboard Report", 15, 28);

  doc.setFontSize(9);
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })}`, 15, 36);

  y = 55;

  // === HEALTH SCORE SUMMARY ===
  y = addHeader(doc, "Overall Health Summary", y);

  const healthScore = dashboardData.predictionResult
    ? Math.round(100 - dashboardData.predictionResult.risk_percentage)
    : 85;

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(15, y, 180, 40, 3, 3, "F");

  doc.setFontSize(28);
  doc.setTextColor(...COLORS.primary);
  doc.setFont("helvetica", "bold");
  doc.text(`${healthScore}%`, 35, y + 20);

  doc.setFontSize(12);
  doc.setTextColor(...COLORS.dark);
  doc.text("Overall Health Score", 70, y + 12);

  doc.setFontSize(10);
  doc.setTextColor(...COLORS.gray);
  doc.text(`Risk Category: ${dashboardData.predictionResult?.risk_category || "N/A"}`, 70, y + 22);
  doc.text(`Last Assessment: ${dashboardData.lastAssessment ? new Date(dashboardData.lastAssessment).toLocaleDateString() : "N/A"}`, 70, y + 32);

  y += 50;

  // === VITAL SIGNS ===
  if (healthMetrics) {
    y = addHeader(doc, "Current Vital Signs", y);

    const vitals = [
      { name: "Blood Sugar", value: `${healthMetrics.bloodSugar.value} ${healthMetrics.bloodSugar.unit}`, status: healthMetrics.bloodSugar.status, color: COLORS.danger },
      { name: "Heart Rate", value: `${healthMetrics.heartRate.value} ${healthMetrics.heartRate.unit}`, status: healthMetrics.heartRate.status, color: COLORS.danger },
      { name: "Blood Pressure", value: `${healthMetrics.bloodPressure.value} ${healthMetrics.bloodPressure.unit}`, status: healthMetrics.bloodPressure.status, color: COLORS.secondary }
    ];

    vitals.forEach((vital) => {
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(15, y, 55, 30, 2, 2, "F");

      doc.setFontSize(9);
      doc.setTextColor(...COLORS.gray);
      doc.text(vital.name, 20, y + 10);

      doc.setFontSize(12);
      doc.setTextColor(...COLORS.dark);
      doc.setFont("helvetica", "bold");
      doc.text(vital.value, 20, y + 20);

      doc.setFontSize(8);
      const vitalColor = vital.status === "Normal" ? COLORS.success : COLORS.warning;
      doc.setTextColor(vitalColor[0], vitalColor[1], vitalColor[2]);
      doc.text(vital.status, 20, y + 27);

      y += 35;
    });
  }

  // === HEALTH TRENDS SUMMARY ===
  y = addHeader(doc, "Health Trends Analysis", y);

  const trends = [
    { metric: "Risk Score", trend: "↓ 23% improvement", status: "positive" },
    { metric: "Blood Pressure", trend: "Stable", status: "neutral" },
    { metric: "BMI", trend: "↓ Decreased to normal range", status: "positive" },
    { metric: "Activity Level", trend: "↑ 210% of weekly goal", status: "positive" }
  ];

  trends.forEach((trend) => {
    doc.setFillColor(trend.status === "positive" ? 220 : 254, trend.status === "positive" ? 252 : 243, trend.status === "positive" ? 231 : 199);
    doc.roundedRect(15, y, 180, 12, 2, 2, "F");

    doc.setFontSize(10);
    doc.setTextColor(...COLORS.dark);
    doc.text(trend.metric, 20, y + 8);

    const trendColor = trend.status === "positive" ? COLORS.success : COLORS.warning;
    doc.setTextColor(trendColor[0], trendColor[1], trendColor[2]);
    doc.text(trend.trend, 100, y + 8);

    y += 16;
  });

  // === ACHIEVEMENTS ===
  y += 5;
  if (y > 220) {
    doc.addPage();
    y = 20;
  }

  y = addHeader(doc, "Health Achievements", y);

  const achievements = [
    { title: "Weight Loss Champion", desc: "Lost 8 kg in 6 months", icon: "🏆" },
    { title: "Active Lifestyle", desc: "45 day exercise streak", icon: "💪" },
    { title: "Health Monitor", desc: "Completed all check-ups", icon: "📋" }
  ];

  achievements.forEach((achievement) => {
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(15, y, 180, 18, 2, 2, "F");

    doc.setFontSize(16);
    doc.text(achievement.icon, 20, y + 12);

    doc.setFontSize(10);
    doc.setTextColor(COLORS.dark[0], COLORS.dark[1], COLORS.dark[2]);
    doc.setFont("helvetica", "bold");
    doc.text(achievement.title, 35, y + 8);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(COLORS.gray[0], COLORS.gray[1], COLORS.gray[2]);
    doc.text(achievement.desc, 35, y + 14);

    y += 22;
  });

  // === DISCLAIMER ===
  if (y > 240) {
    doc.addPage();
    y = 20;
  }

  doc.setFillColor(254, 243, 199);
  doc.roundedRect(15, y, 180, 25, 3, 3, "F");

  doc.setFontSize(10);
  doc.setTextColor(...COLORS.warning);
  doc.setFont("helvetica", "bold");
  doc.text("Medical Disclaimer", 20, y + 10);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  const disclaimerText = "This report is for informational purposes only and does not constitute medical advice. Please consult with a healthcare professional for proper medical evaluation.";
  const disclaimerLines = doc.splitTextToSize(disclaimerText, 170);
  disclaimerLines.forEach((line: string, index: number) => {
    doc.text(line, 20, y + 16 + (index * 4));
  });

  y += 32;
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.gray);
  doc.text("© 2024 TrackZEN - Empowering preventive healthcare through AI technology", 105, y + 5, { align: "center" });
  doc.text("Developed by: Juluri Bhavani Koushik & Anand Sagar Gurram", 105, y + 10, { align: "center" });

  // Save
  const filename = `TrackZEN_Dashboard_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(filename);

  return filename;
}