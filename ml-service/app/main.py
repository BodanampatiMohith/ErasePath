from pathlib import Path

import joblib
from fastapi import FastAPI
from pydantic import BaseModel

from app.features import build_frame

MODEL_PATH = Path(__file__).parent / "model" / "pii_model.joblib"
model = joblib.load(MODEL_PATH)
app = FastAPI(title="ErasePath PII classifier")


class Shape(BaseModel):
    email_ratio: float = 0
    phone_ratio: float = 0
    ip_ratio: float = 0
    digit_ratio: float = 0
    alpha_ratio: float = 0
    space_ratio: float = 0
    avg_len: float = 0
    distinct_ratio: float = 0


class Column(BaseModel):
    column_name: str
    data_type: str
    shape: Shape


class ClassificationRequest(BaseModel):
    columns: list[Column]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/classify")
def classify(request: ClassificationRequest):
    if not request.columns:
        return {"predictions": []}

    rows = [
        {"column_name": column.column_name, "data_type": column.data_type, "shape": column.shape.model_dump()}
        for column in request.columns
    ]
    probabilities = model.predict_proba(build_frame(rows))
    classes = model.classes_
    predictions = []
    for probability in probabilities:
        index = int(probability.argmax())
        predictions.append({"label": str(classes[index]), "confidence": round(float(probability[index]), 4)})
    return {"predictions": predictions}