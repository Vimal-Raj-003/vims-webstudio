#!/usr/bin/env python3
"""Ingest POIs from Foursquare Open Source Places (Apache-2.0 Parquet on Hugging Face) via DuckDB."""
import argparse
import json
import os
import duckdb
import requests


def get_latest_fsq_shards(max_shards: int = 100) -> list:
    try:
        rels = requests.get('https://huggingface.co/api/datasets/foursquare/fsq-os-places/tree/main/release', timeout=10).json()
        latest_dir = rels[-1]['path'] if rels else 'release/dt=2026-12-17'
    except Exception:
        latest_dir = 'release/dt=2026-12-17'
    try:
        files = requests.get(f'https://huggingface.co/api/datasets/foursquare/fsq-os-places/tree/main/{latest_dir}/places/parquet', timeout=10).json()
        urls = [
            f"https://huggingface.co/datasets/foursquare/fsq-os-places/resolve/main/{f['path']}"
            for f in files if f.get('path', '').endswith('.parquet')
        ]
        if urls:
            return urls[:max_shards]
    except Exception:
        pass
    return [
        f"https://huggingface.co/datasets/foursquare/fsq-os-places/resolve/main/{latest_dir}/places/parquet/places_{i:06d}.parquet"
        for i in range(min(max_shards, 100))
    ]


def ingest_fsq(
    bbox: str,
    country_code: str = 'IN',
    keyword_filter: str = '',
    limit: int = 20000,
    max_shards: int = 100,
    out_path: str = '/data/geodata/fsq_places.jsonl'
) -> list:
    xmin, ymin, xmax, ymax = [float(x.strip()) for x in bbox.split(',')]
    local_cache = '/data/geodata/fsq_in_cache.parquet'
    con = duckdb.connect()
    hf_tok = os.environ.get('HF_TOKEN', '').strip()
    if os.path.exists(local_cache) and (not country_code or country_code.upper() in ('IN', 'ALL')):
        con.execute("SET threads=8;")
        src_expr = f"read_parquet('{local_cache}')"
    else:
        shards = get_latest_fsq_shards(max_shards)
        con.execute("INSTALL httpfs; LOAD httpfs; SET threads=8; SET enable_object_cache=true;")
        if hf_tok:
            try:
                con.execute(f"CREATE SECRET hf_auth (TYPE HTTP, BEARER_TOKEN '{hf_tok}');")
            except Exception:
                pass
        src_expr = f"read_parquet({json.dumps(shards)})"

    where_clauses = [
        f"latitude BETWEEN {ymin} AND {ymax}",
        f"longitude BETWEEN {xmin} AND {xmax}",
        "date_closed IS NULL",
        "name IS NOT NULL AND length(trim(name)) >= 2"
    ]
    if country_code and country_code.upper() != 'ALL':
        where_clauses.append(f"upper(coalesce(country, '{country_code.upper()}')) = '{country_code.upper()}'")
    if keyword_filter:
        tokens = [t.strip().lower().replace("'", "''") for t in keyword_filter.split('|') if t.strip()]
        if tokens:
            ors = []
            for t in tokens:
                ors.append(f"lower(array_to_string(coalesce(fsq_category_labels, []), ' ')) LIKE '%{t}%'")
                ors.append(f"lower(coalesce(name, '')) LIKE '%{t}%'")
            where_clauses.append('(' + ' OR '.join(ors) + ')')

    sql = f"""
    SELECT
      fsq_place_id,
      name,
      coalesce(fsq_category_labels[1], 'Local Business') AS primary_category,
      coalesce(fsq_category_labels, []) AS categories,
      coalesce(address, '') AS address,
      coalesce(locality, '') AS area_city,
      coalesce(region, '') AS state_raw,
      coalesce(postcode, '') AS pincode,
      coalesce(country, '{country_code.upper()}') AS country,
      latitude AS lat,
      longitude AS lng,
      coalesce(tel, '') AS phone,
      coalesce(website, '') AS website,
      coalesce(email, '') AS email
    FROM {src_expr}
    WHERE {' AND '.join(where_clauses)}
    LIMIT {int(limit)}
    """

    try:
        rows = con.execute(sql).fetchall()
    except Exception as e:
        print(f"[ingest_fsq warn] Remote FSQ Parquet requires HF_TOKEN or local /data/geodata/fsq_in_cache.parquet ({str(e)[:120]})")
        os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
        open(out_path, 'w', encoding='utf-8').close()
        return []
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    records = []
    with open(out_path, 'w', encoding='utf-8') as f:
        for r in rows:
            cats = [str(c) for c in (r[3] or []) if c]
            primary_cat = str(r[2] or 'Local Business').split('>')[-1].strip()
            rec = {
                'id': f"fsq:{r[0]}",
                'name': (r[1] or '').strip(),
                'primary_category': primary_cat,
                'categories': cats,
                'address': (r[4] or '').strip(),
                'area': (r[5] or '').strip(),
                'city': (r[5] or '').strip(),
                'district': '',
                'state': (r[6] or '').strip(),
                'pincode': (r[7] or '').strip(),
                'country': (r[8] or country_code.upper()).strip(),
                'lat': float(r[9]) if r[9] is not None else 0.0,
                'lng': float(r[10]) if r[10] is not None else 0.0,
                'phone': (r[11] or '').strip(),
                'website': (r[12] or '').strip(),
                'email': (r[13] or '').strip(),
                'sources': ['foursquare_os_places'],
                'confidence_score': 0.88 if (r[11] or r[12] or r[13]) else 0.78
            }
            if rec['name'] and rec['lat'] and rec['lng']:
                records.append(rec)
                f.write(json.dumps(rec, ensure_ascii=False) + '\n')
    return records


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--bbox', default='76.2,8.0,80.4,13.6')
    ap.add_argument('--country', default='IN')
    ap.add_argument('--keywords', default='')
    ap.add_argument('--limit', type=int, default=20000)
    ap.add_argument('--max-shards', type=int, default=100)
    ap.add_argument('--out', default='/data/geodata/fsq_places.jsonl')
    args = ap.parse_args()
    res = ingest_fsq(args.bbox, args.country, args.keywords, args.limit, args.max_shards, args.out)
    print(json.dumps({'ok': True, 'source': 'foursquare_os_places', 'count': len(res), 'out': args.out}))
