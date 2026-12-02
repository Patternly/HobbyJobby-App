import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { BackBar, Btn, Chip, Gone, Loading, Problem, ProductCard, Sheet, T, shadow } from '../../components/ui';
import { shop } from '../../shopify/client';
import { isThread } from '../../shopify/layout';
import { COLLECTION } from '../../shopify/queries';
import { webFiltersToStorefront } from '../../shopify/routes';
import type { Filter, ProductCard as Card } from '../../shopify/types';
import { useTheme } from '../../theme/theme';

type Data = { collection: { title: string; description: string; products: { filters: Filter[]; pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: Card[] } } | null };

const SORTS = [
  { label: 'Featured', key: 'COLLECTION_DEFAULT', reverse: false },
  { label: 'Best selling', key: 'BEST_SELLING', reverse: false },
  { label: 'Newest', key: 'CREATED', reverse: true },
  { label: 'Price, low to high', key: 'PRICE', reverse: false },
  { label: 'Price, high to low', key: 'PRICE', reverse: true },
];

/** Range card: a whole thread range instead of hundreds of single colours (website: range cards). */
type Row = { kind: 'product'; p: Card } | { kind: 'range'; p: Card; count: number };

function collapseRanges(list: Card[]): Row[] {
  const rows: Row[] = [];
  const at = new Map<string, number>();
  for (const p of list) {
    if (isThread(p)) {
      const key = `${p.vendor}|${p.productType}`;
      const i = at.get(key);
      if (i !== undefined) { const r = rows[i]; if (r.kind === 'range') r.count++; else rows[i] = { kind: 'range', p: r.p, count: 2 }; continue; }
      at.set(key, rows.length);
    }
    rows.push({ kind: 'product', p });
  }
  return rows;
}

/** One screen for every collection, so every menu link works with no setup. */
export default function Collection() {
  const { handle, f } = useLocalSearchParams<{ handle: string; f?: string }>();
  const { c } = useTheme();
  const [sort, setSort] = useState(0);
  const [picked, setPicked] = useState<string[]>([]); // filter value inputs (JSON)
  const [sheet, setSheet] = useState<'' | 'filter' | 'sort'>('');
  const [data, setData] = useState<Data['collection']>(null);
  const [items, setItems] = useState<Card[]>([]);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [gone, setGone] = useState(false);
  const base = useMemo(() => webFiltersToStorefront(f), [f]);

  const load = useCallback(async (after: string | null) => {
    setLoading(true); setError(undefined);
    try {
      const s = SORTS[sort];
      const d = await shop<Data>(COLLECTION, { handle, first: 24, after, sortKey: s.key, reverse: s.reverse, filters: [...base, ...picked.map((x) => JSON.parse(x))] });
      if (!d.collection) { setGone(true); return; }
      setData(d.collection);
      // In the shop's own order, show what can be bought first (page by page, so nothing jumps while scrolling).
      const page = d.collection.products.nodes;
      const nodes = sort === 0 ? [...page.filter((x) => x.availableForSale), ...page.filter((x) => !x.availableForSale)] : page;
      setItems((old) => (after ? [...old, ...nodes] : nodes));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }, [handle, sort, picked, base]);

  useEffect(() => { load(null); }, [load]);

  const rows = useMemo(() => collapseRanges(items), [items]);
  const filters = (data?.products.filters ?? []).filter((x) => x.values.length > 1 && x.type !== 'PRICE_RANGE');
  const chosen = filters.flatMap((x) => x.values.filter((v) => picked.includes(v.input)).map((v) => ({ ...v, group: x.label })));
  const toggle = (input: string) => setPicked((p) => (p.includes(input) ? p.filter((x) => x !== input) : [...p, input]));

  if (gone) return <View style={{ flex: 1, backgroundColor: c.page }}><BackBar /><Gone what="collection" /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <FlatList
        data={rows}
        numColumns={2}
        keyExtractor={(r) => r.p.id}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 18 }}
        contentContainerStyle={{ gap: 16, paddingBottom: 60 }}
        onEndReachedThreshold={0.6}
        onEndReached={() => { if (!loading && data?.products.pageInfo.hasNextPage) load(data.products.pageInfo.endCursor); }}
        ListHeaderComponent={
          <View>
            <BackBar />
            <View style={{ paddingHorizontal: 18, paddingTop: 4 }}>
              <T display size={36} style={{ lineHeight: 38 }}>{data?.title ?? ' '}</T>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingTop: 14 }}>
              <View style={{ flex: 1 }}><Chip on icon="filter" label={chosen.length ? `Filters · ${chosen.length}` : 'Filters'} onPress={() => setSheet('filter')} /></View>
              <View style={{ flex: 1 }}><Chip icon="sort" label={sort ? SORTS[sort].label : 'Sort'} onPress={() => setSheet('sort')} /></View>
            </View>
            {chosen.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 18, paddingTop: 10 }}>
                {chosen.map((v) => (
                  <Pressable key={v.id} accessibilityLabel={`Remove ${v.label}`} onPress={() => toggle(v.input)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 14, borderRadius: 99, backgroundColor: c.tint }}>
                    <T heavy size={13}>{v.label}</T><Icon name="close" size={14} color={c.ink} stroke={3} />
                  </Pressable>
                ))}
              </ScrollView>
            )}
            {error ? <Problem text={error} onRetry={() => load(null)} /> : null}
            <View style={{ height: 16 }} />
          </View>
        }
        renderItem={({ item: r }) => (
          <View style={{ flex: 1, maxWidth: '50%' }}>
            {r.kind === 'product' ? <ProductCard p={r.p} width="100%" /> : (
              <Pressable accessibilityRole="link" onPress={() => router.push(`/product/${r.p.handle}?range=1`)}
                style={{ backgroundColor: c.tint, borderRadius: 22, padding: 14, gap: 6, aspectRatio: 0.78, justifyContent: 'flex-end', ...shadow(c) }}>
                <Icon name="spool" size={40} color={c.ink} />
                <T display size={20} style={{ lineHeight: 23 }}>{r.p.vendor} {r.p.productType}</T>
                <T heavy soft size={13}>See every colour</T>
              </Pressable>
            )}
          </View>
        )}
        ListFooterComponent={loading ? <Loading /> : !rows.length && !error ? (
          picked.length || base.length ? <T soft style={{ textAlign: 'center', padding: 30 }}>Nothing here with these filters.</T> : (
            // a collection with no products is usually a page on the website (conversion chart, free patterns)
            <View style={{ padding: 24, alignItems: 'center', gap: 12 }}>
              {!!data?.description && <T bold color={c.mid} style={{ textAlign: 'center', lineHeight: 21 }} numberOfLines={6}>{data.description}</T>}
              <T soft style={{ textAlign: 'center' }}>There are no products to list here right now.</T>
              <Btn label="Open this page on the website" kind="ink" onPress={() => router.push(`/web?url=${encodeURIComponent(`/collections/${handle}`)}`)} />
            </View>
          )
        ) : undefined}
      />

      <Sheet open={sheet === 'filter'} onClose={() => setSheet('')}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T display size={26} style={{ flex: 1 }}>Filters</T>
          <Pressable onPress={() => setPicked([])}><T heavy style={{ textDecorationLine: 'underline' }}>Clear</T></Pressable>
        </View>
        {filters.map((g) => (
          <View key={g.id}>
            <T heavy soft size={13} style={{ marginTop: 16, marginBottom: 4, letterSpacing: 1.2 }}>{g.label.toUpperCase()}</T>
            {g.values.slice(0, 30).map((v) => {
              const on = picked.includes(v.input);
              return (
                <Pressable key={v.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(v.input)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1.5, borderColor: c.line }}>
                  <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: c.ink, backgroundColor: on ? c.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {on && <Icon name="check" size={14} color={c.page} stroke={3.4} />}
                  </View>
                  <T heavy style={{ flex: 1 }}>{v.label}</T>
                  <T soft>{v.count}</T>
                </Pressable>
              );
            })}
          </View>
        ))}
        {!filters.length && <T soft style={{ marginTop: 12 }}>There are no filters for this collection.</T>}
        <Btn label="Show results" style={{ marginTop: 18 }} onPress={() => setSheet('')} />
      </Sheet>

      <Sheet open={sheet === 'sort'} onClose={() => setSheet('')}>
        <T display size={26}>Sort</T>
        {SORTS.map((s, i) => (
          <Pressable key={s.label} accessibilityRole="radio" accessibilityState={{ selected: sort === i }} onPress={() => { setSort(i); setSheet(''); }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1.5, borderColor: c.line }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: c.ink, backgroundColor: sort === i ? c.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {sort === i && <Icon name="check" size={14} color={c.page} stroke={3.4} />}
            </View>
            <T heavy>{s.label}</T>
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}
