import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import type { HomeSection } from '../../brands/types';
import { Icon, type IconName } from '../../components/Icon';
import { Chip, IconBtn, PatternlyCard, ProductCard, Promises, SectionHead, T, shadow } from '../../components/ui';
import { useCart } from '../../shopify/cart';
import { sized } from '../../shopify/img';
import { menuKind, useMenu } from '../../shopify/menu';
import { COLLECTION, collectionImages } from '../../shopify/queries';
import { toAppHref } from '../../shopify/routes';
import type { ProductCard as Card } from '../../shopify/types';
import { useShop } from '../../shopify/useShop';
import { useTheme } from '../../theme/theme';

const go = (href: string | null) => href && router.push(href as Href);

export default function Home() {
  const { c, dark, setMode } = useTheme();
  const { cart } = useCart();
  const top = useSafeAreaInsets().top;
  const [q, setQ] = useState('');
  return (
    <ScrollView style={{ backgroundColor: c.page }} contentContainerStyle={{ paddingBottom: 130 }}>
      <View style={{ backgroundColor: c.cream, paddingTop: top + 8, paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1, borderColor: c.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T display size={30} color={c.ink} style={{ flex: 1 }}>{brand.name}</T>
          <IconBtn name={dark ? 'sun' : 'moon'} label="Switch day or night" onPress={() => setMode(dark ? 'day' : 'night')} />
          <IconBtn name="bag" label="Basket" badge={cart?.totalQuantity} onPress={() => router.navigate('/basket')} />
        </View>
        <View style={[st.search, { backgroundColor: c.card, borderColor: c.ink }]}>
          <TextInput value={q} onChangeText={setQ} placeholder="Search kits, yarn, DMC 310" placeholderTextColor={c.soft} returnKeyType="search"
            onSubmitEditing={() => router.push(`/search?q=${encodeURIComponent(q)}`)} accessibilityLabel="Search"
            style={{ flex: 1, color: c.ink, fontFamily: brand.fonts.body, fontSize: 16 }} />
          <Pressable accessibilityLabel="Search" onPress={() => router.push(`/search?q=${encodeURIComponent(q)}`)} style={[st.sbtn, { backgroundColor: c.accent }]}>
            <Icon name="search" color={c.accentInk} size={20} stroke={2.4} />
          </Pressable>
        </View>
      </View>
      {brand.home.map((sec, i) => <Section key={i} sec={sec} />)}
    </ScrollView>
  );
}

function Section({ sec }: { sec: HomeSection }) {
  switch (sec.type) {
    case 'chips': return <MenuChips />;
    case 'hero': return <Hero title={sec.title} handles={sec.collections} />;
    case 'crafts': return <Crafts title={sec.title} items={sec.items} />;
    case 'banner': return <Banner match={sec.menuMatch} subtitle={sec.subtitle} />;
    case 'rail': return <Rail title={sec.title} handle={sec.collection} />;
    case 'promises': return <View style={{ paddingHorizontal: 18, marginTop: 26 }}><Promises /></View>;
    case 'tiles': return <Tiles title={sec.title} items={sec.items} />;
    case 'patternly': return <View style={{ paddingHorizontal: 18, marginTop: 28 }}><PatternlyCard title={sec.title} text="" /></View>;
    case 'brands': return (
      <>
        <SectionHead title={sec.title} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 18 }}>
          {sec.items.map((b) => <Chip key={b.label} label={b.label} onPress={() => go(b.href)} />)}
        </ScrollView>
      </>
    );
  }
}

/** Pills under the search, built from the live menu (sale first), so they follow menu edits. */
function MenuChips() {
  const { items } = useMenu();
  const sorted = [...items].sort((a, b) => Number(!!menuKind(b.title)) - Number(!!menuKind(a.title)));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 18, paddingTop: 14 }}>
      {sorted.map((it) => {
        const k = menuKind(it.title);
        const href = toAppHref(it.url) ?? (it.items?.length ? `/menu/${encodeURIComponent(it.id)}` : null);
        return <Chip key={it.id} label={it.title} sale={k === 'black' || k === 'sale'} onPress={() => go(href)} />;
      })}
    </ScrollView>
  );
}

type ColImg = { handle: string; image: { url: string } | null; products: { nodes: { featuredImage: { url: string } | null }[] } } | null;
function useCollectionImages(handles: string[]) {
  const { data } = useShop<Record<string, ColImg>>(handles.length ? collectionImages(handles) : null);
  return (h: string) => {
    const n = Object.values(data ?? {}).find((x) => x?.handle === h);
    return n?.image?.url ?? n?.products.nodes[0]?.featuredImage?.url;
  };
}

function Hero({ title, handles }: { title: string; handles: string[] }) {
  const { c } = useTheme();
  const img = useCollectionImages(handles);
  const box = [
    { left: 0, top: 0, width: '57%', height: '76%' },
    { right: 0, top: '4%', width: '40%', height: '44%' },
    { right: 0, bottom: 0, width: '40%', height: '46%' },
  ] as const;
  return (
    <View style={{ paddingHorizontal: 18, paddingTop: 22 }}>
      <T display size={50} style={{ lineHeight: 50 }}>{title}</T>
      <View style={{ height: 300, marginTop: 18 }}>
        {handles.slice(0, 3).map((h, i) => (
          <Pressable key={h} accessibilityRole="link" onPress={() => router.push(`/collection/${h}`)}
            style={[{ position: 'absolute', borderRadius: i ? 22 : 26, overflow: 'hidden', backgroundColor: c.tint, ...shadow(c) }, box[i]]}>
            {img(h) && <Image source={sized(img(h), i ? 220 : 360)} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} priority="high" cachePolicy="memory-disk" />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Crafts({ title, items }: { title: string; items: { label: string; emblem: string; href: string }[] }) {
  const { c } = useTheme();
  const tints = brand.menuTints;
  return (
    <>
      <SectionHead title={title} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 18 }}>
        {items.map((it, i) => (
          <Pressable key={it.label} accessibilityRole="link" onPress={() => go(it.href)} style={{ width: 86, alignItems: 'center', gap: 8 }}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: tints[i % tints.length][0], alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={it.emblem as IconName} size={36} color={tints[i % tints.length][1]} />
            </View>
            <T heavy size={13} style={{ textAlign: 'center' }} color={c.ink}>{it.label}</T>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
}

/** Shows only while the website menu has the matching link (e.g. Black Friday); disappears with it. */
function Banner({ match, subtitle }: { match: string; subtitle: string }) {
  const { c } = useTheme();
  const { items } = useMenu();
  const it = items.find((x) => x.title.toLowerCase().includes(match));
  if (!it) return null;
  return (
    <View style={{ paddingHorizontal: 18, marginTop: 28 }}>
      <Pressable accessibilityRole="link" onPress={() => go(toAppHref(it.url))} style={{ backgroundColor: c.sale, borderRadius: 20, padding: 20, minHeight: 116, gap: 6 }}>
        <T display size={34} color="#fff" style={{ lineHeight: 36 }}>{it.title}</T>
        <T bold size={14} color="#FFE1DC">{subtitle}</T>
      </Pressable>
    </View>
  );
}

function Rail({ title, handle }: { title: string; handle: string }) {
  const { data } = useShop<{ collection: { products: { nodes: Card[] } } | null }>(COLLECTION, { handle, first: 14, sortKey: 'CREATED', reverse: true });
  const list = (data?.collection?.products.nodes ?? []).filter((p) => p.availableForSale);
  return (
    <>
      <SectionHead title={title} action="See all" onAction={() => router.push(`/collection/${handle}`)} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 18, paddingBottom: 6 }}>
        {list.map((p) => <ProductCard key={p.id} p={p} />)}
      </ScrollView>
    </>
  );
}

function Tiles({ title, items }: { title: string; items: { label: string; collection: string; wide?: boolean }[] }) {
  const { c } = useTheme();
  const img = useCollectionImages(items.map((i) => i.collection));
  return (
    <>
      <SectionHead title={title} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 18 }}>
        {items.map((it) => (
          <Pressable key={it.label} accessibilityRole="link" onPress={() => router.push(`/collection/${it.collection}`)}
            style={{ width: it.wide ? '100%' : '47.5%', height: it.wide ? 190 : 170, borderRadius: 24, overflow: 'hidden', backgroundColor: c.tint, ...shadow(c) }}>
            {img(it.collection) && <Image source={sized(img(it.collection), it.wide ? 400 : 200)} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" />}
            <View style={{ position: 'absolute', left: 10, bottom: 10, backgroundColor: '#FFF8EA', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 7 }}>
              <T display size={it.wide ? 20 : 17} color="#2B2118">{it.label}</T>
            </View>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const st = StyleSheet.create({
  search: { marginTop: 12, height: 50, borderRadius: 999, borderWidth: 2, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 5, gap: 10 },
  sbtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
