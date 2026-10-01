import re

import pandas as pd

SHAPE_COLUMNS = [
    "email_ratio",
    "phone_ratio",
    "ip_ratio",
    "digit_ratio",
    "alpha_ratio",
    "space_ratio",
    "avg_len",
    "distinct_ratio",
]


def normalize(name: str) -> str:
    split_camel_case = re.sub(r"([a-z0-9])([A-Z])", r"\1_\2", name)
    return re.sub(r"[^a-z0-9]+", "_", split_camel_case.lower()).strip("_")


def dtype_family(data_type: str) -> str:
    lowered = data_type.lower()
    if "char" in lowered:
        return "string"
    if "text" in lowered:
        return "text"
    if any(part in lowered for part in ("date", "time")):
        return "datetime"
    if any(part in lowered for part in ("decimal", "float", "double", "numeric")):
        return "decimal"
    if "int" in lowered:
        return "int"
    return "other"


def build_frame(rows: list[dict]) -> pd.DataFrame:
    """Convert column name, SQL type, and shape statistics into model features."""
    records = []
    for row in rows:
        record = {
            "name": normalize(row["column_name"]),
            "dtype": dtype_family(row["data_type"]),
        }
        for column in SHAPE_COLUMNS:
            record[column] = float(row["shape"].get(column, 0.0))
        records.append(record)
    return pd.DataFrame(records, columns=["name", "dtype", *SHAPE_COLUMNS])