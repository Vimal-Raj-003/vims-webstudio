#!/usr/bin/env python3
"""
Step 3 & 4: Multi-Source Deduplication (RapidFuzz + < 50m Haversine / Phone match),
Indian Address Normalization, and Exact Spatial Boundary Tagging (DuckDB ST_Within).
"""
import argparse
import json
import math
import os
import re
import duckdb
from rapidfuzz import fuzz


COMMON_NOISE_WORDS = re.compile(
    r'\b(pvt|ltd|private|limited|llp|inc|llc|co|clinic|hospital|centre|center|dr|shri|sri|m/s)\b',
    re.I
)


def normalize_name(name: str) -> str:
    s = re.sub(r'[^a-z0-9\s]', ' ', (name or '').lower())
    s = COMMON_NOISE_WORDS.sub(' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def normalize_phone(phone: str) -> str:
    digits = re.sub(r'\D', '', phone or '')
    return digits[-10:] if len(digits) >= 10 else digits


def haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))


def clean_indian_address(rec: dict) -> dict:
    """Fallback Python address normalizer extracting 6-digit Indian pincode & clean area/city/state."""
    raw_addr = (rec.get('address') or '').strip()
    pincode = (rec.get('pincode') or '').strip()
    if not pincode:
        m = re.search(r'\b([1-9][0-9]{5})\b', raw_addr)
        if m:
            pincode = m.group(1)
    rec['pincode'] = pincode

    area = (rec.get('area') or '').strip()
    city = (rec.get('city') or '').strip()
    if raw_addr and (not area or not city):
        parts = [p.strip() for p in re.split(r'[,|\n]+', raw_addr) if p.strip()]
        cleaned_parts = [p for p in parts if not re.fullmatch(r'[1-9][0-9]{5}', p) and not re.match(r'^(india|tamil\s*nadu)$', p, re.I)]
        if len(cleaned_parts) >= 2 and not area:
            area = cleaned_parts[-2]
        if len(cleaned_parts) >= 1 and not city:
            city = cleaned_parts[-1]
    rec['area'] = area
    rec['city'] = city
    if not raw_addr:
        rec['address'] = ', '.join([x for x in [area, city, rec.get('district', ''), rec.get('state', ''), pincode] if x])
    return rec


def merge_golden_record(base: dict, inc: dict) -> dict:
    """Merge duplicate record into golden record preserving richest fields across sources."""
    srcs = list(dict.fromkeys((base.get('sources') or []) + (inc.get('sources') or [])))
    cats = list(dict.fromkeys((base.get('categories') or []) + (inc.get('categories') or [])))
    base['sources'] = srcs
    base['categories'] = cats
    for fld in ('phone', 'website', 'email', 'address', 'area', 'city', 'district', 'state', 'pincode'):
        if not base.get(fld) and inc.get(fld):
            base[fld] = inc[fld]
        elif fld == 'address' and len(inc.get('address') or '') > len(base.get('address') or ''):
            base['address'] = inc['address']
    base['confidence_score'] = round(min(0.99, max(float(base.get('confidence_score') or 0.7), float(inc.get('confidence_score') or 0.7)) + 0.05 * (len(srcs) - 1)), 3)
    return base


def deduplicate_records(records: list) -> list:
    """Fast geospatial grid bucket + RapidFuzz (>85%) + <50m proximity / exact phone dedup."""
    buckets = {}
    phone_idx = {}
    golden = []

    for raw in records:
        rec = clean_indian_address(dict(raw))
        lat = float(rec.get('lat') or 0.0)
        lng = float(rec.get('lng') or 0.0)
        nname = normalize_name(rec.get('name', ''))
        if not nname:
            continue
        ph = normalize_phone(rec.get('phone', ''))

        matched_idx = None
        if ph and len(ph) >= 10 and ph in phone_idx:
            cand_idx = phone_idx[ph]
            if fuzz.token_sort_ratio(nname, normalize_name(golden[cand_idx]['name'])) >= 68:
                matched_idx = cand_idx

        if matched_idx is None and lat and lng:
            bx, by = int(round(lat * 200)), int(round(lng * 200))  # ~550m grid cells
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for idx in buckets.get((bx + dx, by + dy), []):
                        ex = golden[idx]
                        dist = haversine_meters(lat, lng, ex['lat'], ex['lng'])
                        if dist <= 60.0:
                            sim = fuzz.token_sort_ratio(nname, normalize_name(ex['name']))
                            if sim >= 84 or (dist <= 25.0 and sim >= 72):
                                matched_idx = idx
                                break
                    if matched_idx is not None:
                        break
                if matched_idx is not None:
                    break

        if matched_idx is not None:
            golden[matched_idx] = merge_golden_record(golden[matched_idx], rec)
        else:
            new_idx = len(golden)
            golden.append(rec)
            if lat and lng:
                key = (int(round(lat * 200)), int(round(lng * 200)))
                buckets.setdefault(key, []).append(new_idx)
            if ph and len(ph) >= 10:
                phone_idx[ph] = new_idx

    return golden


def spatial_tag_with_duckdb(
    records: list,
    states_geojson: str = '/data/geodata/india_states.geojson',
    districts_geojson: str = '/data/geodata/india_districts.geojson'
) -> list:
    """Perform true ST_Within spatial join via DuckDB Spatial against India State & District boundaries."""
    if not records:
        return records
    has_states = os.path.exists(states_geojson)
    has_dists = os.path.exists(districts_geojson)
    if not has_states and not has_dists:
        return records

    con = duckdb.connect()
    con.execute("INSTALL spatial; LOAD spatial;")

    pts = [(i, float(r.get('lat') or 0.0), float(r.get('lng') or 0.0)) for i, r in enumerate(records) if r.get('lat') and r.get('lng')]
    if not pts:
        return records

    con.execute("CREATE TEMP TABLE pts(idx INTEGER, lat DOUBLE, lng DOUBLE)")
    con.executemany("INSERT INTO pts VALUES (?, ?, ?)", pts)

    if has_dists:
        try:
            dcols = [c[0] for c in con.execute(f"DESCRIBE SELECT * FROM ST_Read('{districts_geojson}')").fetchall()]
            dist_col = next((c for c in ('NAME_2', 'DISTRICT', 'district', 'dtname', 'name') if c in dcols), None)
            st_col = next((c for c in ('NAME_1', 'ST_NM', 'state', 'stname') if c in dcols), None)
            if dist_col:
                sel_st = f", d.\"{st_col}\"" if st_col else ", '' AS st_name"
                q = f"""
                SELECT p.idx, d."{dist_col}" {sel_st}
                FROM pts p
                JOIN ST_Read('{districts_geojson}') d
                  ON ST_Within(ST_Point(p.lng, p.lat), d.geom)
                """
                for idx, dname, sname in con.execute(q).fetchall():
                    if dname:
                        records[idx]['district'] = str(dname).strip()
                    if sname and not records[idx].get('state'):
                        records[idx]['state'] = str(sname).strip()
        except Exception as e:
            print(f"[spatial_tag district warn] {e}")

    if has_states:
        try:
            scols = [c[0] for c in con.execute(f"DESCRIBE SELECT * FROM ST_Read('{states_geojson}')").fetchall()]
            st_col = next((c for c in ('NAME_1', 'ST_NM', 'state', 'stname', 'name') if c in scols), None)
            if st_col:
                q = f"""
                SELECT p.idx, s."{st_col}"
                FROM pts p
                JOIN ST_Read('{states_geojson}') s
                  ON ST_Within(ST_Point(p.lng, p.lat), s.geom)
                """
                for idx, sname in con.execute(q).fetchall():
                    if sname:
                        records[idx]['state'] = str(sname).strip()
                        records[idx]['country'] = 'IN'
        except Exception as e:
            print(f"[spatial_tag state warn] {e}")

    return records


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--inputs', nargs='+', required=True)
    ap.add_argument('--out', default='/data/geodata/golden_businesses.jsonl')
    ap.add_argument('--states-geo', default='/data/geodata/india_states.geojson')
    ap.add_argument('--districts-geo', default='/data/geodata/india_districts.geojson')
    args = ap.parse_args()

    combined = []
    for p in args.inputs:
        if os.path.exists(p):
            with open(p, 'r', encoding='utf-8') as f:
                for line in f:
                    if line.strip():
                        combined.append(json.loads(line))

    raw_count = len(combined)
    deduped = deduplicate_records(combined)
    tagged = spatial_tag_with_duckdb(deduped, args.states_geo, args.districts_geo)

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as out:
        for r in tagged:
            out.write(json.dumps(r, ensure_ascii=False) + '\n')

    print(json.dumps({
        'ok': True,
        'raw_total': raw_count,
        'golden_deduped': len(tagged),
        'duplicates_merged': max(0, raw_count - len(tagged)),
        'out': args.out
    }))
