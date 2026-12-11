.PHONY: train test serve
train:
	python -m scripts.train
test:
	python -m pytest -q
serve:
	uvicorn app.main:app --host 0.0.0.0 --port 8000
