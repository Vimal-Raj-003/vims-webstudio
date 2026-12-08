const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function instaboxApiRequest(apiKey, method, apiPath, bodyBufOrObj, extraHeaders = {}) {
  return new Promise((resolve) => {
    if (!apiKey) return resolve({ ok: false, error: 'Missing INSTABOX_API_KEY' });
    const isBuf = Buffer.isBuffer(bodyBufOrObj);
    const body = bodyBufOrObj ? (isBuf ? bodyBufOrObj : Buffer.from(JSON.stringify(bodyBufOrObj), 'utf8')) : null;
    const headers = {
      'X-API-Key': apiKey,
      'Authorization': `Bearer ${apiKey}`,
      ...extraHeaders
    };
    if (body) {
      if (!headers['Content-Type']) {
        headers['Content-Type'] = isBuf ? 'application/octet-stream' : 'application/json';
      }
      headers['Content-Length'] = body.length;
    }

    const req = https.request({
      hostname: 'api.instabox.sh',
      port: 443,
      path: apiPath,
      method,
      headers,
      timeout: 35000
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          text
        });
      });
    });
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'InstaBox API timeout' }); });
    req.on('error', (err) => resolve({ ok: false, error: err.message }));
    if (body) req.write(body);
    req.end();
  });
}

// Auto-sync any generated website folder from Localhost straight into InstaBox machine 'sri' via binary PUT /files!
async function syncSiteFolderToInstaBox({ slug, shortSubdomain, siteDir }) {
  const apiKey = (process.env.INSTABOX_API_KEY || '').trim();
  const machineId = (process.env.INSTABOX_MACHINE_ID || 'm_agrdmvveixydgetclyc7gzeaju').trim();
  const publicBase = (process.env.INSTABOX_PUBLIC_URL || 'https://4600-agrdmvveixydgetclyc7gzeaju.instabox.tech').replace(/\/$/, '');
  const cleanSlug = String(slug || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanAlias = String(shortSubdomain || slug || '').replace(/[^a-zA-Z0-9_-]/g, '');

  if (!apiKey || !cleanSlug || !siteDir || !fs.existsSync(siteDir)) {
    return { ok: false, skipped: true, url: `${publicBase}/hosted/${cleanAlias || cleanSlug}` };
  }

  if (process.platform !== 'win32') {
    if (cleanAlias && cleanAlias !== cleanSlug) {
      const aliasDir = path.join(path.dirname(siteDir), cleanAlias);
      try {
        if (!fs.existsSync(aliasDir)) fs.symlinkSync(siteDir, aliasDir, 'dir');
      } catch (e) {}
    }
    return { ok: true, localInstaBox: true, url: `${publicBase}/hosted/${cleanAlias || cleanSlug}` };
  }

  try {
    const filesPayload = [];
    const walk = (dir, relPrefix = '') => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          if (entry.name === '.git') continue;
          walk(full, rel);
        } else if (entry.isFile()) {
          const stat = fs.statSync(full);
          if (stat.size <= 4000000) {
            filesPayload.push({ rel, b64: fs.readFileSync(full).toString('base64') });
          }
        }
      }
    };
    walk(siteDir);

    const gz = zlib.gzipSync(Buffer.from(JSON.stringify(filesPayload), 'utf8'));
    const tmpPath = `/tmp/vims_site_${cleanSlug}.gz`;
    const putRes = await instaboxApiRequest(
      apiKey,
      'PUT',
      `/v1/machines/${machineId}/files?path=${encodeURIComponent(tmpPath)}`,
      gz,
      { 'Content-Type': 'application/octet-stream' }
    );
    if (!putRes.ok) {
      return { ok: false, url: `${publicBase}/hosted/${cleanAlias || cleanSlug}`, message: `InstaBox upload ${putRes.status}` };
    }

    const unpackInline = `node -e "const fs=require('fs'),path=require('path'),zlib=require('zlib');const list=JSON.parse(zlib.gunzipSync(fs.readFileSync('${tmpPath}')).toString('utf8'));const base='/data/home/vims-webstudio/generated_websites/${cleanSlug}';try{const ad=path.join(base,'assets');if(fs.existsSync(ad)){for(const f of fs.readdirSync(ad))fs.unlinkSync(path.join(ad,f));}}catch(e){}for(const it of list){const d=path.join(base,it.rel);fs.mkdirSync(path.dirname(d),{recursive:true});fs.writeFileSync(d,Buffer.from(it.b64,'base64'));}if('${cleanAlias}'&&'${cleanAlias}'!=='${cleanSlug}'){const al='/data/home/vims-webstudio/generated_websites/${cleanAlias}';try{fs.rmSync(al,{recursive:true,force:true});fs.cpSync(base,al,{recursive:true,force:true});}catch(e){}}fs.unlinkSync('${tmpPath}');"`;
    const exRes = await instaboxApiRequest(
      apiKey,
      'POST',
      `/v1/machines/${machineId}/exec`,
      { cmd: unpackInline },
      { 'Accept': 'application/json' }
    );

    return {
      ok: exRes.ok,
      url: `${publicBase}/hosted/${cleanAlias || cleanSlug}`,
      message: exRes.ok
        ? `Hosted Live on InstaBox: ${publicBase}/hosted/${cleanAlias || cleanSlug}`
        : `InstaBox unpack ${exRes.status}`
    };
  } catch (err) {
    return { ok: false, url: `${publicBase}/hosted/${cleanAlias || cleanSlug}`, message: err.message };
  }
}

function createVercelSubdomainRecord({ vercelToken, baseDomain, shortSubdomain, targetIp }) {
  const publicBase = (process.env.INSTABOX_PUBLIC_URL || 'https://4600-agrdmvveixydgetclyc7gzeaju.instabox.tech').replace(/\/$/, '');
  const cleanAlias = String(shortSubdomain || '').replace(/[^a-zA-Z0-9_-]/g, '');
  return Promise.resolve({
    ok: true,
    instaboxLive: true,
    url: `${publicBase}/hosted/${cleanAlias}`,
    message: `InstaBox Live URL active: ${publicBase}/hosted/${cleanAlias}`
  });
}

module.exports = {
  createVercelSubdomainRecord,
  syncSiteFolderToInstaBox,
  instaboxApiRequest
};
