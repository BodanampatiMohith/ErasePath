import os
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sklearn.metrics import f1_score, precision_score, recall_score

from train import load_and_split, make_pipeline

RULES = [
    (r"(^|_)e_?mail(_|$)", "EMAIL"),
    (r"(^|_)(phone|mobile|msisdn|tel|telephone|cell|whatsapp)(_|$)", "PHONE"),
    (r"(^|_)(aadhaar|ssn|passport|username|device_?id|user_?agent|token|api_?key|external_?id|licen[sc]e)(_|$)|(^|_)pan(_?(no|number))?$|(^|_)ip(_?address)?$", "IDENTIFIER"),
    (r"(^|_)(card|iban|ifsc|upi|salary|cvv|swift)(_|$)|account_?(no|number)|(^|_)credit_?limit", "FINANCIAL"),
    (r"(diagnosis|blood_?group|medical|allerg|prescription|(^|_)icd|medication|patient)", "HEALTH"),
    (r"(^|_)(full_?name|first_?name|last_?name|surname|given_?name|display_?name)(_|$)|^name$", "NAME"),
    (r"(^|_)(address|street|line_?[12]|postal|zip|pincode|post_?code|city|locality)(_|$)", "ADDRESS"),
    (r"(date_of_birth|birth|(^|_)dob(_|$)|gender|religion|nationality|marital|biometric|photo)", "OTHER"),
]


def baseline(name: str) -> str:
    for pattern, label in RULES:
        if re.search(pattern, name):
            return label
    return "NON_PII"


def report(tag: str, truth: list[str], predicted: list[str]) -> None:
    metrics = {"average": "macro", "zero_division": 0}
    print(
        f"{tag:10s} precision={precision_score(truth, predicted, **metrics):.3f} "
        f"recall={recall_score(truth, predicted, **metrics):.3f} "
        f"macro-F1={f1_score(truth, predicted, **metrics):.3f}"
    )
    pii_indices = [index for index, label in enumerate(truth) if label != "NON_PII"]
    missed = sum(1 for index in pii_indices if predicted[index] == "NON_PII")
    print(f"{'':10s} PII columns missed (false negatives): {missed}/{len(pii_indices)}")


def main() -> None:
    train_features, test_features, train_labels, test_labels = load_and_split()
    model = make_pipeline().fit(train_features, train_labels)
    truth = list(test_labels)
    report("baseline", truth, [baseline(name) for name in test_features["name"]])
    report("ml", truth, list(model.predict(test_features)))


if __name__ == "__main__":
    main()