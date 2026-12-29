#!/usr/bin/env python3
"""Ingest POIs locally from Geofabrik .osm.pbf using PyOsmium (zero Overpass rate-limits)."""
import argparse
import json
import os
import osmium


TARGET_AMENITIES = {
    'dentist', 'hospital', 'clinic', 'doctors', 'pharmacy', 'restaurant', 'cafe',
    'fast_food', 'bank', 'school', 'college', 'university', 'hotel', 'fuel',
    'marketplace', 'veterinary', 'library', 'optician', 'salon', 'gym'
}


class OsmPoiHandler(osmium.SimpleHandler):
    def __init__(self, bbox=None, keywords=None, default_country='IN'):
        super().__init__()
        self.bbox = bbox  # (xmin, ymin, xmax, ymax)
        self.keywords = [k.lower().strip() for k in (keywords or []) if k.strip()]
        self.default_country = default_country
        self.records = []

    def _in_bbox(self, lat, lon):
        if not self.bbox:
            return True
        xmin, ymin, xmax, ymax = self.bbox
        return xmin <= lon <= xmax and ymin <= lat <= ymax

    def _matches_keywords(self, name, cat, tags):
        if not self.keywords:
            return True
        hay = ' '.join([
            name.lower(),
            cat.lower(),
            str(tags.get('healthcare', '')).lower(),
            str(tags.get('healthcare:speciality', '')).lower(),
            str(tags.get('shop', '')).lower(),
            str(tags.get('amenity', '')).lower(),
            str(tags.get('office', '')).lower(),
            str(tags.get('craft', '')).lower()
        ])
        return any(k in hay for k in self.keywords)

    def _process(self, osm_type, obj_id, tags, lat, lon):
        if not self._in_bbox(lat, lon):
            return
        name = (tags.get('name') or '').strip()
        if len(name) < 2:
            return
        amenity = tags.get('amenity', '')
        healthcare = tags.get('healthcare', '')
        shop = tags.get('shop', '')
        office = tags.get('office', '')
        tourism = tags.get('tourism', '')
        craft = tags.get('craft', '')

        if not (shop or office or craft or healthcare or (amenity in TARGET_AMENITIES) or tourism in {'hotel', 'resort', 'guest_house', 'hostel'}):
            return

        primary_cat = healthcare or amenity or shop or office or tourism or craft or 'Local Business'
        if not self._matches_keywords(name, primary_cat, tags):
            return

        addr_parts = [
            tags.get('addr:housenumber', ''),
            tags.get('addr:street', ''),
            tags.get('addr:suburb', '') or tags.get('addr:locality', ''),
            tags.get('addr:city', ''),
            tags.get('addr:district', ''),
            tags.get('addr:state', ''),
            tags.get('addr:postcode', '')
        ]
        address = ', '.join([p.strip() for p in addr_parts if p and p.strip()]) or tags.get('addr:full', '').strip()
        phone = (tags.get('phone') or tags.get('contact:phone') or tags.get('contact:mobile') or '').strip()
        website = (tags.get('website') or tags.get('contact:website') or '').strip()
        email = (tags.get('email') or tags.get('contact:email') or '').strip()

        cats = [c.replace('_', ' ') for c in [primary_cat, amenity, healthcare, shop, office] if c]
        self.records.append({
            'id': f"osm_pbf:{osm_type}_{obj_id}",
            'name': name,
            'primary_category': primary_cat.replace('_', ' ').title(),
            'categories': list(dict.fromkeys(cats)),
            'address': address,
            'area': (tags.get('addr:suburb') or tags.get('addr:locality') or '').strip(),
            'city': (tags.get('addr:city') or '').strip(),
            'district': (tags.get('addr:district') or '').strip(),
            'state': (tags.get('addr:state') or '').strip(),
            'pincode': (tags.get('addr:postcode') or '').strip(),
            'country': (tags.get('addr:country') or self.default_country).strip(),
            'lat': float(lat),
            'lng': float(lon),
            'phone': phone,
            'website': website,
            'email': email,
            'sources': ['osm_geofabrik_pbf'],
            'confidence_score': 0.85 if (phone or website or address) else 0.72
        })

    def node(self, n):
        if n.location.valid() and n.tags:
            self._process('n', n.id, n.tags, n.location.lat, n.location.lon)

    def way(self, w):
        if w.tags and w.nodes:
            pts = [n.location for n in w.nodes if n.location.valid()]
            if pts:
                lat = sum(p.lat for p in pts) / len(pts)
                lon = sum(p.lon for p in pts) / len(pts)
                self._process('w', w.id, w.tags, lat, lon)


def ingest_osm_pbf(
    pbf_path: str = '/data/geodata/southern-zone-latest.osm.pbf',
    bbox: str = '',
    keywords: str = '',
    country: str = 'IN',
    out_path: str = '/data/geodata/osm_pbf_places.jsonl'
) -> list:
    if not os.path.exists(pbf_path):
        raise FileNotFoundError(f"Missing OSM PBF file: {pbf_path}")
    parsed_bbox = tuple(float(x.strip()) for x in bbox.split(',')) if bbox else None
    kw_list = [k.strip() for k in keywords.split('|') if k.strip()] if keywords else []
    handler = OsmPoiHandler(bbox=parsed_bbox, keywords=kw_list, default_country=country)
    handler.apply_file(pbf_path, locations=True)
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, 'w', encoding='utf-8') as f:
        for rec in handler.records:
            f.write(json.dumps(rec, ensure_ascii=False) + '\n')
    return handler.records


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--pbf', default='/data/geodata/southern-zone-latest.osm.pbf')
    ap.add_argument('--bbox', default='76.2,8.0,80.4,13.6')
    ap.add_argument('--keywords', default='')
    ap.add_argument('--country', default='IN')
    ap.add_argument('--out', default='/data/geodata/osm_pbf_places.jsonl')
    args = ap.parse_args()
    recs = ingest_osm_pbf(args.pbf, args.bbox, args.keywords, args.country, args.out)
    print(json.dumps({'ok': True, 'source': 'osm_geofabrik_pbf', 'count': len(recs), 'out': args.out}))
