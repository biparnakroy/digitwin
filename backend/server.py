from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import numpy as np
from scipy import stats

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Pydantic Models for Simulations
class NullHypothesisRequest(BaseModel):
    num_simulations: int = Field(default=1000, ge=100, le=10000)
    sample_size: int = Field(default=30, ge=10, le=1000)
    alpha: float = Field(default=0.05, ge=0.01, le=0.2)

class NullHypothesisResponse(BaseModel):
    p_values: List[float]
    significant_count: int
    significant_percentage: float

class FalsePositiveRateResponse(BaseModel):
    sample_sizes: List[int]
    false_positive_rates: List[float]

class PowerAnalysisRequest(BaseModel):
    effect_size: float = Field(default=2.0, ge=0, le=10)
    alpha: float = Field(default=0.05, ge=0.01, le=0.2)
    num_simulations: int = Field(default=1000, ge=100, le=5000)

class PowerAnalysisResponse(BaseModel):
    sample_sizes: List[int]
    power_rates: List[float]

class BayesianComparisonRequest(BaseModel):
    control_visitors: int = Field(ge=0)
    control_conversions: int = Field(ge=0)
    treatment_visitors: int = Field(ge=0)
    treatment_conversions: int = Field(ge=0)

class BayesianComparisonResponse(BaseModel):
    p_value: float
    bayesian_probability: float
    control_rate: float
    treatment_rate: float
    control_posterior_alpha: float
    control_posterior_beta: float
    treatment_posterior_alpha: float
    treatment_posterior_beta: float

# Simulation Endpoints
@api_router.post("/simulate/null-hypothesis", response_model=NullHypothesisResponse)
async def simulate_null_hypothesis(request: NullHypothesisRequest):
    """
    Simulate t-tests under true null hypothesis (no real effect).
    Both groups drawn from identical normal distribution.
    """
    p_values = []
    
    for _ in range(request.num_simulations):
        # Generate two groups from IDENTICAL distribution
        group_a = np.random.normal(50, 10, request.sample_size)
        group_b = np.random.normal(50, 10, request.sample_size)
        
        # Perform two-sample t-test
        _, p_value = stats.ttest_ind(group_a, group_b)
        p_values.append(float(p_value))
    
    significant_count = sum(1 for p in p_values if p < request.alpha)
    significant_percentage = (significant_count / request.num_simulations) * 100
    
    return NullHypothesisResponse(
        p_values=p_values,
        significant_count=significant_count,
        significant_percentage=round(significant_percentage, 2)
    )

@api_router.post("/simulate/false-positive-rate", response_model=FalsePositiveRateResponse)
async def simulate_false_positive_rate(request: NullHypothesisRequest):
    """
    Sweep across sample sizes to show false positive rate stays constant at alpha.
    """
    sample_sizes = [10, 30, 50, 100, 250, 500, 1000, 2000]
    false_positive_rates = []
    
    for sample_size in sample_sizes:
        p_values = []
        for _ in range(request.num_simulations):
            group_a = np.random.normal(50, 10, sample_size)
            group_b = np.random.normal(50, 10, sample_size)
            _, p_value = stats.ttest_ind(group_a, group_b)
            p_values.append(p_value)
        
        fpr = sum(1 for p in p_values if p < request.alpha) / request.num_simulations
        false_positive_rates.append(round(fpr * 100, 2))
    
    return FalsePositiveRateResponse(
        sample_sizes=sample_sizes,
        false_positive_rates=false_positive_rates
    )

@api_router.post("/simulate/power-analysis", response_model=PowerAnalysisResponse)
async def simulate_power_analysis(request: PowerAnalysisRequest):
    """
    Show how even tiny effects become 'significant' with large enough sample size.
    """
    # Log scale sample sizes from 10 to 20000
    sample_sizes = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]
    power_rates = []
    
    for sample_size in sample_sizes:
        p_values = []
        for _ in range(request.num_simulations):
            # Control group: mean=50
            # Treatment group: mean=50+effect_size (tiny shift)
            group_a = np.random.normal(50, 10, sample_size)
            group_b = np.random.normal(50 + request.effect_size, 10, sample_size)
            _, p_value = stats.ttest_ind(group_a, group_b)
            p_values.append(p_value)
        
        power = sum(1 for p in p_values if p < request.alpha) / request.num_simulations
        power_rates.append(round(power * 100, 2))
    
    return PowerAnalysisResponse(
        sample_sizes=sample_sizes,
        power_rates=power_rates
    )

@api_router.post("/simulate/bayesian-comparison", response_model=BayesianComparisonResponse)
async def bayesian_comparison(request: BayesianComparisonRequest):
    """
    Compare frequentist p-value with Bayesian posterior probability.
    """
    # Calculate conversion rates
    control_rate = request.control_conversions / request.control_visitors if request.control_visitors > 0 else 0
    treatment_rate = request.treatment_conversions / request.treatment_visitors if request.treatment_visitors > 0 else 0
    
    # Frequentist two-proportion z-test
    pooled_rate = (request.control_conversions + request.treatment_conversions) / \
                  (request.control_visitors + request.treatment_visitors)
    
    se = np.sqrt(pooled_rate * (1 - pooled_rate) * 
                 (1/request.control_visitors + 1/request.treatment_visitors))
    
    if se > 0:
        z_score = (treatment_rate - control_rate) / se
        p_value = float(1 - stats.norm.cdf(abs(z_score)))
    else:
        p_value = 1.0
    
    # Bayesian Beta-Binomial with Beta(1,1) prior
    # Posterior: Beta(alpha + conversions, beta + non_conversions)
    control_alpha = 1 + request.control_conversions
    control_beta = 1 + (request.control_visitors - request.control_conversions)
    treatment_alpha = 1 + request.treatment_conversions
    treatment_beta = 1 + (request.treatment_visitors - request.treatment_conversions)
    
    # Monte Carlo sampling to compute P(treatment > control)
    num_samples = 200000
    control_samples = np.random.beta(control_alpha, control_beta, num_samples)
    treatment_samples = np.random.beta(treatment_alpha, treatment_beta, num_samples)
    
    bayesian_probability = float(np.mean(treatment_samples > control_samples))
    
    return BayesianComparisonResponse(
        p_value=round(p_value, 4),
        bayesian_probability=round(bayesian_probability, 4),
        control_rate=round(control_rate, 4),
        treatment_rate=round(treatment_rate, 4),
        control_posterior_alpha=control_alpha,
        control_posterior_beta=control_beta,
        treatment_posterior_alpha=treatment_alpha,
        treatment_posterior_beta=treatment_beta
    )

@api_router.get("/")
async def root():
    return {"message": "The p-value Trap API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()