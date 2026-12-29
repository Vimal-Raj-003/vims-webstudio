#!/usr/bin/env python3
"""Adapter for Indian Government Open Data (data.gov.in / ABDM Healthcare Facilities CSV & JSON)."""
import argparse
import csv
import json
import os


def normalize_gov_row(row: dict, source_tag: str = 'gov_open_data') -> dict:
    name = (row.get('facility_name') or row.get('name') or row.get('Hospital_Name') or row.get('Clinic_Name') or '').strip()
    if len(name) < 2:
        return {}
    lat = row.get('latitude') or row.get('lat') or row.get('Latitude') or 0
    lng = row.get('longitude') or row.get('lng') or row.get('lon') or row.get('Longitude') or 0
    try:
        lat_f = float(lat) if lat else 0.0
        lng_f = float(lng) if lng else 0.0
    except Exception:
        lat_f, lng_f = 0.0, 0.0

    cat = (row.get('facility_type') or row.get('speciality') or row.get('primary_category') or row.get('Discipline') or 'Healthcare Facility').strip()
    address = (row.get('address') or row.get('Address_Original_First_Line') or '').strip()
    district = (row.get('district') or row.get('District') or '').strip()
    state = (row.get('state') or row.get('State') or '').strip()
    pincode = str(row.get('pincode') or row.get('Pincode') or '').strip()
    phone = str(row.get('phone') or row.get('Telephone') or row.get('Mobile_Number') or '').strip()
    website = (row.get('website') or row.get('Website') or '').strip()
    email = (row.get('email') or row.get('Facility_Email') or '').strip()
    rid = str(row.get('id') or row.get('facility_id') or row.get('Sr_No') or abs(hash(f"{name}|{district}|{pincode}"))).strip()

    return {
        'id': f"gov:{rid}",
        'name': name,
        'primary_category': cat,
        'categories': [cat],
        'address': address,
        'area': (row.get('subdistrict') or row.get('area') or '').strip(),
        'city': (row.get('city') or district).strip(),
        'district': district,
        'state': state,
        'pincode': pincode,
        'country': 'IN',
        'lat': lat_f,
        'lng': lng_f,
        'phone': phone,
        'website': website,
        'email': email,
        'sources': [source_tag],
        'confidence_score': 0.92
    }


def ingest_gov_file(input_path: str, out_path: str = '/data/geodata/gov_places.jsonl', source_tag: str = 'gov_open_data') -> list:
    records = []
    if not input_path or not os.path.exists(input_path):
        os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
        open(out_path, 'w', encoding='utf-8').close()
        return records

    ext = os.path.splitext(input_path)[1].lower()
    raw_rows = []
    if ext == '.json':
        with open(input_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            raw_rows = data if isinstance(data, list) else data.get('records', data.get('data', []))
    elif ext == '.jsonl':
        with open(input_path, 'r', encoding='utf-8') as f:
            for line in f:
                if line.strip():
                    raw_rows.append(json.loads(line))
    else:
        with open(input_path, 'r', encoding='utf-8-sig') as f:
            raw_rows = list(csv.DictReader(f))

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, 'w', encoding='utf-8') as out:
        for row in raw_rows:
            norm = normalize_gov_row(row, source_tag)
            if norm:
                records.append(norm)
                out.write(json.dumps(norm, ensure_ascii=False) + '\n')
    return records


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--input', default='', help='Path to CSV / JSON / JSONL from data.gov.in or ABDM HFR')
    ap.add_argument('--out', default='/data/geodata/gov_places.jsonl')
    ap.add_argument('--source', default='gov_open_data')
    args = ap.parse_args()
    recs = ingest_gov_file(args.input, args.out, args.source)
    print(json.dumps({'ok': True, 'source': args.source, 'count': len(recs), 'out': args.out}))
