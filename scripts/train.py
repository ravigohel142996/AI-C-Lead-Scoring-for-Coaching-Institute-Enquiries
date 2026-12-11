"""Generate 2,000 fictional enquiries; train on 70%, evaluate once on 30%."""
import json
import pickle
import time
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, confusion_matrix, brier_score_loss
from app.model import ROOT, FEATURES, CATEGORICAL, NUMERIC


def generate(n=2000, seed=42):
    rng = np.random.default_rng(seed)
    df = pd.DataFrame({
        'course': rng.choice(['JEE', 'NEET', 'Foundation', 'IELTS'], n),
        'source': rng.choice(['Instagram', 'Walk-in', 'Referral', 'Website'], n, p=[.35,.2,.2,.25]),
        'location': rng.choice(['Local', 'Nearby', 'Remote'], n, p=[.55,.3,.15]),
        'response_time_minutes': np.clip(rng.lognormal(3.7, 1.3, n), 1, 1440).round().astype(int),
        'follow_ups': rng.integers(0, 7, n),
        'days_to_start': rng.integers(0, 91, n),
        'fee_details_requested': rng.integers(0, 2, n)})
    # No post-enrolment fields. All features are a snapshot at prioritisation time.
    logit = (.4 + df.source.map({'Instagram':-.6,'Walk-in':.65,'Referral':.9,'Website':.1})
             + df.location.map({'Local':.35,'Nearby':0,'Remote':-.5})
             + df.course.map({'JEE':.1,'NEET':.2,'Foundation':-.15,'IELTS':0})
             - .006*df.response_time_minutes - .17*df.follow_ups - .018*df.days_to_start
             + .7*df.fee_details_requested)
    df['joined'] = rng.binomial(1, 1/(1+np.exp(-logit)))
    df.insert(0, 'enquiry_id', [f'SYN-{i+1:04d}' for i in range(n)])
    return df


def main():
    (ROOT/'artifacts').mkdir(exist_ok=True)
    (ROOT/'data').mkdir(exist_ok=True)
    (ROOT/'reports').mkdir(exist_ok=True)
    df = generate()
    df.to_csv(ROOT/'data/enquiries.csv', index=False)
    train, test = train_test_split(df, test_size=.3, stratify=df.joined, random_state=42)
    pipeline = Pipeline([('features', ColumnTransformer([
        ('categories', OneHotEncoder(handle_unknown='ignore', sparse_output=False), CATEGORICAL),
        ('numbers', StandardScaler(), NUMERIC)])), ('classifier', LogisticRegression(max_iter=1000, random_state=42))])
    cv = cross_val_score(pipeline, train[FEATURES], train.joined, cv=5, scoring='roc_auc')
    pipeline.fit(train[FEATURES], train.joined)
    with (ROOT/'artifacts/model.pkl').open('wb') as f:
        pickle.dump(pipeline, f)
    probabilities = pipeline.predict_proba(test[FEATURES])[:,1]
    predicted = probabilities >= .5
    start = time.perf_counter()
    for _ in range(100):
        pipeline.predict_proba(test[FEATURES].iloc[:1])
    latency = (time.perf_counter()-start)*10
    metrics = {'seed':42, 'dataset_size':len(df), 'train_size':len(train), 'test_size':len(test),
        'threshold':.5, 'accuracy':accuracy_score(test.joined,predicted),
        'precision':precision_score(test.joined,predicted,zero_division=0), 'recall':recall_score(test.joined,predicted,zero_division=0),
        'f1':f1_score(test.joined,predicted), 'roc_auc':roc_auc_score(test.joined,probabilities),
        'brier_score':brier_score_loss(test.joined,probabilities),
        'majority_baseline_accuracy':float(max(test.joined.mean(),1-test.joined.mean())),
        'confusion_matrix_tn_fp_fn_tp':confusion_matrix(test.joined,predicted).ravel().tolist(),
        'train_cv_roc_auc_mean':float(cv.mean()), 'mean_inference_ms':latency,
        'external_api_cost_usd_per_100':0}
    (ROOT/'reports/metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
    test = test.copy()
    test['predicted_probability'] = probabilities
    test['predicted_joined'] = predicted.astype(int)
    test.to_csv(ROOT/'reports/holdout_predictions.csv',index=False)
    # Twenty-four fixed holdout examples, not hand-labelled anecdotes or training rows.
    test.iloc[:24].to_json(ROOT/'reports/evaluation_cases.json',orient='records',indent=2)
    print(json.dumps(metrics,indent=2))

if __name__ == '__main__':
    main()
