#!/usr/bin/env python3
"""
Step 2-4 Orchestrator: Runs Overture Maps + Foursquare OS Places + Geofabrik OSM PBF + Gov Adapter
in parallel, deduplicates with RapidFuzz + <60m geo-proximity, cleans addresses & pincodes,
and tags exact State/District via DuckDB ST_Within on DataMeet GeoJSON boundaries.
"""
import argparse
import concurrent.futures
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ingest_overture import ingest_overture
from ingest_fsq import ingest_fsq
from ingest_osm_pbf import ingest_osm_pbf
from ingest_gov_data import ingest_gov_file
from dedup_and_geotag import deduplicate_records, spatial_tag_with_duckdb


DEFAULT_BBOXES = {
    'IN': '68.1,6.7,97.4,35.6',
    'TN': '76.2,8.0,80.4,13.6',
    'CHENNAI': '80.05,12.82,80.35,13.25',
    'SOUTHERN_INDIA': '74.0,8.0,84.8,19.9'
}


def run_full_pipeline(
    bbox: str = '76.2,8.0,80.4,13.6',
    country: str = 'IN',
    keywords: str = '',
    limit_per_source: int = 25000,
    pbf_path: str = '/data/geodata/southern-zone-latest.osm.pbf',
    gov_input: str = '',
    out_jsonl: str = '/data/geodata/golden_businesses.jsonl',
    skip_fsq: bool = False
) -> dict:
    base_dir = os.path.dirname(os.path.abspath(out_jsonl))
    os.makedirs(base_dir, exist_ok=True)
    counts = {'overture_maps': 0, 'foursquare_os_places': 0, 'osm_geofabrik_pbf': 0, 'gov_open_data': 0}
    errors = {}
    all_raw = []

    def run_ov():
        return ('overture_maps', ingest_overture(
            bbox=bbox,
            country_code=country,
            keyword_filter=keywords,
            limit=limit_per_source,
            out_path=os.path.join(base_dir, 'overture_places.jsonl')
        ))

    def run_fsq():
        if skip_fsq:
            return ('foursquare_os_places', [])
        return ('foursquare_os_places', ingest_fsq(
            bbox=bbox,
            country_code=country,
            keyword_filter=keywords,
            limit=limit_per_source,
            max_shards=100,
            out_path=os.path.join(base_dir, 'fsq_places.jsonl')
        ))

    def run_osm():
        eff_pbf = '/data/geodata/southern-pois.osm.pbf' if os.path.exists('/data/geodata/southern-pois.osm.pbf') else pbf_path
        if not eff_pbf or not os.path.exists(eff_pbf):
            return ('osm_geofabrik_pbf', [])
        return ('osm_geofabrik_pbf', ingest_osm_pbf(
            pbf_path=eff_pbf,
            bbox=bbox,
            keywords=keywords,
            country=country,
            out_path=os.path.join(base_dir, 'osm_pbf_places.jsonl')
        ))

    def run_gov():
        if not gov_input or not os.path.exists(gov_input):
            return ('gov_open_data', [])
        return ('gov_open_data', ingest_gov_file(
            input_path=gov_input,
            out_path=os.path.join(base_dir, 'gov_places.jsonl')
        ))

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        futs = [ex.submit(fn) for fn in (run_ov, run_fsq, run_osm, run_gov)]
        for fut in concurrent.futures.as_completed(futs):
            try:
                src_name, recs = fut.result()
                counts[src_name] = len(recs)
                all_raw.extend(recs)
            except Exception as e:
                errors[str(len(errors) + 1)] = str(e)

    deduped = deduplicate_records(all_raw)
    tagged = spatial_tag_with_duckdb(deduped)

    with open(out_jsonl, 'w', encoding='utf-8') as f:
        for rec in tagged:
            f.write(json.dumps(rec, ensure_ascii=False) + '\n')

    return {
        'ok': True,
        'bbox': bbox,
        'country': country,
        'keywords': keywords,
        'source_counts': counts,
        'raw_total': len(all_raw),
        'golden_total': len(tagged),
        'duplicates_merged': max(0, len(all_raw) - len(tagged)),
        'errors': errors,
        'out': out_jsonl
    }


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--bbox', default='76.2,8.0,80.4,13.6', help='xmin,ymin,xmax,ymax or TN/CHENNAI/SOUTHERN_INDIA/IN')
    ap.add_argument('--country', default='IN')
    ap.add_argument('--keywords', default='')
    ap.add_argument('--limit', type=int, default=25000)
    ap.add_argument('--pbf', default='/data/geodata/southern-zone-latest.osm.pbf')
    ap.add_argument('--gov-input', default='')
    ap.add_argument('--out', default='/data/geodata/golden_businesses.jsonl')
    ap.add_argument('--skip-fsq', action='store_true')
    args = ap.parse_args()

    bbox_val = DEFAULT_BBOXES.get(args.bbox.upper(), args.bbox)
    summary = run_full_pipeline(
        bbox=bbox_val,
        country=args.country,
        keywords=args.keywords,
        limit_per_source=args.limit,
        pbf_path=args.pbf,
        gov_input=args.gov_input,
        out_jsonl=args.out,
        skip_fsq=args.skip_fsq
    )
    print(json.dumps(summary, ensure_ascii=False))
