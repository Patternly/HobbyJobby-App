// Ad-hoc live probe (run from GitHub): prints status, size and a snippet for each URL in PROBE (newline separated),
// and the answer of each Storefront query in GQL (separated by a line of ---).
const domain = process.env.SHOP ?? 'hobbyjobby.co.uk';
for (const u of (process.env.PROBE ?? '').split('\n').map((s) => s.trim()).filter(Boolean)) {
  try {
    const r = await fetch(u, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1' } });
    const t = await r.text();
    const tiles = (t.match(/class="[^"]*\bhj-shade\b/g) || []).length;
    console.log(`\n== ${u}\n   ${r.status} → ${r.url} · ${t.length} chars · ${tiles} shade tiles · title: ${(t.match(/<title>([^<]*)/) || [])[1] ?? ''}`);
    if (process.env.SNIP) console.log(t.replace(/\s+/g, ' ').slice(0, Number(process.env.SNIP)));
  } catch (e) { console.log(`\n== ${u}\n   FAILED ${e.message} ${e.cause?.code ?? ''}`); }
}
for (const q of (process.env.GQL ?? '').split('\n---\n').map((s) => s.trim()).filter(Boolean)) {
  const r = await fetch(`https://${domain}/api/2025-10/graphql.json`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) });
  console.log(`\n== ${q.replace(/\s+/g, ' ').slice(0, 120)}\n${(await r.text()).slice(0, Number(process.env.MAX ?? 6000))}`);
}
