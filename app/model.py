"""Shared feature contract, reproducible model loading and exact log-odds explanations."""
from pathlib import Path
import pickle
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
CATEGORICAL = ['course', 'source', 'location']
NUMERIC = ['response_time_minutes', 'follow_ups', 'days_to_start', 'fee_details_requested']
FEATURES = CATEGORICAL + NUMERIC
_model = None

def load_model():
    global _model
    if _model is None:
        path = ROOT / 'artifacts/model.pkl'
        if not path.exists():
            raise RuntimeError('Model missing. Run python -m scripts.train first.')
        # Load only this locally generated artifact; never accept user pickle uploads.
        with path.open('rb') as f:
            _model = pickle.load(f)
    return _model

def predict(enquiry):
    model = load_model()
    frame = pd.DataFrame([enquiry])[FEATURES]
    probability = float(model.predict_proba(frame)[0, 1])
    transformed = model['features'].transform(frame)[0]
    coefficients = model['classifier'].coef_[0]
    contributions = np.asarray(transformed).ravel() * coefficients
    encoder = model['features'].named_transformers_['categories']
    grouped = []
    offset = 0
    for name, categories in zip(CATEGORICAL, encoder.categories_):
        width = len(categories)
        grouped.append((name, float(contributions[offset:offset+width].sum())))
        offset += width
    grouped.extend((name, float(contributions[offset+i])) for i, name in enumerate(NUMERIC))
    labels = {'course':'Course', 'source':'Enquiry source', 'location':'Location',
              'response_time_minutes':'First-response time (minutes)', 'follow_ups':'Follow-ups so far',
              'days_to_start':'Days until intended start', 'fee_details_requested':'Fee details requested'}
    reasons = []
    for name, impact in sorted(grouped, key=lambda x: abs(x[1]), reverse=True)[:3]:
        value = enquiry[name]
        reasons.append({'feature': name, 'value': value, 'direction': 'increases' if impact >= 0 else 'decreases',
                        'log_odds_contribution': round(impact, 4),
                        'text': f'{labels[name]}: {value} — {"raises" if impact >= 0 else "lowers"} the model score.'})
    score = round(probability * 100, 1)
    action = 'call today' if probability >= .65 else ('send fee details' if not enquiry['fee_details_requested'] else 'follow up in 3 days')
    return {'score': score, 'probability': probability, 'reasons': reasons, 'suggested_next_action': action,
            'priority': 'High' if probability >= .65 else ('Medium' if probability >= .35 else 'Low'),
            'model_version': 'logistic-v1', 'warning': 'Synthetic-data model; not validated for real admissions decisions.'}
