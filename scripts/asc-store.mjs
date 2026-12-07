// Fills the App Store page from store/<brand>.json through the App Store Connect API, with the same key the
// iOS build uses (ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8). Every step says what it did; a failed step is
// reported and the rest still run. With "submit": true it also sends the version to Apple for review.
// Things Apple's API cannot do (App Privacy answers, review contact details) are checked and listed at the end.
import { createHash, createPrivateKey, sign } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const BRAND = process.env.BRAND || 'hobbyjobby';
const cfg = JSON.parse(readFileSync(`store/${BRAND}.json`, 'utf8'));
const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 } = process.env;
if (!ASC_KEY_ID || !ASC_ISSUER_ID || !ASC_KEY_P8) { console.log('Missing the App Store Connect key secrets.'); process.exit(1); }

const b64u = (b) => Buffer.from(b).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: ASC_ISSUER_ID, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' }));
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key: createPrivateKey(ASC_KEY_P8), dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64u(sig)}`;
}
let token = jwt(), tokenAt = Date.now();
async function api(method, p, body) {
  if (Date.now() - tokenAt > 15 * 60_000) { token = jwt(); tokenAt = Date.now(); }
  const res = await fetch(`https://api.appstoreconnect.apple.com${p}`, {
    method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const e = new Error((json.errors || []).map((x) => `${x.title}: ${x.detail}${x.source?.pointer ? ` (${x.source.pointer})` : ''}`).join(' | ') || `${res.status}`);
    e.status = res.status; e.errors = json.errors || []; e.raw = text.slice(0, 3000);
    const assoc = (json.errors || []).flatMap((x) => Object.values(x.meta?.associatedErrors || {}).flat());
    if (assoc.length) e.message += ' || WHY: ' + assoc.map((a) => `${a.code}: ${a.detail || a.title}`).join(' | ');
    throw e;
  }
  return json;
}
const results = [];
async function step(name, fn) {
  try { const out = await fn(); results.push(['OK', name, out ?? '']); console.log(`OK    ${name}${out ? ` - ${out}` : ''}`); return true; }
  catch (e) { results.push(['FAIL', name, e.message]); console.log(`FAIL  ${name} - ${e.message}`); return false; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- find the app and the editable version
const app = (await api('GET', `/v1/apps?filter[bundleId]=${cfg.bundleId}`)).data[0];
if (!app) { console.log(`No app with bundle id ${cfg.bundleId} in App Store Connect.`); process.exit(1); }
console.log(`App: ${app.attributes.name} (${app.id}), primary language ${app.attributes.primaryLocale}`);

const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
let versions = (await api('GET', `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20`)).data;
let version = versions.find((v) => EDITABLE.includes(v.attributes.appStoreState ?? v.attributes.appVersionState));
const inReview = versions.find((v) => ['WAITING_FOR_REVIEW', 'IN_REVIEW', 'PENDING_DEVELOPER_RELEASE', 'READY_FOR_SALE'].includes(v.attributes.appStoreState));
if (!version && inReview) { console.log(`Version ${inReview.attributes.versionString} is already ${inReview.attributes.appStoreState}. Nothing to do.`); process.exit(0); }
await step('Version', async () => {
  if (!version) {
    version = (await api('POST', '/v1/appStoreVersions', { data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: cfg.version }, relationships: { app: { data: { type: 'apps', id: app.id } } } } })).data;
  }
  await api('PATCH', `/v1/appStoreVersions/${version.id}`, { data: { type: 'appStoreVersions', id: version.id, attributes: { copyright: cfg.copyright, releaseType: 'AFTER_APPROVAL' } } });
  return `${version.attributes.versionString} (${version.attributes.appStoreState})`;
});

// ---- texts on the version (every language the version has gets the English text only where it is the primary one)
let loc;
await step('Version texts', async () => {
  const locs = (await api('GET', `/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations`)).data;
  loc = locs.find((l) => l.attributes.locale === app.attributes.primaryLocale) || locs[0];
  const attributes = { ...cfg.version_text };
  if (!loc) loc = (await api('POST', '/v1/appStoreVersionLocalizations', { data: { type: 'appStoreVersionLocalizations', attributes: { locale: app.attributes.primaryLocale, ...attributes }, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: version.id } } } } })).data;
  else await api('PATCH', `/v1/appStoreVersionLocalizations/${loc.id}`, { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes } });
  return loc.attributes.locale;
});

// ---- app info: name, subtitle, privacy link, categories, age rating
const infos = (await api('GET', `/v1/apps/${app.id}/appInfos`)).data;
const info = infos.find((i) => (i.attributes.appStoreState ?? i.attributes.state) !== 'READY_FOR_SALE') || infos[0];
await step('Name, subtitle and privacy policy link', async () => {
  const ls = (await api('GET', `/v1/appInfos/${info.id}/appInfoLocalizations`)).data;
  const l = ls.find((x) => x.attributes.locale === app.attributes.primaryLocale) || ls[0];
  await api('PATCH', `/v1/appInfoLocalizations/${l.id}`, { data: { type: 'appInfoLocalizations', id: l.id, attributes: cfg.info } });
  return cfg.info.name;
});
await step('Categories', async () => {
  await api('PATCH', `/v1/appInfos/${info.id}`, { data: { type: 'appInfos', id: info.id, relationships: {
    primaryCategory: { data: { type: 'appCategories', id: cfg.categories.primary } },
    secondaryCategory: { data: { type: 'appCategories', id: cfg.categories.secondary } } } } });
  return `${cfg.categories.primary} / ${cfg.categories.secondary}`;
});
await step('Age rating (4+, nothing to declare)', async () => {
  const decl = (await api('GET', `/v1/appInfos/${info.id}/ageRatingDeclaration`)).data;
  // A shop app has none of the rated content. Text questions take NONE, yes/no questions take false; Apple's error
  // says which kind a field is, so a wrong guess is corrected and sent again.
  const attrs = {};
  for (const [k, v] of Object.entries(decl.attributes)) {
    if (/Override|kidsAgeBand|Url|grac|Classification/i.test(k)) continue; // country-specific ratings stay unset
    attrs[k] = typeof v === 'boolean' ? false : typeof v === 'string' ? (/^(true|false)$/.test(v) ? 'false' : 'NONE') : 'NONE';
  }
  for (let i = 0; i < 4; i++) {
    try { await api('PATCH', `/v1/ageRatingDeclarations/${decl.id}`, { data: { type: 'ageRatingDeclarations', id: decl.id, attributes: attrs } }); return Object.keys(attrs).length + ' questions'; }
    catch (e) {
      const bad = e.errors.map((x) => x.source?.pointer?.split('/').pop()).filter((k) => k && k in attrs);
      if (!bad.length) throw e;
      for (const k of bad) attrs[k] = attrs[k] === 'NONE' ? false : attrs[k] === false ? 'NONE' : null;
    }
  }
  throw new Error('Apple kept refusing the age rating answers');
});
await step('Content rights', async () => {
  await api('PATCH', `/v1/apps/${app.id}`, { data: { type: 'apps', id: app.id, attributes: { contentRightsDeclaration: cfg.contentRights } } });
});

// ---- price and countries (only when not set yet, so nothing set by hand is overwritten)
await step('Price free', async () => {
  // Apple keeps an empty schedule for new apps, which still counts as "no price"; a schedule with a price is left alone.
  try {
    const s = await api('GET', `/v1/apps/${app.id}/appPriceSchedule`);
    if (s.data) { const m = await api('GET', `/v1/appPriceSchedules/${s.data.id}/manualPrices?limit=1`); if (m.data?.length) return 'already set, left as it is'; }
  } catch (e) { if (e.status !== 404) throw e; }
  const points = (await api('GET', `/v1/apps/${app.id}/appPricePoints?filter[territory]=GBR&limit=200`)).data;
  const free = points.find((p) => Number(p.attributes.customerPrice) === 0);
  if (!free) throw new Error('No free price point found');
  await api('POST', '/v1/appPriceSchedules', {
    data: { type: 'appPriceSchedules', relationships: { app: { data: { type: 'apps', id: app.id } }, baseTerritory: { data: { type: 'territories', id: 'GBR' } }, manualPrices: { data: [{ type: 'appPrices', id: '${free}' }] } } },
    included: [{ type: 'appPrices', id: '${free}', attributes: { startDate: null }, relationships: { appPricePoint: { data: { type: 'appPricePoints', id: free.id } } } }],
  });
  return 'Free';
});
await step('Countries', async () => {
  const skip = new Set(cfg.excludeTerritories || []);
  let existing = null;
  try { existing = (await api('GET', `/v1/apps/${app.id}/appAvailabilityV2`)).data; } catch (e) { if (e.status !== 404) throw e; }
  if (existing) {
    // Already set: only switch off the countries the file leaves out (e.g. China mainland, which needs a licence).
    let off = 0, next = `/v2/appAvailabilities/${existing.id}/territoryAvailabilities?limit=200`;
    while (next) {
      const r = await api('GET', next.includes('include=') ? next : next + '&include=territory');
      for (const t of r.data) {
        const code = t.relationships?.territory?.data?.id ?? Buffer.from(t.id, 'base64').toString().match(/"t":"(\w+)"/)?.[1];
        const want = !(code && skip.has(code));
        // "territories": "all" keeps every country not left out switched on, so a country switched off by mistake comes back.
        if (code && t.attributes.available !== want && (cfg.territories === 'all' || !want)) { await api('PATCH', `/v1/territoryAvailabilities/${t.id}`, { data: { type: 'territoryAvailabilities', id: t.id, attributes: { available: want } } }); off++; }
      }
      next = r.links?.next ? r.links.next.replace('https://api.appstoreconnect.apple.com', '') : null;
    }
    return `already set; changed ${off} (left out: ${[...skip].join(', ') || 'none'})`;
  }
  let terr = [], next = '/v1/territories?limit=200';
  while (next) { const r = await api('GET', next); terr.push(...r.data.filter((t) => !skip.has(t.id))); next = r.links?.next ? r.links.next.replace('https://api.appstoreconnect.apple.com', '') : null; }
  await api('POST', '/v2/appAvailabilities', {
    data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { app: { data: { type: 'apps', id: app.id } }, territoryAvailabilities: { data: terr.map((t) => ({ type: 'territoryAvailabilities', id: `\${t-${t.id}}` })) } } },
    included: terr.map((t) => ({ type: 'territoryAvailabilities', id: `\${t-${t.id}}`, attributes: { available: true }, relationships: { territory: { data: { type: 'territories', id: t.id } } } })),
  });
  return `${terr.length} countries`;
});

// ---- build
await step(`Build ${cfg.build}`, async () => {
  for (let i = 0; i < 40; i++) {
    const b = (await api('GET', `/v1/builds?filter[app]=${app.id}&filter[version]=${cfg.build}&limit=1`)).data[0];
    if (b && b.attributes.processingState === 'VALID') {
      await api('PATCH', `/v1/appStoreVersions/${version.id}/relationships/build`, { data: { type: 'builds', id: b.id } });
      return 'attached';
    }
    if (b && ['FAILED', 'INVALID'].includes(b.attributes.processingState)) throw new Error(`Apple marked the build ${b.attributes.processingState}`);
    console.log(`      build ${cfg.build} ${b ? b.attributes.processingState : 'not in App Store Connect yet'}, waiting a minute`);
    await sleep(60_000);
  }
  throw new Error('build did not arrive within 40 minutes; this page fills again on the next run');
});

// ---- screenshots (replaced as a whole set, so the order always matches the file)
for (const [kind, files] of Object.entries(cfg.screenshots)) {
  await step(`Screenshots ${kind}`, async () => {
    const sets = (await api('GET', `/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`)).data;
    let set = sets.find((s) => s.attributes.screenshotDisplayType === kind);
    if (!set) set = (await api('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: kind }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } })).data;
    const old = (await api('GET', `/v1/appScreenshotSets/${set.id}/appScreenshots`)).data;
    // Same pictures already there (same order, same content): leave them, so Apple does not process them again.
    const sums = files.map((f) => createHash('md5').update(readFileSync(path.join('store', 'screenshots', f))).digest('hex'));
    if (old.length === files.length && old.every((o, i) => o.attributes.sourceFileChecksum === sums[i] && o.attributes.assetDeliveryState?.state === 'COMPLETE')) return 'unchanged, left as they are';
    for (const o of old) await api('DELETE', `/v1/appScreenshots/${o.id}`);
    for (const f of files) {
      const file = path.join('store', 'screenshots', f), bytes = readFileSync(file);
      const shot = (await api('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName: f, fileSize: statSync(file).size }, relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } } } })).data;
      for (const op of shot.attributes.uploadOperations) {
        const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
        const r = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
        if (!r.ok) throw new Error(`upload of ${f} answered ${r.status}`);
      }
      await api('PATCH', `/v1/appScreenshots/${shot.id}`, { data: { type: 'appScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(bytes).digest('hex') } } });
    }
    return `${files.length} uploaded`;
  });
}

// ---- review notes (contact details are Cristian's to type; they are kept when already there)
let contactMissing = true;
await step('Review notes', async () => {
  let d;
  try { d = (await api('GET', `/v1/appStoreVersions/${version.id}/appStoreReviewDetail`)).data; } catch (e) { if (e.status !== 404) throw e; }
  const attributes = { demoAccountRequired: cfg.review.demoAccountRequired, notes: cfg.review.notes };
  if (d) await api('PATCH', `/v1/appStoreReviewDetails/${d.id}`, { data: { type: 'appStoreReviewDetails', id: d.id, attributes } });
  else d = (await api('POST', '/v1/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: version.id } } } } })).data;
  const a = d.attributes || {};
  contactMissing = !(a.contactFirstName && a.contactLastName && a.contactPhone && a.contactEmail);
  return contactMissing ? 'contact details still empty' : 'contact details present';
});

// ---- submit
if (cfg.submit) {
  await step('Submit for review', async () => {
    // An earlier submission Apple sent back ("unresolved issues") is sent again as it is; a new one is only made when none is open.
    const all = (await api('GET', `/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&limit=20`)).data;
    console.log('      submissions: ' + all.map((x) => `${x.attributes.state} ${x.attributes.submittedDate ?? ''}`).join(' | '));
    for (const x of all) { try { const it = (await api('GET', `/v1/reviewSubmissions/${x.id}/items?limit=20`)).data; console.log(`      items of ${x.attributes.state}: ` + it.map((i) => `${i.attributes.state}${i.relationships?.appStoreVersion?.data ? ' (version)' : ''}`).join(' | ')); } catch (e) { console.log('      items: ' + e.message); } }
    try { const v = (await api('GET', `/v1/appStoreVersions/${version.id}?include=build`)); console.log('      version now: ' + JSON.stringify(v.data.attributes) + ' build: ' + JSON.stringify((v.included || []).map((b) => [b.attributes.version, b.attributes.processingState, b.attributes.expired]))); } catch (e) { console.log('      version: ' + e.message); }
    if (all.some((x) => ['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(x.attributes.state))) return 'already with Apple (waiting for review or in review), nothing sent';
    let sub = all.find((x) => x.attributes.state === 'UNRESOLVED_ISSUES') || all.find((x) => x.attributes.state === 'READY_FOR_REVIEW');
    if (!sub) sub = (await api('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: app.id } } } } })).data;
    if (sub.attributes.state !== 'UNRESOLVED_ISSUES') {
      try { await api('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: version.id } } } } }); }
      catch (e) { if (!/already/i.test(e.message)) throw e; }
    }
    const submit = async (id) => {
      // Apple refuses while freshly uploaded pictures are still being processed: wait and try again a few minutes.
      for (let i = 0; ; i++) {
        try { await api('PATCH', `/v1/reviewSubmissions/${id}`, { data: { type: 'reviewSubmissions', id, attributes: { submitted: true } } }); return; }
        catch (e) { if (i === 0) console.log('      RAW ' + String(e.raw).replace(/\s+/g, ' ')); if (i >= 2 || !/POST_PROCESSING|try again later/i.test(e.message)) throw e; console.log('      Apple says try again later, waiting a minute'); await sleep(60_000); }
      }
    };
    const addVersion = async (id) => {
      try { await api('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: version.id } } } } }); }
      catch (e) { if (!/already/i.test(e.message)) throw e; }
    };
    if (sub.attributes.state !== 'UNRESOLVED_ISSUES') { await submit(sub.id); return 'sent to Apple'; }
    // Sent back by Apple: first mark the rejected item as resolved and send the same submission again.
    try {
      const items = (await api('GET', `/v1/reviewSubmissions/${sub.id}/items?limit=20`)).data;
      for (const it of items) if (it.attributes.state === 'REJECTED') await api('PATCH', `/v1/reviewSubmissionItems/${it.id}`, { data: { type: 'reviewSubmissionItems', id: it.id, attributes: { resolved: true } } });
      await submit(sub.id);
      return 'sent to Apple again (same submission, marked resolved)';
    } catch (e) { console.log('      resolve and resend refused: ' + e.message + ' RAW ' + String(e.raw).replace(/\s+/g, ' ')); }
    // Otherwise close the old submission and send the version in a new one.
    await api('PATCH', `/v1/reviewSubmissions/${sub.id}`, { data: { type: 'reviewSubmissions', id: sub.id, attributes: { canceled: true } } });
    for (let i = 0; i < 20; i++) {
      const st = (await api('GET', `/v1/reviewSubmissions/${sub.id}`)).data.attributes.state;
      console.log('      old submission: ' + st);
      if (!['CANCELING', 'UNRESOLVED_ISSUES'].includes(st)) break;
      await sleep(15_000);
    }
    const open = (await api('GET', `/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=5`)).data[0];
    const fresh = open || (await api('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: app.id } } } } })).data;
    await addVersion(fresh.id);
    await submit(fresh.id);
    return 'sent to Apple in a new submission';
  });
}

console.log('\n==== SUMMARY ====');
for (const [s, n, m] of results) console.log(`${s.padEnd(5)} ${n}${m ? `: ${m}` : ''}`);
console.log(`TODO-BY-HAND App Privacy answers (no API for these)`);
if (contactMissing) console.log('TODO-BY-HAND Review contact: first name, last name, phone, email');
