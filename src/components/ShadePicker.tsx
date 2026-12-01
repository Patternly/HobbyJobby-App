import { Image } from 'expo-image';
import { memo, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../brands';
import { money } from '../shopify/client';
import { useCart } from '../shopify/cart';
import { sized } from '../shopify/img';
import { loadShades, shadeNumber } from '../shopify/shades';
import type { Product, Shade } from '../shopify/types';
import { useTheme } from '../theme/theme';
import { Icon } from './Icon';
import { Btn, Chip, Loading, Problem, Sheet, T, shadow } from './ui';

const RANGES: Record<string, { l: string; n: string[] }[]> = require('../brands/data/thread-ranges.json');

/**
 * Colour wall for a thread range (shared by both brands). Tapping only SELECTS a colour;
 * −/+ in the picked strip for more; nothing goes to the basket until "Add to basket".
 * Sold-out colours keep their full colour with a slash.
 */
export function ShadePicker({ product, preselect, header }: { product: Product; preselect?: boolean; header: ReactNode }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const bottom = useSafeAreaInsets().bottom;
  const cart = useCart();
  const [shades, setShades] = useState<Shade[] | null>(null);
  const [err, setErr] = useState<string>();
  const [sel, setSel] = useState<Record<string, number>>({});
  const [q, setQ] = useState('');
  const [range, setRange] = useState('All');
  const [size, setSize] = useState<'S' | 'M' | 'L'>('M');
  const [paste, setPaste] = useState<string | null>(null);
  const [showPicked, setShowPicked] = useState(false);

  useEffect(() => {
    let on = true;
    loadShades(product).then((s) => {
      if (!on) return;
      setShades(s);
      if (preselect) {
        const own = product.variants.nodes[0]?.id;
        if (own && s.some((x) => x.variantId === own)) setSel({ [own]: 1 });
      }
    }).catch((e) => on && setErr(String(e)));
    return () => { on = false; };
  }, [product, preselect]);

  const ranges = useMemo(() => {
    const key = Object.keys(RANGES).find((k) => k.toLowerCase() === product.vendor.toLowerCase());
    return key && /stranded|mouline|cotton/i.test(product.productType + product.title) ? RANGES[key] : [];
  }, [product]);

  const list = useMemo(() => {
    if (!shades) return [];
    const r = ranges.find((x) => x.l === range);
    const needle = q.trim().toLowerCase();
    return shades.filter((s) => {
      const n = shadeNumber(s.label).toUpperCase();
      if (r && !r.n.includes(n)) return false;
      return !needle || n.toLowerCase().startsWith(needle) || s.label.toLowerCase().includes(needle);
    });
  }, [shades, q, range, ranges]);

  const cols = size === 'S' ? 7 : size === 'L' ? 4 : 5;
  const tile = (width - 36 - (cols - 1) * 8) / cols;
  const byId = useMemo(() => new Map((shades ?? []).map((s) => [s.variantId, s])), [shades]);
  const picked = Object.entries(sel).filter(([, n]) => n > 0);
  const skeins = picked.reduce((t, [, n]) => t + n, 0);
  const total = picked.reduce((t, [id, n]) => t + (byId.get(id)?.price ?? 0) * n, 0);
  const minPrice = shades?.length ? Math.min(...shades.map((s) => s.price).filter((p) => p > 0)) : 0;

  const tap = useCallback((s: Shade) => s.available && setSel((o) => { const n = { ...o }; if (n[s.variantId]) delete n[s.variantId]; else n[s.variantId] = 1; return n; }), []);
  const bump = (id: string, d: number) => setSel((o) => { const n = { ...o, [id]: Math.max(0, (o[id] ?? 0) + d) }; if (!n[id]) delete n[id]; return n; });
  const doPaste = () => {
    const want = new Set((paste ?? '').split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean));
    const n = { ...sel };
    for (const s of shades ?? []) if (s.available && want.has(shadeNumber(s.label).toUpperCase())) n[s.variantId] = n[s.variantId] || 1;
    setSel(n); setPaste(null);
  };
  const addAll = async () => {
    const first = byId.get(picked[0][0]);
    await cart.add(picked.map(([id, n]) => ({ merchandiseId: id, quantity: n })), {
      title: picked.length === 1 ? first?.name ?? product.title : `${picked.length} colours`,
      sub: `${product.title} · ${skeins} ${skeins === 1 ? 'skein' : 'skeins'}`,
      image: first?.image ?? first?.tiny,
    });
    if (!cart.error) setSel({});
  };

  return (
    <View style={{ flex: 1 }}>
    <FlatList
      key={cols}
      data={list}
      numColumns={cols}
      keyExtractor={(x) => x.variantId}
      columnWrapperStyle={{ gap: 8, paddingHorizontal: 18 }}
      contentContainerStyle={{ gap: 8, paddingBottom: 220 }}
      initialNumToRender={cols * 6}
      maxToRenderPerBatch={cols * 4}
      windowSize={7}
      removeClippedSubviews
      extraData={sel}
      ListHeaderComponent={<>
      {header}
      {err ? <Problem text={err} /> : !shades ? <Loading /> : <>
      <T bold soft size={14.5} style={{ paddingHorizontal: 18, marginTop: 8 }}>
        {shades.length} colours{minPrice ? ` · ${money(minPrice)} each` : ''}
      </T>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 18, marginTop: 14 }}>
        <View style={{ flex: 1, height: 46, borderRadius: 999, borderWidth: 2, borderColor: c.ink, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8 }}>
          <Icon name="search" size={18} color={c.ink} stroke={2.4} />
          <TextInput value={q} onChangeText={setQ} placeholder="Number, e.g. 310" placeholderTextColor={c.soft} accessibilityLabel="Find a colour"
            style={{ flex: 1, color: c.ink, fontFamily: brand.fonts.body, fontSize: 16 }} autoCorrect={false} autoCapitalize="characters" />
        </View>
        <Chip icon="copy" label="Paste list" onPress={() => setPaste('')} />
      </View>
      {ranges.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 18, marginTop: 12 }}>
          {['All', ...ranges.map((r) => r.l)].map((l) => <Chip key={l} label={l} on={range === l} onPress={() => setRange(l)} />)}
        </ScrollView>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 18, marginTop: 12 }}>
        <View style={{ flexDirection: 'row', backgroundColor: c.tint, borderRadius: 99, padding: 3 }}>
          {(['S', 'M', 'L'] as const).map((z) => (
            <Pressable key={z} accessibilityLabel={`Tile size ${z}`} onPress={() => setSize(z)}
              style={{ height: 36, paddingHorizontal: 14, borderRadius: 99, justifyContent: 'center', backgroundColor: size === z ? c.card : 'transparent' }}>
              <T heavy size={13} color={size === z ? c.ink : c.soft}>{z}</T>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ height: 6 }} />
      </>}
      </>}
      renderItem={({ item, index }) => <Tile s={item} n={sel[item.variantId] ?? 0} size={tile} first={index < cols * 6} onTap={tap} />}
      ListEmptyComponent={shades && !err ? <T heavy soft style={{ textAlign: 'center', padding: 40 }}>No colour with that number</T> : undefined}
    />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.bar, borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, gap: 8 }}>
        {picked.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Show the ${picked.length} picked colours`} onPress={() => setShowPicked(true)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.card, borderRadius: 99, padding: 5, paddingRight: 14, ...shadow(c) }}>
            <View style={{ flexDirection: 'row' }}>
              {picked.slice(0, 7).map(([id], i) => {
                const s = byId.get(id);
                const src = s?.tiny ?? sized(s?.image, 30);
                return <View key={id} style={{ width: 30, height: 30, borderRadius: 15, marginLeft: i ? -9 : 0, borderWidth: 2, borderColor: c.card, backgroundColor: c.tint, overflow: 'hidden' }}>
                  {src ? <Image source={src} style={{ width: '100%', height: '100%' }} cachePolicy="memory-disk" /> : null}
                </View>;
              })}
            </View>
            <T heavy size={14} style={{ flex: 1 }} numberOfLines={1}>{picked.length > 7 ? `+${picked.length - 7} more · ` : ''}See picked colours</T>
            <View style={{ transform: [{ rotate: '-90deg' }] }}><Icon name="right" size={18} color={c.ink} stroke={2.6} /></View>
          </Pressable>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: bottom }}>
          <View style={{ flex: 1 }}>
            <T heavy size={15}>{picked.length ? `${picked.length} colours · ${skeins} skeins · ${money(total)}` : 'No colours picked yet'}</T>
            <T bold soft size={12.5}>Tap colours to pick them</T>
          </View>
          <Btn label="Add to basket" disabled={!picked.length} busy={cart.busy} onPress={addAll} />
        </View>
      </View>

      <Sheet open={showPicked && picked.length > 0} onClose={() => setShowPicked(false)}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T display size={26} style={{ flex: 1 }}>Picked colours</T>
          <Pressable accessibilityRole="button" onPress={() => { setSel({}); setShowPicked(false); }} hitSlop={8}><T heavy style={{ textDecorationLine: 'underline' }}>Clear all</T></Pressable>
        </View>
        <T bold soft style={{ marginTop: 4, marginBottom: 8 }}>{picked.length} colours · {skeins} skeins · {money(total)}</T>
        {picked.map(([id, n]) => {
          const s = byId.get(id);
          const src = s?.tiny ?? sized(s?.image, 44);
          return (
            <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: c.line }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, overflow: 'hidden', backgroundColor: c.tint }}>{src ? <Image source={src} style={{ width: '100%', height: '100%' }} cachePolicy="memory-disk" /> : null}</View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T heavy size={15}>{s ? shadeNumber(s.label) : ''}</T>
                <T bold soft size={12.5} numberOfLines={1}>{s ? `${s.name} · ${money(s.price * n)}` : ''}</T>
              </View>
              <Pressable accessibilityLabel="One less" onPress={() => bump(id, -1)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name="minus" size={15} color={c.ink} stroke={2.6} /></Pressable>
              <T heavy size={15} style={{ minWidth: 22, textAlign: 'center' }}>{n}</T>
              <Pressable accessibilityLabel="One more" onPress={() => bump(id, 1)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={15} color={c.ink} stroke={2.6} /></Pressable>
              <Pressable accessibilityLabel={`Remove ${s ? shadeNumber(s.label) : 'colour'}`} onPress={() => bump(id, -n)} hitSlop={6} style={{ width: 30, alignItems: 'center' }}><Icon name="close" size={16} color={c.soft} stroke={2.6} /></Pressable>
            </View>
          );
        })}
        <Btn label={`Add ${skeins} to basket`} style={{ marginTop: 16 }} busy={cart.busy} onPress={async () => { await addAll(); setShowPicked(false); }} />
      </Sheet>

      <Sheet open={paste !== null} onClose={() => setPaste(null)}>
        <T display size={26}>Paste your chart's shade list</T>
        <T bold color={c.mid} style={{ marginTop: 6, marginBottom: 12 }}>Any order, commas or new lines. We pick them all for you.</T>
        <TextInput multiline value={paste ?? ''} onChangeText={setPaste} accessibilityLabel="Shade numbers" placeholder="310, 321, 3865" placeholderTextColor={c.soft}
          style={{ minHeight: 110, borderRadius: 18, borderWidth: 2, borderColor: c.ink, backgroundColor: c.card, color: c.ink, padding: 14, fontSize: 16, fontFamily: brand.fonts.bodyBold, textAlignVertical: 'top' }} />
        <Btn label="Pick these colours" style={{ marginTop: 14 }} onPress={doPaste} />
      </Sheet>
    </View>
  );
}


/**
 * One colour tile. Pictures are asked for at tile size, the first screenful with high priority,
 * the rest only when they scroll near (the list renders rows as they come), so the wall fills
 * from the top down instead of all 500 pictures racing at once.
 */
const Tile = memo(function Tile({ s, n, size, first, onTap }: { s: Shade; n: number; size: number; first: boolean; onTap: (s: Shade) => void }) {
  const { c } = useTheme();
  const src = sized(s.image ?? s.tiny, size);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${s.name}${s.available ? '' : ', sold out'}`} onPress={() => onTap(s)} style={{ width: size }}>
      <View style={{ width: size, height: size, borderRadius: 14, overflow: 'hidden', backgroundColor: c.tint, borderWidth: n ? 3 : 0, borderColor: c.ink }}>
        {src && <Image source={src} placeholder={s.tiny && s.image ? s.tiny : undefined} style={{ width: '100%', height: '100%' }} contentFit="cover"
          recyclingKey={s.variantId} cachePolicy="memory-disk" priority={first ? 'high' : 'normal'} transition={80} />}
        {!s.available && <View style={{ position: 'absolute', left: -4, right: -4, top: '50%', height: 3, backgroundColor: c.ink, transform: [{ rotate: '-45deg' }] }} />}
        {n > 0 && <View style={{ position: 'absolute', top: 4, right: 4, minWidth: 24, height: 24, borderRadius: 12, backgroundColor: '#2B2118', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><T heavy size={12} color="#F2B807">{n}</T></View>}
      </View>
      <T heavy size={11} color={c.mid} numberOfLines={1} style={{ marginTop: 4 }}>{shadeNumber(s.label)}</T>
    </Pressable>
  );
});
