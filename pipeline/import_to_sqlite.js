#!/usr/bin/env node
/**
 * Fast Bulk CLI Importer for VIMS WebStudio Geospatial Pipeline Golden JSONL -> SQLite + FTS5
 * Usage: node pipeline/import_to_sqlite.js /data/geodata/golden_tn_dental_final.jsonl [--verify]
 */
const fs = require('fs');
const path = require('path');
const engineDb = require('../engine/db');
const geoPipeline = require('../engine/geoPipeline');

function main() {
  const args = process.argv.slice(2);
  const jsonlPath = args.find((a) => !a.startsWith('--')) || '/data/geodata/golden_tn_dental_final.jsonl';
  if (!fs.existsSync(jsonlPath)) {
    console.error(`Missing JSONL file: ${jsonlPath}`);
    process.exit(1);
  }

  const lines = fs.readFileSync(jsonlPath, 'utf8').split(/\r?\n/).filter((l) => l.trim());
  const existingRows = engineDb.loadAllBusinesses();
  let seq = 1;
  for (const r of existingRows) {
    const m = String(r.id || '').match(/-(\d+)$/);
    if (m && Number(m[1]) >= seq) seq = Number(m[1]) + 1;
  }

  let imported = 0;
  let skippedDup = 0;
  const sourceStats = {};
  const districtCounts = {};

  engineDb.db.exec('BEGIN');
  try {
    for (const line of lines) {
      let raw;
      try { raw = JSON.parse(line); } catch (e) { continue; }
      const leadBase = geoPipeline.goldenRecordToWebStudioLead(raw);
      if (!leadBase.businessName) continue;
      if (engineDb.hasAnyFingerprint(leadBase)) {
        skippedDup++;
        continue;
      }
      const reg = leadBase.region || 'TN';
      const curSeq = seq++;
      const slugBase = (leadBase.shortSubdomain || `geobiz${curSeq}`).toLowerCase().replace(/[^a-z0-9]/g, '');
      const id = `${reg.toLowerCase()}-mk-${curSeq}`;
      const record = {
        ...leadBase,
        id,
        slug: `${slugBase}${curSeq}`.slice(0, 16),
        region: reg,
        emailStatus: 'not_sent',
        websiteDeveloped: false,
        approvedOk: false,
        auditedDone: false
      };
      engineDb.upsertBusiness(record);
      imported++;
      for (const s of (record.sources || [])) {
        sourceStats[s] = (sourceStats[s] || 0) + 1;
      }
      const dKey = record.district || record.stateName || 'Unknown';
      districtCounts[dKey] = (districtCounts[dKey] || 0) + 1;
    }
    engineDb.db.exec('COMMIT');
  } catch (err) {
    engineDb.db.exec('ROLLBACK');
    throw err;
  }

  // Rebuild FTS5 index across all businesses so typo/pincode lookups stay instant
  const ftsRes = engineDb.rebuildFtsIndex();

  const allNow = engineDb.loadAllBusinesses();
  const normSearch = (rawQ) => {
    const p = geoPipeline.parseNaturalBusinessQuery(rawQ);
    const syn = (p.synonyms && p.synonyms.length) ? p.synonyms : [p.keyword || rawQ];
    const stLow = (p.stateFilter || '').toLowerCase();
    const dtLow = (p.districtFilter || '').toLowerCase();
    const areaLow = (p.areaOrSuburb || '').toLowerCase();
    const pinTok = p.pincode || '';
    const seen = new Set();
    let matches = 0;
    for (const item of allNow) {
      if (!item || item.websiteDeveloped || item.approvedOk || (item.emailStatus && item.emailStatus !== 'not_sent')) continue;
      const pid = String(item.placeId || item.id || '');
      if (pid && seen.has(pid)) continue;
      if (pid) seen.add(pid);
      if (p.countryCode && item.countryCode && item.countryCode !== p.countryCode) continue;
      if (stLow) {
        const sHay = `${item.stateName || ''} ${item.city || ''} ${item.district || ''}`.toLowerCase();
        if (!sHay.includes(stLow) && item.region !== 'TN') continue;
        if (item.stateName && !item.stateName.toLowerCase().includes(stLow)) continue;
      }
      if (dtLow) {
        const dHay = `${item.district || ''} ${item.districtName || ''} ${item.city || ''} ${item.address || ''}`.toLowerCase();
        if (!dHay.includes(dtLow)) continue;
      }
      const hay = `${item.district || ''} ${item.stateName || ''} ${item.city || ''} ${item.area || ''} ${item.pincode || ''} ${item.address || ''} ${item.businessName || ''} ${item.category || ''} ${Array.isArray(item.categories) ? item.categories.join(' ') : ''}`.toLowerCase();
      if (pinTok && !hay.includes(pinTok)) continue;
      if (areaLow && !hay.includes(areaLow)) continue;
      if (syn.some((s) => s && hay.includes(s.toLowerCase()))) matches++;
    }
    return matches;
  };

  console.log(JSON.stringify({
    ok: true,
    jsonlPath,
    inputLines: lines.length,
    imported,
    skippedDuplicates: skippedDup,
    totalInSqlite: allNow.length,
    ftsIndexed: ftsRes,
    sourceStats,
    topDistricts: Object.entries(districtCounts).sort((a, b) => b[1] - a[1]).slice(0, 12),
    verificationQueries: {
      dental_all: normSearch('dental'),
      dental_in_tamil_nadu: normSearch('dental in Tamil Nadu'),
      dental_in_chennai: normSearch('dental in Chennai'),
      dentel_typo_chennai: normSearch('dentel chennai'),
      dental_pincode_600040: normSearch('dental 600040')
    }
  }, null, 2));
}

main();
