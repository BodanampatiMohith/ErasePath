import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from app.features import SHAPE_COLUMNS, build_frame

DATASET_PATH = Path("training/dataset.csv")
MODEL_PATH = Path("app/model/pii_model.joblib")


def load_and_split():
    dataset = pd.read_csv(DATASET_PATH)
    rows = [
        {"column_name": row.column_name, "data_type": row.data_type, "shape": {column: getattr(row, column) for column in SHAPE_COLUMNS}}
        for row in dataset.itertuples()
    ]
    features, labels, groups = build_frame(rows), dataset["label"], dataset["group"]
    splitter = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=42)
    train_indices, test_indices = next(splitter.split(features, labels, groups))
    return features.iloc[train_indices], features.iloc[test_indices], labels.iloc[train_indices], labels.iloc[test_indices]


def make_pipeline() -> Pipeline:
    preprocessor = ColumnTransformer([
        ("name", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4)), "name"),
        ("dtype", OneHotEncoder(handle_unknown="ignore"), ["dtype"]),
        ("shape", "passthrough", SHAPE_COLUMNS),
    ])
    classifier = RandomForestClassifier(n_estimators=300, class_weight="balanced", random_state=42, n_jobs=-1)
    return Pipeline([("pre", preprocessor), ("clf", classifier)])


def main() -> None:
    train_features, test_features, train_labels, test_labels = load_and_split()
    evaluation_model = make_pipeline().fit(train_features, train_labels)
    predictions = evaluation_model.predict(test_features)
    print(classification_report(test_labels, predictions, zero_division=0))
    labels = sorted(set(test_labels) | set(predictions))
    print(labels)
    print(confusion_matrix(test_labels, predictions, labels=labels))

    dataset = pd.read_csv(DATASET_PATH)
    rows = [
        {"column_name": row.column_name, "data_type": row.data_type, "shape": {column: getattr(row, column) for column in SHAPE_COLUMNS}}
        for row in dataset.itertuples()
    ]
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(make_pipeline().fit(build_frame(rows), dataset["label"]), MODEL_PATH)
    print(f"saved {MODEL_PATH}")


if __name__ == "__main__":
    main()