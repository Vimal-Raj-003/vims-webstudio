#!/usr/bin/env python3
"""Ingest POIs from Overture Maps Foundation Places Parquet via DuckDB."""
import argparse
import json
import os
import duckdb
import requests


def get_latest_overture_release() -> str:
    try:
        cat = requests.get('https://stac.overturemaps.org/catalog.json', timeout=8).json()
        rels = [l.get('href', '') for l in cat.get('links', []) if l.get('rel') == 'child']
        if rels:
            last = rels[-1]
            return last.split('/')[-2] if last.endswith('catalog.json') else last.rstrip('/').split('/')[-1]
    except Exception:
        pass
    return '2026-12-16.0'


def ingest_overture(
    bbox: str,
    country_code: str = 'IN',
    keyword_filter: str = '',
    limit: int = 20000,
    out_path: str = '/data/geodata/overture_places.jsonl',
    release: str = ''
) -> list:
    xmin, ymin, xmax, ymax = [float(x.strip()) for x in bbox.split(',')]
    rel = release or get_latest_overture_release()
    s3_glob = f"s3://overturemaps-us-west-2/release/{rel}/theme=places/type=place/*"

    con = duckdb.connect()
    con.execute("INSTALL spatial; INSTALL httpfs; LOAD spatial; LOAD httpfs; SET s3_region='us-west-2';")

    where_clauses = [
        f"bbox.xmin BETWEEN {xmin} AND {xmax}",
        f"bbox.ymin BETWEEN {ymin} AND {ymax}",
        "coalesce(operating_status, 'open') != 'permanently_closed'",
        "names.primary IS NOT NULL AND length(trim(names.primary)) >= 2"
    ]
    if country_code and country_code.upper() != 'ALL':
        where_clauses.append(
            f"(addresses IS NULL OR len(addresses) = 0 OR upper(coalesce(addresses[1].country, '{country_code.upper()}')) = '{country_code.upper()}')"
        )
    if keyword_filter:
        tokens = [t.strip().lower().replace("'", "''") for t in keyword_filter.split('|') if t.strip()]
        if tokens:
            ors = []
            for t in tokens:
                ors.append(f"lower(coalesce(taxonomy.primary, '')) LIKE '%{t}%'")
                ors.append(f"lower(coalesce(basic_category, '')) LIKE '%{t}%'")
                ors.append(f"lower(coalesce(names.primary, '')) LIKE '%{t}%'")
            where_clauses.append('(' + ' OR '.join(ors) + ')')

    sql = f"""
    SELECT
      id,
      names.primary AS name,
      coalesce(taxonomy.primary, basic_category, 'Local Business') AS primary_category,
      list_distinct(list_prepend(coalesce(taxonomy.primary, ''), coalesce(taxonomy.hierarchy, []))) AS categories,
      coalesce(addresses[1].freeform, '') AS address,
      coalesce(addresses[1].locality, '') AS area_city,
      coalesce(addresses[1].region, '') AS state_raw,
      coalesce(addresses[1].postcode, '') AS pincode,
      coalesce(addresses[1].country, '{country_code.upper()}') AS country,
      ST_Y(ST_Centroid(geometry)) AS lat,
      ST_X(ST_Centroid(geometry)) AS lng,
      coalesce(phones[1], '') AS phone,
      coalesce(websites[1], '') AS website,
      coalesce(emails[1], '') AS email,
      coalesce(confidence, 0.75) AS confidence_score
    FROM read_parquet('{s3_glob}', filename=true, hive_partitioning=1)
    WHERE {' AND '.join(where_clauses)}
    LIMIT {int(limit)}
    """

    rows = con.execute(sql).fetchall()
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    records = []
    with open(out_path, 'w', encoding='utf-8') as f:
        for r in rows:
            cats = [c for c in (r[3] or []) if c]
            rec = {
                'id': f"overture:{r[0]}",
                'name': (r[1] or '').strip(),
                'primary_category': (r[2] or 'Local Business').replace('_', ' ').title(),
                'categories': [c.replace('_', ' ') for c in cats],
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
                'sources': ['overture_maps'],
                'confidence_score': round(float(r[14] or 0.75), 3)
            }
            if rec['name'] and rec['lat'] and rec['lng']:
                records.append(rec)
                f.write(json.dumps(rec, ensure_ascii=False) + '\n')
    return records


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--bbox', default='76.2,8.0,80.4,13.6', help='xmin,ymin,xmax,ymax (default: Tamil Nadu)')
    ap.add_argument('--country', default='IN')
    ap.add_argument('--keywords', default='', help='Pipe-separated keyword filter e.g. dent|orthodont')
    ap.add_argument('--limit', type=int, default=20000)
    ap.add_argument('--out', default='/data/geodata/overture_places.jsonl')
    args = ap.parse_args()
    res = ingest_overture(args.bbox, args.country, args.keywords, args.limit, args.out)
    print(json.dumps({'ok': True, 'source': 'overture_maps', 'count': len(res), 'out': args.out}))
