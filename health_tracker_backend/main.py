import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import pickle
import os
from typing import List, Optional, Dict, Any
import numpy as np

# Initialize the FastAPI app
app = FastAPI(
    title="TrackZEN Health Advisor API",
    description="AI-powered health risk assessment API for diabetes, hypertension, and stroke prediction."
)

# Load the models and label encoders once when the application starts
models = {}
mlbs = {}
trained_columns = None

def load_models():
    """Loads all trained models and MultiLabelBinarizer objects from pickle files."""
    global trained_columns
    try:
        # Load preventive care models
        models['vaccines'] = pickle.load(open("./pickles/vaccines_model.pkl", "rb"))
        mlbs['vaccines'] = pickle.load(open("./pickles/vaccines_mlb.pkl", "rb"))
        
        models['screenings'] = pickle.load(open("./pickles/screenings_model.pkl", "rb"))
        mlbs['screenings'] = pickle.load(open("./pickles/screenings_mlb.pkl", "rb"))
        
        models['recommendations'] = pickle.load(open("./pickles/recommendations_model.pkl", "rb"))
        mlbs['recommendations'] = pickle.load(open("./pickles/recommendations_mlb.pkl", "rb"))
        
        # Load the original data to get the correct column order for one-hot encoding
        df_train = pd.read_csv("./datasets/pcd.csv")
        df_train = df_train.drop('input_text', axis=1)
        trained_columns = pd.get_dummies(df_train[['age', 'gender', 'lifestyle', 'family_history']],
                                         columns=['gender', 'lifestyle', 'family_history'], drop_first=True).columns.tolist()

    except FileNotFoundError as e:
        print(f"Warning: Could not load model files: {e}")
        trained_columns = None

# Run the model loading function on startup
load_models()

# Pydantic models for different assessment types
class DiabetesInput(BaseModel):
    Pregnancies: int = 0
    Glucose: int = 0
    BloodPressure: int = 0
    SkinThickness: int = 0
    Insulin: int = 0
    BMI: float = 0.0
    DiabetesPedigreeFunction: float = 0.0
    Age: int = 0

class HypertensionInput(BaseModel):
    Age: int = 0
    Salt_Intake: float = 0.0
    Stress_Score: int = 0
    BP_History: int = 0
    Sleep_Duration: float = 0.0
    BMI: float = 0.0
    Family_History: int = 0
    Smoking_Status_Smoker: bool = False

class StrokeInput(BaseModel):
    male: int = 0
    age: int = 0
    education: float = 0.0
    currentSmoker: int = 0
    cigsPerDay: float = 0.0
    BPMeds: float = 0.0
    prevalentStroke: int = 0
    prevalentHyp: int = 0
    diabetes: int = 0
    totChol: float = 0.0
    sysBP: float = 0.0
    diaBP: float = 0.0
    BMI: float = 0.0
    heartRate: float = 0.0
    glucose: float = 0.0

class HealthAdvisorInput(BaseModel):
    age: int
    gender: str
    lifestyle: str
    family_history: str

class PredictionRequest(BaseModel):
    assessment: str
    data: Optional[Dict[str, Any]] = None

class PredictionResponse(BaseModel):
    risk_percentage: float
    risk_category: str
    confidence_score: float
    key_factors: List[str]
    recommendations: List[str]
    vaccines: Optional[List[str]] = None
    screenings: Optional[List[str]] = None

def categorize_risk(probability: float) -> str:
    """Categorize risk based on probability."""
    if probability >= 0.75:
        return "High Risk"
    elif probability >= 0.4:
        return "Moderate Risk"
    return "Low Risk"

def get_diabetes_key_factors(data: dict) -> List[str]:
    """Generate key factors for diabetes risk."""
    factors = []
    if data.get('Glucose', 0) > 140:
        factors.append("High fasting glucose levels")
    if data.get('BMI', 0) > 30:
        factors.append("Elevated BMI indicating obesity")
    if data.get('Age', 0) > 45:
        factors.append("Age above 45 years")
    if data.get('BloodPressure', 0) > 90:
        factors.append("Elevated blood pressure")
    if data.get('DiabetesPedigreeFunction', 0) > 0.5:
        factors.append("Family history of diabetes")
    if data.get('Pregnancies', 0) > 4:
        factors.append("History of gestational diabetes risk")
    if not factors:
        factors.append("General metabolic health indicators")
    return factors

def get_hypertension_key_factors(data: dict) -> List[str]:
    """Generate key factors for hypertension risk."""
    factors = []
    if data.get('BMI', 0) > 30:
        factors.append("High BMI contributing to cardiovascular strain")
    if data.get('Stress_Score', 0) > 7:
        factors.append("Elevated stress levels")
    if data.get('Salt_Intake', 0) > 5:
        factors.append("High sodium intake")
    if data.get('Family_History', 0) == 1:
        factors.append("Family history of hypertension")
    if data.get('Smoking_Status_Smoker', False):
        factors.append("Active smoking status")
    if data.get('Sleep_Duration', 0) < 6:
        factors.append("Insufficient sleep duration")
    if not factors:
        factors.append("General cardiovascular health indicators")
    return factors

def get_stroke_key_factors(data: dict) -> List[str]:
    """Generate key factors for stroke risk."""
    factors = []
    if data.get('sysBP', 0) > 140 or data.get('diaBP', 0) > 90:
        factors.append("Elevated blood pressure")
    if data.get('totChol', 0) > 240:
        factors.append("High cholesterol levels")
    if data.get('glucose', 0) > 126:
        factors.append("Elevated blood glucose")
    if data.get('prevalentStroke', 0) == 1:
        factors.append("Previous stroke history")
    if data.get('prevalentHyp', 0) == 1:
        factors.append("Existing hypertension")
    if data.get('currentSmoker', 0) == 1:
        factors.append("Current smoking status")
    if data.get('Age', 0) > 65:
        factors.append("Age above 65 years")
    if not factors:
        factors.append("General cardiovascular risk indicators")
    return factors

def get_recommendations(assessment_type: str, risk_level: str) -> List[str]:
    """Generate recommendations based on assessment type and risk level."""
    base_recommendations = {
        "diabetes": [
            "Monitor blood glucose levels regularly",
            "Follow a balanced diet low in refined sugars",
            "Engage in regular physical activity (150 min/week)",
            "Maintain a healthy weight",
            "Get regular HbA1c testing"
        ],
        "hypertension": [
            "Monitor blood pressure regularly",
            "Reduce sodium intake to less than 2300mg/day",
            "Exercise regularly (150 min moderate activity/week)",
            "Manage stress through relaxation techniques",
            "Limit alcohol consumption"
        ],
        "stroke": [
            "Control blood pressure through medication if prescribed",
            "Quit smoking if currently smoking",
            "Maintain healthy cholesterol levels",
            "Stay physically active",
            "Follow a heart-healthy diet"
        ]
    }
    
    recommendations = base_recommendations.get(assessment_type, [])
    
    if risk_level == "High Risk":
        recommendations.insert(0, "⚠️ Consult a healthcare provider immediately for comprehensive evaluation")
    elif risk_level == "Moderate Risk":
        recommendations.insert(0, "Schedule a check-up with your doctor within the next month")
    
    return recommendations

def calculate_diabetes_risk(data: dict) -> tuple:
    """Calculate diabetes risk using clinical scoring."""
    risk_score = 0
    
    # Glucose contribution (highest weight)
    glucose = data.get('Glucose', 0)
    if glucose > 200:
        risk_score += 35
    elif glucose > 140:
        risk_score += 25
    elif glucose > 100:
        risk_score += 10
    
    # BMI contribution
    bmi = data.get('BMI', 0)
    if bmi > 35:
        risk_score += 25
    elif bmi > 30:
        risk_score += 15
    elif bmi > 25:
        risk_score += 5
    
    # Age contribution
    age = data.get('Age', 0)
    if age > 65:
        risk_score += 15
    elif age > 45:
        risk_score += 10
    elif age > 35:
        risk_score += 5
    
    # Family history contribution
    dpf = data.get('DiabetesPedigreeFunction', 0)
    if dpf > 1.0:
        risk_score += 15
    elif dpf > 0.5:
        risk_score += 8
    
    # Blood pressure contribution
    bp = data.get('BloodPressure', 0)
    if bp > 90:
        risk_score += 5
    
    # Cap at 100
    risk_percentage = min(risk_score, 100)
    confidence = 0.85 + (risk_score / 1000)  # Confidence based on risk factors
    
    return risk_percentage, confidence

def calculate_hypertension_risk(data: dict) -> tuple:
    """Calculate hypertension risk using clinical scoring."""
    risk_score = 0
    
    # BMI contribution
    bmi = data.get('BMI', 0)
    if bmi > 35:
        risk_score += 25
    elif bmi > 30:
        risk_score += 18
    elif bmi > 25:
        risk_score += 8
    
    # Stress contribution
    stress = data.get('Stress_Score', 0)
    if stress > 8:
        risk_score += 20
    elif stress > 6:
        risk_score += 12
    elif stress > 4:
        risk_score += 5
    
    # Salt intake contribution
    salt = data.get('Salt_Intake', 0)
    if salt > 6:
        risk_score += 15
    elif salt > 4:
        risk_score += 8
    
    # Family history
    if data.get('Family_History', 0) == 1:
        risk_score += 12
    
    # Smoking contribution
    if data.get('Smoking_Status_Smoker', False):
        risk_score += 10
    
    # Sleep contribution
    sleep = data.get('Sleep_Duration', 0)
    if sleep < 5:
        risk_score += 10
    elif sleep < 6:
        risk_score += 5
    
    # Age contribution
    age = data.get('Age', 0)
    if age > 60:
        risk_score += 10
    elif age > 45:
        risk_score += 5
    
    risk_percentage = min(risk_score, 100)
    confidence = 0.82 + (risk_score / 1000)
    
    return risk_percentage, confidence

def calculate_stroke_risk(data: dict) -> tuple:
    """Calculate stroke risk using clinical scoring (based on Framingham)."""
    risk_score = 0
    
    # Blood pressure (most significant)
    sys_bp = data.get('sysBP', 0)
    dia_bp = data.get('diaBP', 0)
    if sys_bp > 160 or dia_bp > 100:
        risk_score += 30
    elif sys_bp > 140 or dia_bp > 90:
        risk_score += 18
    elif sys_bp > 130 or dia_bp > 85:
        risk_score += 8
    
    # Age contribution
    age = data.get('age', 0)
    if age > 75:
        risk_score += 25
    elif age > 65:
        risk_score += 18
    elif age > 55:
        risk_score += 10
    elif age > 45:
        risk_score += 5
    
    # Previous stroke (very high risk)
    if data.get('prevalentStroke', 0) == 1:
        risk_score += 35
    
    # Hypertension history
    if data.get('prevalentHyp', 0) == 1:
        risk_score += 12
    
    # Diabetes
    if data.get('diabetes', 0) == 1:
        risk_score += 10
    
    # Smoking
    if data.get('currentSmoker', 0) == 1:
        risk_score += 10
    
    # Cholesterol
    chol = data.get('totChol', 0)
    if chol > 280:
        risk_score += 12
    elif chol > 240:
        risk_score += 6
    
    # Glucose
    glucose = data.get('glucose', 0)
    if glucose > 150:
        risk_score += 8
    elif glucose > 126:
        risk_score += 4
    
    risk_percentage = min(risk_score, 100)
    confidence = 0.88 + (risk_score / 1000)
    
    return risk_percentage, confidence

@app.get("/")
def read_root():
    """Home endpoint to check if the API is running."""
    return {"message": "TrackZEN Health Advisor API is running successfully!", "version": "2.0"}

@app.post("/predict")
async def predict(request: PredictionRequest):
    """
    Unified prediction endpoint for all assessment types.
    Supports: diabetes, hypertension, stroke
    """
    assessment_type = request.assessment
    data = request.data or {}
    
    # Convert string keys to proper case for the models
    normalized_data = {}
    for key, value in data.items():
        normalized_data[key] = value
    
    if assessment_type == "diabetes":
        risk_percentage, confidence = calculate_diabetes_risk(normalized_data)
        key_factors = get_diabetes_key_factors(normalized_data)
        risk_category = categorize_risk(risk_percentage / 100)
        recommendations = get_recommendations("diabetes", risk_category)
        
    elif assessment_type == "hypertension":
        risk_percentage, confidence = calculate_hypertension_risk(normalized_data)
        key_factors = get_hypertension_key_factors(normalized_data)
        risk_category = categorize_risk(risk_percentage / 100)
        recommendations = get_recommendations("hypertension", risk_category)
        
    elif assessment_type == "stroke":
        risk_percentage, confidence = calculate_stroke_risk(normalized_data)
        key_factors = get_stroke_key_factors(normalized_data)
        risk_category = categorize_risk(risk_percentage / 100)
        recommendations = get_recommendations("stroke", risk_category)
        
    else:
        raise HTTPException(status_code=400, detail=f"Unknown assessment type: {assessment_type}")
    
    response = {
        "risk_percentage": risk_percentage,
        "risk_category": risk_category,
        "confidence_score": confidence,
        "key_factors": key_factors,
        "recommendations": recommendations
    }
    
    return response

@app.post("/predict/health-advisor", response_model=PredictionResponse)
async def predict_health_advisor(input_data: HealthAdvisorInput):
    """
    Original health advisor endpoint for preventive care recommendations.
    """
    if trained_columns is None:
        raise HTTPException(status_code=500, detail="Models not loaded properly")
    
    processed_input = preprocess_input(input_data)
    
    # Make predictions and inverse transform the results
    vaccines_pred_encoded = models['vaccines'].predict(processed_input)
    vaccines_labels = mlbs['vaccines'].inverse_transform(vaccines_pred_encoded)
    
    screenings_pred_encoded = models['screenings'].predict(processed_input)
    screenings_labels = mlbs['screenings'].inverse_transform(screenings_pred_encoded)
    
    recommendations_pred_encoded = models['recommendations'].predict(processed_input)
    recommendations_labels = mlbs['recommendations'].inverse_transform(recommendations_pred_encoded)
    
    return PredictionResponse(
        risk_percentage=0,
        risk_category="Preventive Care",
        confidence_score=0.9,
        key_factors=["Based on your profile"],
        recommendations=list(recommendations_labels[0]),
        vaccines=list(vaccines_labels[0]),
        screenings=list(screenings_labels[0])
    )

def preprocess_input(input_data: HealthAdvisorInput):
    """Preprocesses a single input request into a format for the models."""
    input_df = pd.DataFrame([input_data.dict()])
    input_dummies = pd.get_dummies(input_df, columns=['gender', 'lifestyle', 'family_history'], drop_first=True)
    
    # Reindex the input DataFrame to match the training data columns, filling missing ones with 0
    aligned_input = input_dummies.reindex(columns=trained_columns, fill_value=0)
    
    return aligned_input

@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "models_loaded": trained_columns is not None}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", 8000)), reload=True)