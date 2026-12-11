import json
import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.model import ROOT, FEATURES, load_model, predict
from scripts.train import generate

PAYLOAD = dict(course='JEE', source='Referral', location='Local', response_time_minutes=15,
               follow_ups=1, days_to_start=7, fee_details_requested=1)

@pytest.fixture
def client():
    with TestClient(app) as client:
        yield client

def test_dataset():
    a = generate()
    pd.testing.assert_frame_equal(a, generate())
    assert len(a) == 2000
    assert a.enquiry_id.is_unique
    assert set(a.joined) == {0, 1}

def test_score(client):
    result = client.post('/api/score', json=PAYLOAD)
    assert result.status_code == 200
    data = result.json()
    assert 0 <= data['score'] <= 100
    assert len(data['reasons']) == 3
    assert len(set(x['feature'] for x in data['reasons'])) == 3
    assert data['suggested_next_action'] in ['call today','send fee details','follow up in 3 days']

@pytest.mark.parametrize('key,value', [('course','unknown'),('response_time_minutes',-1),
    ('follow_ups',31),('days_to_start',366),('fee_details_requested',2),('joined',1),
    ('response_time_minutes',1.5), ('source','<script>')])
def test_bad_input(client,key,value):
    assert client.post('/api/score',json={**PAYLOAD,key:value}).status_code == 422

def test_missing(client):
    assert client.post('/api/score',json={}).status_code == 422

def test_queue(client):
    rows = client.get('/api/enquiries').json()
    assert len(rows) == 60
    assert [x['score'] for x in rows] == sorted((x['score'] for x in rows), reverse=True)
    assert all('joined' not in x for x in rows)

def test_health_and_home(client):
    assert client.get('/health').json()['status'] == 'ok'
    assert 'EnquiryIQ' in client.get('/').text
    assert client.get('/api/metrics').json()['test_size'] == 600

def test_explanation_is_exact():
    model = load_model()
    frame = pd.DataFrame([PAYLOAD])[FEATURES]
    z = model['features'].transform(frame)[0]
    logit = model['classifier'].intercept_[0] + np.dot(z,model['classifier'].coef_[0])
    assert predict(PAYLOAD)['probability'] == pytest.approx(1/(1+np.exp(-logit)))
    assert predict(PAYLOAD) == predict(PAYLOAD)

def test_eval_cases_are_held_out():
    from sklearn.model_selection import train_test_split
    df = generate()
    train, test = train_test_split(df,test_size=.3,stratify=df.joined,random_state=42)
    cases = json.loads((ROOT/'reports/evaluation_cases.json').read_text())
    assert len(cases) >= 20
    assert {r['enquiry_id'] for r in cases}.issubset(set(test.enquiry_id))
    assert not {r['enquiry_id'] for r in cases}.intersection(set(train.enquiry_id))

def test_action_branches():
    assert predict(PAYLOAD)['suggested_next_action'] == 'call today'
    cold = {**PAYLOAD, 'source':'Instagram','location':'Remote','response_time_minutes':1000,'days_to_start':90,'follow_ups':6}
    assert predict({**cold,'fee_details_requested':0})['suggested_next_action'] == 'send fee details'
    assert predict(cold)['suggested_next_action'] == 'follow up in 3 days'


def test_draft_without_credentials(client, monkeypatch):
    monkeypatch.delenv('ARENA_API_KEY', raising=False)
    monkeypatch.delenv('ARENA_MODEL', raising=False)
    r = client.post('/api/draft', json=PAYLOAD)
    assert r.status_code == 200
    assert r.json()['provider'] == 'local-template'
    assert r.json()['requires_human_review']
    assert client.post('/api/draft', json={}).status_code == 422

@pytest.mark.parametrize('mode', ['success', 'timeout', 'auth', 'malformed', 'oversized'])
def test_arena_draft(client, monkeypatch, mode):
    import app.arena as arena
    monkeypatch.setenv('ARENA_API_KEY', 'test-not-a-real-key')
    monkeypatch.setenv('ARENA_MODEL', 'test-model')
    class FakeClient:
        def __init__(self, **kwargs):
            assert kwargs['follow_redirects'] is False
        async def __aenter__(self):
            return self
        async def __aexit__(self, *args):
            pass
        async def post(self, url, headers, json):
            assert url == arena.URL
            assert 'test-not-a-real-key' in headers['Authorization']
            sent = __import__('json').loads(json['messages'][1]['content'])
            assert set(sent) == {'course','suggested_next_action'}
            if mode == 'timeout':
                raise arena.httpx.ReadTimeout('upstream secret error')
            body = {'choices':[{'message':{'content':'Hello! May we discuss your course enquiry?'}}]}
            if mode == 'malformed': body = {}
            if mode == 'oversized': body['choices'][0]['message']['content'] = 'x'*601
            return arena.httpx.Response(401 if mode=='auth' else 200, json=body, request=arena.httpx.Request('POST',url))
    monkeypatch.setattr(arena.httpx, 'AsyncClient', FakeClient)
    result = client.post('/api/draft',json=PAYLOAD).json()
    assert result['provider'] == ('arena' if mode == 'success' else 'local-template')
    assert 'test-not-a-real-key' not in str(result)
    assert result['requires_human_review']
