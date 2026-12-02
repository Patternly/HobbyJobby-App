import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand, showTitle } from '../../brands';
import { Icon } from '../../components/Icon';
import { ShadePicker } from '../../components/ShadePicker';
import { Btn, FreeBar, Loading, PatternlyCard, Gone, Problem, ProductCard, Promises, Qty, SectionHead, T, shadow } from '../../components/ui';
import { useCart } from '../../shopify/cart';
import { sized } from '../../shopify/img';
import { money } from '../../shopify/client';
import { chooseLayout, kitFacts } from '../../shopify/layout';
import { PRODUCT, RECOMMEND } from '../../shopify/queries';
import type { Product, ProductCard as Card, Variant } from '../../shopify/types';
import { useShop } from '../../shopify/useShop';
import { useTheme } from '../../theme/theme';

/** Every product opens here; the layout (kit, thread range, colours, fabric, plain) is picked from the product. */
export default function ProductScreen() {
  const { handle, range } = useLocalSearchParams<{ handle: string; range?: string }>();
  const { c } = useTheme();
  const { data, error, loading, reload } = useShop<{ product: Product | null }>(PRODUCT, { handle });
  const p = data?.product;
  if (!p) {
    return (
      <View style={{ flex: 1, backgroundColor: c.page }}>
        <TopButtons />
        <View style={{ paddingTop: 120 }}>{loading ? <Loading /> : error ? <Problem text={error} onRetry={reload} /> : <Gone what="product" />}</View>
      </View>
    );
  }
  const layout = chooseLayout(p);
  if (layout === 'range') {
    return (
      <View style={{ flex: 1, backgroundColor: c.page }}>
        <ShadePicker product={p} preselect={range !== '1'} header={<RangeTop p={p} />} />
        <TopButtons />
      </View>
    );
  }
  return <Buyable p={p} layout={layout} />;
}

function TopButtons() {
  const { c } = useTheme();
  const top = useSafeAreaInsets().top;
  return (
    <View style={{ position: 'absolute', top: top + 6, left: 14 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', ...shadow(c) }}>
        <Icon name="left" size={20} color={c.ink} stroke={2.4} />
      </Pressable>
    </View>
  );
}

/** Range page: "DMC Stranded Cotton", N colours, price per skein, then every colour. No single colour first. */
function RangeTop({ p }: { p: Product }) {
  const top = useSafeAreaInsets().top;
  return (
    <View style={{ paddingTop: top + 62, paddingHorizontal: 18 }}>
      <T display size={34} style={{ lineHeight: 36 }}>{`${p.vendor} ${p.productType || ''}`.trim()}</T>
    </View>
  );
}

function Gallery({ p, variant }: { p: Product; variant?: Variant }) {
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  const imgs = p.images.nodes.length ? p.images.nodes : p.featuredImage ? [p.featuredImage] : [];
  const list = variant?.image && !imgs.some((x) => x.url === variant.image!.url) ? [variant.image, ...imgs] : imgs;
  return (
    <View style={{ backgroundColor: '#fff', height: width }}>
      <FlatList data={list} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(x, k) => x.url + k}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
        initialNumToRender={1} windowSize={3}
        renderItem={({ item, index }) => <Image source={sized(item.url, width)} style={{ width, height: width }} contentFit="contain" accessibilityLabel={item.altText ?? p.title}
          priority={index === 0 ? 'high' : 'low'} cachePolicy="memory-disk" transition={120} />} />
      {list.length > 1 && (
        <View style={{ position: 'absolute', right: 14, bottom: 14, backgroundColor: 'rgba(43,33,24,0.82)', borderRadius: 99, paddingHorizontal: 11, paddingVertical: 5 }}>
          <T heavy size={13} color="#FFF8EA">{i + 1} / {list.length}</T>
        </View>
      )}
    </View>
  );
}

function Buyable({ p, layout }: { p: Product; layout: ReturnType<typeof chooseLayout> }) {
  const { c } = useTheme();
  const cart = useCart();
  const bottom = useSafeAreaInsets().bottom;
  const variants = p.variants.nodes;
  const [vid, setVid] = useState(() => (variants.find((v) => v.availableForSale) ?? variants[0])?.id);
  const [qty, setQty] = useState(1);
  const v = variants.find((x) => x.id === vid) ?? variants[0];
  const price = Number(v?.price.amount ?? 0);
  const was = Number(v?.compareAtPrice?.amount ?? 0);
  const facts = layout === 'kit' ? kitFacts(p.description) : null;
  const sub = Number(cart.cart?.cost.subtotalAmount.amount ?? 0);
  const showPat = brand.showPatternly?.({ productType: p.productType, title: p.title, tags: p.tags }) ?? false;
  const { data: rec } = useShop<{ productRecommendations: Card[] | null }>(RECOMMEND, { id: p.id });
  const also = (rec?.productRecommendations ?? []).filter((x) => x.availableForSale).slice(0, 10);

  const add = () => v && cart.add([{ merchandiseId: v.id, quantity: qty }], {
    title: showTitle(p), sub: variants.length > 1 ? `${v.title} · ${qty} ×` : `${p.vendor} · ${qty} ×`, image: (v.image ?? p.featuredImage)?.url,
  });

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <Gallery p={p} variant={v} />
        <View style={{ paddingHorizontal: 18, paddingTop: 18, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <View style={{ backgroundColor: c.tint, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 }}><T heavy size={13}>{p.vendor}</T></View>
            <T bold soft size={13}>{[p.productType, v?.sku].filter(Boolean).join(' · ')}</T>
          </View>
          <T display size={32} style={{ lineHeight: 35 }}>{showTitle(p)}</T>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
            <T display size={30} color={was > price ? c.sale : c.ink}>{money(price)}</T>
            {was > price && <T bold soft size={16} style={{ textDecorationLine: 'line-through' }}>{money(was)}</T>}
            <T heavy size={14} color={v?.availableForSale ? c.green : c.sale}>{v?.availableForSale ? 'In stock' : 'Sold out'}</T>
          </View>

          {facts && (facts.size || facts.colours || facts.stitches) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {[[facts.size, 'Finished size'], [facts.colours, 'Colours'], [facts.stitches, 'Stitches'], [facts.fabric, 'Fabric']].filter(([x]) => x).map(([val, label]) => (
                <View key={label} style={{ width: '47.5%', backgroundColor: c.card, borderRadius: 20, padding: 14, ...shadow(c) }}>
                  <T display size={String(val).length > 9 ? 18 : 24} numberOfLines={2}>{val}</T><T heavy soft size={13}>{label}</T>
                </View>
              ))}
            </View>
          )}
          {facts?.skill ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <T heavy size={14}>Skill</T>
              <View style={{ flexDirection: 'row', gap: 5 }}>{[1, 2, 3, 4, 5].map((n) => <View key={n} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: n <= facts.skill! ? c.accent : c.line }} />)}</View>
              <T heavy soft size={14}>{facts.skill} of 5</T>
            </View>
          ) : null}

          {variants.length > 1 && <VariantChooser p={p} layout={layout} value={vid} onChange={setVid} />}
          {layout === 'fabric' && <FabricCalc />}

          <FreeBar subtotal={sub} />
          <Promises />
          {showPat && <PatternlyCard title={layout === 'kit' ? 'Open this chart on your phone' : 'Turn a photo into a chart'} />}
          {!!p.description && <Fold title="Description" text={p.description} open />}
          <Fold title="Delivery" link="/policies/shipping-policy" />
          <Fold title="Returns" link="/policies/refund-policy" />
          <Fold title="Need help?" link="/pages/contact" last />
        </View>
        {also.length > 0 && <>
          <SectionHead title="You may also like" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 18 }}>
            {also.map((x) => <ProductCard key={x.id} p={x} width={140} />)}
          </ScrollView>
        </>}
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.bar, borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 16, paddingTop: 12, paddingBottom: bottom + 12, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Qty value={qty} onChange={setQty} />
        <Btn style={{ flex: 1 }} label={v?.availableForSale ? `Add to basket · ${money(price * qty)}` : 'Sold out'} disabled={!v?.availableForSale} busy={cart.busy} onPress={add} />
      </View>
      {cart.error ? <View style={{ position: 'absolute', left: 16, right: 16, bottom: bottom + 90, backgroundColor: c.sale, borderRadius: 16, padding: 12 }}><T heavy color="#fff">{cart.error}</T></View> : null}
      <TopButtons />
    </View>
  );
}

/** Yarn and other many-colour products: one round swatch chooser (website: LoveCrafts style). */
function VariantChooser({ p, layout, value, onChange }: { p: Product; layout: string; value?: string; onChange: (id: string) => void }) {
  const { c } = useTheme();
  const [all, setAll] = useState(false);
  const opt = p.options[0];
  const sw = (v: Variant) => p.options[0]?.optionValues.find((o) => o.name === v.selectedOptions[0]?.value)?.swatch?.color;
  const list = all ? p.variants.nodes : p.variants.nodes.slice(0, 24);
  const cur = p.variants.nodes.find((x) => x.id === value);
  if (layout === 'colours') {
    return (
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T heavy size={16}>{opt?.name ?? 'Colour'}: {cur?.title}</T>
          <T bold soft size={13}>{p.variants.nodes.length} colours</T>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
          {list.map((x) => (
            <Pressable key={x.id} accessibilityLabel={x.title} onPress={() => onChange(x.id)}
              style={{ width: '13.5%', aspectRatio: 1, borderRadius: 99, overflow: 'hidden', backgroundColor: sw(x) ?? c.tint, borderWidth: x.id === value ? 3 : 0, borderColor: c.ink, opacity: x.availableForSale ? 1 : 0.45 }}>
              {!sw(x) && x.image && <Image source={sized(x.image.url, 56)} style={{ width: '100%', height: '100%' }} contentFit="cover" recyclingKey={x.id} cachePolicy="memory-disk" />}
            </Pressable>
          ))}
        </View>
        {!all && p.variants.nodes.length > 24 && <Btn kind="line" label={`Show all ${p.variants.nodes.length} colours`} style={{ marginTop: 14, height: 46 }} onPress={() => setAll(true)} />}
      </View>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      {p.options.map((o, oi) => (
        <View key={o.name}>
          <T heavy size={15} style={{ marginBottom: 8 }}>{o.name}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {o.optionValues.map((ov) => {
              const target = p.variants.nodes.find((x) => x.selectedOptions.every((so, k) => (k === oi ? so.value === ov.name : so.value === cur?.selectedOptions[k]?.value)))
                ?? p.variants.nodes.find((x) => x.selectedOptions[oi]?.value === ov.name);
              const on = cur?.selectedOptions[oi]?.value === ov.name;
              return (
                <Pressable key={ov.name} onPress={() => target && onChange(target.id)}
                  style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 99, borderWidth: 2, borderColor: c.ink, backgroundColor: on ? c.ink : 'transparent', justifyContent: 'center', opacity: target?.availableForSale === false ? 0.5 : 1 }}>
                  <T heavy size={15} color={on ? c.page : c.ink}>{ov.name}</T>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/** "What size do I need?": design stitches ÷ fabric count, plus 5 cm border each side (website calculator). */
function FabricCalc() {
  const { c } = useTheme();
  const [w, setW] = useState(150);
  const [h, setH] = useState(100);
  const [count, setCount] = useState(14);
  const cm = (st: number) => Math.ceil((st / count) * 2.54 + 10);
  return (
    <View style={{ backgroundColor: c.tint, borderRadius: 22, padding: 16, gap: 10 }}>
      <T display size={20}>What size do I need?</T>
      {[['Stitches wide', w, setW, 10], ['Stitches high', h, setH, 10], ['Fabric count', count, setCount, 1]].map(([label, val, set, step]) => (
        <View key={label as string} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T heavy style={{ flex: 1 }}>{label as string}</T>
          <Qty small value={val as number} onChange={(n) => (set as (x: number) => void)(Math.max(1, n === (val as number) + 1 ? (val as number) + (step as number) : n === (val as number) - 1 ? (val as number) - (step as number) : n))} />
        </View>
      ))}
      <T heavy size={16}>You need about {cm(w)} × {cm(h)} cm</T>
      <T soft size={13}>Includes 5 cm spare on every side for framing.</T>
    </View>
  );
}

function Fold({ title, text, link, open, last }: { title: string; text?: string; link?: string; open?: boolean; last?: boolean }) {
  const { c } = useTheme();
  const [o, setO] = useState(!!open);
  return (
    <View style={{ borderTopWidth: 1.5, borderBottomWidth: last ? 1.5 : 0, borderColor: c.line }}>
      <Pressable accessibilityRole="button" onPress={() => (link ? router.push(`/web?url=${encodeURIComponent(link)}`) : setO(!o))}
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 }}>
        <T heavy size={16}>{title}</T>
        <Icon name={link ? 'right' : o ? 'minus' : 'plus'} size={18} color={c.ink} stroke={2.4} />
      </Pressable>
      {o && text ? <T color={c.mid} style={{ paddingBottom: 16, lineHeight: 22 }}>{text}</T> : null}
    </View>
  );
}
