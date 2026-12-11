from contextlib import asynccontextmanager
from typing import Literal
import pandas as pd
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from app.model import ROOT, FEATURES, predict, load_model

class Enquiry(BaseModel):
    model_config = ConfigDict(extra='forbid')
    course: Literal['JEE', 'NEET', 'Foundation', 'IELTS']
    source: Literal['Instagram', 'Walk-in', 'Referral', 'Website']
    location: Literal['Local', 'Nearby', 'Remote']
    response_time_minutes: int = Field(ge=0, le=10080, strict=True)
    follow_ups: int = Field(ge=0, le=30, strict=True)
    days_to_start: int = Field(ge=0, le=365, strict=True)
    fee_details_requested: Literal[0, 1]

@asynccontextmanager
async def lifespan(app):
    load_model()
    yield

app = FastAPI(title='EnquiryIQ · Lead Scoring', version='1.0.0', lifespan=lifespan)
app.mount('/static', StaticFiles(directory=ROOT/'app/static'), name='static')

@app.get('/', include_in_schema=False)
def home():
    return FileResponse(ROOT/'app/static/index.html')

@app.get('/health')
def health():
    load_model()
    return {'status':'ok', 'model':'logistic-v1'}

@app.post('/api/score')
def score(enquiry: Enquiry):
    return predict(enquiry.model_dump())

@app.get('/api/enquiries')
def enquiries():
    # Demo data only; intentionally omit outcomes so staff cannot use them as inputs.
    rows = pd.read_csv(ROOT/'data/enquiries.csv').head(60)
    results = []
    for _, row in rows.iterrows():
        payload = row[FEATURES].to_dict()
        results.append({'id':row.enquiry_id, **payload, **predict(payload)})
    return sorted(results, key=lambda row: row['score'], reverse=True)

@app.get('/api/metrics')
def metrics():
    import json
    return json.loads((ROOT/'reports/metrics.json').read_text())

@app.post('/api/draft')
async def draft_message(enquiry: Enquiry):
    """Optional billed generation, explicitly requested by the user. Never sends messages."""
    from app.arena import draft
    payload = enquiry.model_dump()
    result = predict(payload)
    return {**await draft(payload, result), 'requires_human_review': True}
