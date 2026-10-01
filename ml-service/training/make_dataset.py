import csv
import random

random.seed(42)


def sample_range(low: float, high: float) -> float:
    return round(random.uniform(low, high), 3)


def shape(
    email=(0, 0.05), phone=(0, 0.05), ip=(0, 0.02), digit=(0, 1),
    alpha=(0, 1), space=(0, 0.2), avg=(3, 30), distinct=(0, 1),
):
    return {
        "email_ratio": sample_range(*email),
        "phone_ratio": sample_range(*phone),
        "ip_ratio": sample_range(*ip),
        "digit_ratio": sample_range(*digit),
        "alpha_ratio": sample_range(*alpha),
        "space_ratio": sample_range(*space),
        "avg_len": sample_range(*avg),
        "distinct_ratio": sample_range(*distinct),
    }


SPEC = {
    "EMAIL": ("email email_address mail e_mail contact_email login_email work_email".split(), ["varchar", "text"], lambda: shape(email=(0.9, 1), digit=(0, 0.12), alpha=(0.6, 0.85), avg=(14, 30), distinct=(0.6, 1))),
    "PHONE": ("phone mobile phone_number contact_no msisdn cell telephone whatsapp_number".split(), ["varchar", "bigint"], lambda: shape(phone=(0.9, 1), digit=(0.8, 0.95), alpha=(0, 0.02), avg=(10, 15), distinct=(0.6, 1))),
    "NAME": ("full_name first_name last_name name surname given_name display_name cardholder_name".split(), ["varchar"], lambda: shape(alpha=(0.85, 0.97), digit=(0, 0.01), space=(0, 0.12), avg=(5, 20), distinct=(0.2, 1))),
    "ADDRESS": ("address address_line street street_address city postal_code zip pincode state_province locality".split(), ["varchar"], lambda: random.choice([shape(alpha=(0.65, 0.8), digit=(0.05, 0.2), space=(0.12, 0.2), avg=(15, 40)), shape(alpha=(0.85, 0.97), space=(0, 0.08), avg=(4, 14)), shape(digit=(0.8, 1), alpha=(0, 0.1), avg=(5, 8), distinct=(0.05, 0.6))])),
    "IDENTIFIER": ("external_id aadhaar pan_number ssn passport_number ip_address username device_id user_agent session_token token_hash api_key driver_license".split(), ["varchar", "char"], lambda: random.choice([shape(ip=(0.9, 1), digit=(0.6, 0.8), avg=(8, 15)), shape(alpha=(0.4, 0.7), digit=(0.3, 0.6), avg=(8, 64), distinct=(0.8, 1)), shape(alpha=(0.6, 0.8), space=(0.1, 0.2), avg=(40, 120), distinct=(0.3, 1))])),
    "FINANCIAL": ("card_number card_last4 iban account_number bank_account ifsc upi_id salary credit_limit".split(), ["varchar", "char", "decimal", "int"], lambda: shape(digit=(0.7, 1), alpha=(0, 0.3), avg=(4, 22), distinct=(0.1, 1))),
    "HEALTH": ("diagnosis blood_group medical_history allergy prescription icd_code medication patient_notes".split(), ["varchar", "text"], lambda: shape(alpha=(0.7, 0.95), space=(0, 0.2), avg=(3, 80), distinct=(0.02, 0.8))),
    "OTHER": ("date_of_birth dob birth_date gender religion nationality marital_status photo_url message_body free_text comments notes feedback".split(), ["varchar", "text", "date"], lambda: random.choice([shape(digit=(0.7, 0.85), alpha=(0, 0.01), avg=(10, 10), distinct=(0.2, 1)), shape(alpha=(0.9, 1), avg=(4, 10), distinct=(0, 0.02)), shape(alpha=(0.7, 0.85), space=(0.14, 0.2), avg=(60, 300), distinct=(0.8, 1))])),
    "NON_PII": ("id user_id order_id product_id invoice_number created_at updated_at deleted_at status amount total price quantity qty sku event_type currency country subject version is_active category".split(), ["int", "bigint", "varchar", "decimal", "datetime", "timestamp", "tinyint"], lambda: random.choice([shape(digit=(0.95, 1), alpha=(0, 0.01), avg=(1, 7), distinct=(0.5, 1)), shape(alpha=(0.85, 1), avg=(3, 12), distinct=(0, 0.03)), shape(digit=(0.75, 0.85), alpha=(0, 0.01), avg=(19, 19), distinct=(0.3, 1)), shape(digit=(0.8, 0.95), alpha=(0, 0.05), avg=(3, 9), distinct=(0.1, 0.9)), shape(alpha=(0.5, 0.8), digit=(0.1, 0.4), avg=(6, 14), distinct=(0.3, 1))])),
}

PREFIXES = ["", "user_", "customer_", "billing_", "shipping_", "contact_", "primary_", "emp_"]


def camel_case(value: str) -> str:
    parts = value.split("_")
    return parts[0] + "".join(part.title() for part in parts[1:])


def main() -> None:
    rows = []
    for label, (base_names, data_types, make_shape) in SPEC.items():
        for base_name in base_names:
            for prefix in PREFIXES:
                if prefix and base_name.startswith(prefix):
                    continue
                snake_name = prefix + base_name
                for column_name in {snake_name, camel_case(snake_name)}:
                    rows.append({
                        "column_name": column_name,
                        "data_type": random.choice(data_types),
                        **make_shape(),
                        "label": label,
                        "group": base_name,
                    })

    random.shuffle(rows)
    with open("training/dataset.csv", "w", newline="", encoding="utf-8") as dataset_file:
        writer = csv.DictWriter(dataset_file, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    print(f"wrote {len(rows)} rows")


if __name__ == "__main__":
    main()