import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand, showTitle } from '../brands';
import { money } from '../shopify/client';
import { sized } from '../shopify/img';
import { PRODUCT } from '../shopify/queries';
import { prefetch } from '../shopify/useShop';
import type { ProductCard as Card } from '../shopify/types';
import { useTheme } from '../theme/theme';
import { Icon, emblemFor, type IconName } from './Icon';

export function T({ children, style, display, heavy, bold, soft, size, numberOfLines, color }: {
  children: ReactNode; style?: StyleProp<TextStyle>; display?: boolean; heavy?: boolean; bold?: boolean; soft?: boolean; size?: number; numberOfLines?: number; color?: string;
}) {
  const { c, f } = useTheme();
  const fontFamily = display ? f.display : heavy ? f.bodyHeavy : bold ? f.bodyBold : f.body;
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: color ?? (soft ? c.soft : c.ink), fontFamily, fontSize: size ?? 15, letterSpacing: display ? -0.4 : 0 }, style]}>
      {children}
    </Text>
  );
}

export function Btn({ label, onPress, kind = 'accent', icon, style, disabled, busy }: {
  label: string; onPress?: () => void; kind?: 'accent' | 'ink' | 'line'; icon?: IconName; style?: StyleProp<ViewStyle>; disabled?: boolean; busy?: boolean;
}) {
  const { c } = useTheme();
  const bg = kind === 'accent' ? c.accent : kind === 'ink' ? c.ink : 'transparent';
  const fg = kind === 'accent' ? c.accentInk : kind === 'ink' ? c.page : c.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled || busy}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: kind === 'line' ? c.ink : bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <>
        <T heavy size={16} color={fg}>{label}</T>
        {icon && <Icon name={icon} size={18} color={fg} stroke={2.4} />}
      </>}
    </Pressable>
  );
}

export function Chip({ label, on, sale, onPress, icon, dot }: { label: string; on?: boolean; sale?: boolean; onPress?: () => void; icon?: IconName; dot?: string }) {
  const { c } = useTheme();
  const bg = on ? c.ink : sale ? c.sale : c.card;
  const fg = on ? c.page : sale ? '#fff' : c.ink;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.chip, { backgroundColor: bg, borderColor: on ? c.ink : sale ? c.sale : c.line }]}>
      {dot && <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: dot }} />}
      {icon && <Icon name={icon} size={17} color={fg} stroke={2.4} />}
      <T heavy size={14} color={fg}>{label}</T>
    </Pressable>
  );
}

export function IconBtn({ name, label, onPress, filled, badge }: { name: IconName; label: string; onPress?: () => void; filled?: boolean; badge?: number }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={[s.ibtn, filled && { backgroundColor: c.card, ...shadow(c) }]}>
      <Icon name={name} color={c.ink} size={22} />
      {!!badge && <View style={[s.badge, { backgroundColor: c.sale }]}><T heavy size={11} color="#fff">{badge}</T></View>}
    </Pressable>
  );
}

export const shadow = (c: { ink: string }) => ({ shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 3 });

export function priceOf(p: Card) {
  const now = Number(p.priceRange.minVariantPrice.amount);
  const was = Number(p.compareAtPriceRange?.maxVariantPrice?.amount ?? 0);
  return { now, was: was > now ? was : 0 };
}

/** Square product card on white, whole picture shown (website: hj-card). Sold-out products are never offered in rails. */
export const ProductCard = memo(function ProductCard({ p, width, facts }: { p: Card; width?: number | `${number}%`; facts?: string[] }) {
  const { c } = useTheme();
  const { now, was } = priceOf(p);
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={p.title} onPressIn={() => prefetch(PRODUCT, { handle: p.handle })} onPress={() => router.push(`/product/${p.handle}`)}
      style={({ pressed }) => [{ width: width ?? 156, transform: [{ scale: pressed ? 1.03 : 1 }] }]}>
      <View style={[s.cardImg, { ...shadow(c) }]}>
        {p.featuredImage ? <Image source={sized(p.featuredImage.url, typeof width === 'number' ? width : 200)} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} recyclingKey={p.id} cachePolicy="memory-disk" /> : null}
        {was > 0 && <View style={[s.off, { backgroundColor: c.sale }]}><T heavy size={11} color="#fff">-{Math.round(((was - now) / was) * 100)}%</T></View>}
        {!p.availableForSale && <View style={[s.off, { backgroundColor: c.ink }]}><T heavy size={11} color={c.page}>Sold out</T></View>}
      </View>
      <T heavy size={14} numberOfLines={2} style={{ marginTop: 9, lineHeight: 18 }}>{showTitle(p)}</T>
      <T bold soft size={12} numberOfLines={1} style={{ marginTop: 2 }}>{p.vendor}</T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 3 }}>
        <T display size={18} color={was ? c.sale : c.ink}>{now > 0 ? money(now) : 'Free'}</T>
        {was > 0 && <T bold soft size={13} style={{ textDecorationLine: 'line-through' }}>{money(was)}</T>}
      </View>
      {!!facts?.length && <View style={s.facts}>{facts.map((f) => <View key={f} style={[s.fact, { backgroundColor: c.tint }]}><T heavy size={11} color={c.mid}>{f}</T></View>)}</View>}
    </Pressable>
  );
});

export function FreeBar({ subtotal }: { subtotal: number }) {
  const { c } = useTheme();
  if (!(brand.freeDeliveryAt > 0)) return null; // brand has no free-delivery threshold (Luca-S theme setting is 0)
  const left = brand.freeDeliveryAt - subtotal;
  const pct = Math.max(0, Math.min(100, (subtotal / brand.freeDeliveryAt) * 100));
  return (
    <View style={[s.free, { backgroundColor: c.card, ...shadow(c) }]}>
      <T heavy size={14}>{left > 0 ? `${money(left)} away from free UK delivery` : 'You have free UK delivery'}</T>
      <View style={[s.bar, { backgroundColor: c.line }]}><View style={{ width: `${pct}%`, height: '100%', borderRadius: 99, backgroundColor: c.accent }} /></View>
    </View>
  );
}

const PROMISE_ICONS: IconName[] = ['truck', 'bolt', 'return'];
export function Promises() {
  const { c } = useTheme();
  if (!brand.promises.length) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {brand.promises.map((t, i) => (
        <View key={t} style={[s.prom, { backgroundColor: c.tint }]}>
          <Icon name={PROMISE_ICONS[i] ?? 'check'} color={c.ink} />
          <T heavy size={12} color={c.mid} style={{ textAlign: 'center', lineHeight: 15 }}>{t}</T>
        </View>
      ))}
    </View>
  );
}

// the same address the website's Patternly links use (patternly.app does not answer)
const PATTERNLY_URL = 'https://patternly.github.io/Patternly/';

/** Burgundy Patternly card with the white rounded X tile (website: .hj-pat). */
/** Patternly banner, the same as the website's (snippet hj-patternly): logo tile, heading, line under it, "See how". */
export function PatternlyCard({ title = 'Stitch wherever you go', text = 'Your chart on your phone' }: { title?: string; text?: string }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Patternly app. ${title}. See how`} onPress={() => router.push('/web?url=' + encodeURIComponent(PATTERNLY_URL))} style={s.pat}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Defs><Pattern id="patDots" width={14} height={14} patternUnits="userSpaceOnUse"><Circle cx={7} cy={7} r={1.5} fill="#FFF8EA" fillOpacity={0.14} /></Pattern></Defs>
        <Rect width="100%" height="100%" fill="url(#patDots)" />
      </Svg>
      <View style={s.patX}>
        <Svg width={30} height={30} viewBox="0 0 24 24"><Path d="M5 5l14 14M19 5 5 19" stroke="#8B1A2B" strokeWidth={4.2} strokeLinecap="round" fill="none" /></Svg>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T heavy size={11} color="#FFF8EA" style={{ letterSpacing: 1.2, opacity: 0.8 }}>PATTERNLY APP</T>
        <T display size={20} color="#FFF8EA" style={{ marginTop: 2, lineHeight: 22 }}>{title}</T>
        {!!text && <T bold size={13} color="#FFF8EA" style={{ marginTop: 2, opacity: 0.9 }}>{text}</T>}
      </View>
      <View style={s.patBtn}><T heavy size={14} color="#2B2118">See how</T></View>
    </Pressable>
  );
}

/** Menu picture card (website phone menu .hj-dm__card). */
export function MenuCard({ title, hint, tint, onPress, head }: { title: string; hint?: string; tint: [string, string]; onPress: () => void; head?: boolean }) {
  const { c } = useTheme();
  const em = emblemFor(title);
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [s.mc, { backgroundColor: head ? tint[0] : c.card, opacity: pressed ? 0.9 : 1 }, !head && shadow(c)]}>
      <View style={[s.sq, { backgroundColor: head ? '#fff' : tint[0] }]}>
        {em ? <Icon name={em} size={30} color={tint[1]} /> : <T display size={30} color={tint[1]}>{title.charAt(0)}</T>}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T display size={head ? 24 : 19} color={head ? '#2B2118' : c.ink} numberOfLines={2}>{title}</T>
        {!!hint && <T bold size={13.5} color={head ? '#5A4A3A' : c.soft} numberOfLines={1} style={{ marginTop: 3 }}>{hint}</T>}
      </View>
      <Icon name="right" size={20} color={head ? '#2B2118' : c.soft} />
    </Pressable>
  );
}

export function BackBar({ label, right }: { label?: string; right?: ReactNode }) {
  const { c } = useTheme();
  const top = useSafeAreaInsets().top;
  return (
    <View style={{ paddingTop: top + 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.back} hitSlop={6}>
        <Icon name="left" size={18} color={c.soft} stroke={2.4} />
        <T heavy size={15} color={c.soft}>{label ?? 'Back'}</T>
      </Pressable>
      <View style={{ flex: 1 }} />
      {right}
    </View>
  );
}

/** Bottom sheet (no side panels: house rule). */
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const { c, dark } = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" style={s.shade} onPress={onClose} />
      <View style={[s.sheet, { backgroundColor: dark ? '#241B14' : c.cream, paddingBottom: bottom + 18 }]}>
        <View style={[s.grab, { backgroundColor: c.line }]} />
        <ScrollView bounces={false} style={{ maxHeight: 620 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

export function Qty({ value, onChange, small }: { value: number; onChange: (n: number) => void; small?: boolean }) {
  const { c } = useTheme();
  const h = small ? 36 : 52;
  return (
    <View style={[s.qty, { height: h, borderColor: small ? c.line : c.ink, backgroundColor: c.card, borderWidth: small ? 1.5 : 2 }]}>
      <Pressable accessibilityLabel="One less" onPress={() => onChange(Math.max(small ? 0 : 1, value - 1))} style={[s.qb, { height: h - 4, width: small ? 34 : 42 }]}><Icon name="minus" size={16} color={c.ink} stroke={2.6} /></Pressable>
      <T heavy size={small ? 14 : 17} style={{ minWidth: 20, textAlign: 'center' }}>{value}</T>
      <Pressable accessibilityLabel="One more" onPress={() => onChange(value + 1)} style={[s.qb, { height: h - 4, width: small ? 34 : 42 }]}><Icon name="plus" size={16} color={c.ink} stroke={2.6} /></Pressable>
    </View>
  );
}

export function Loading() {
  const { c } = useTheme();
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={c.ink} /></View>;
}

export function Problem({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <View style={{ padding: 28, alignItems: 'center', gap: 12 }}>
      <T heavy size={16} style={{ textAlign: 'center' }}>Could not load this right now.</T>
      <T soft size={13} style={{ textAlign: 'center' }}>{text}</T>
      {onRetry && <Btn label="Try again" kind="line" onPress={onRetry} />}
    </View>
  );
}

/** A link to something the shop no longer has: say so and offer the way back, instead of an error. */
export function Gone({ what }: { what: 'product' | 'collection' }) {
  return (
    <View style={{ padding: 28, alignItems: 'center', gap: 12 }}>
      <T display size={24} style={{ textAlign: 'center' }}>This {what} is no longer in the shop</T>
      <T soft size={14} style={{ textAlign: 'center' }}>It may have sold out for good or moved.</T>
      <Btn label="Back to the shop" onPress={() => router.replace('/')} />
    </View>
  );
}

export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 18, marginTop: 30, marginBottom: 14 }}>
      <T display size={28}>{title}</T>
      {action && <Pressable onPress={onAction} hitSlop={8}><T heavy size={14} style={{ textDecorationLine: 'underline' }}>{action}</T></Pressable>}
    </View>
  );
}

const s = StyleSheet.create({
  btn: { height: 52, borderRadius: 999, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2 },
  chip: { height: 40, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', gap: 6 },
  ibtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 2, right: 0, minWidth: 19, height: 19, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  cardImg: { width: '100%', aspectRatio: 1, borderRadius: 22, backgroundColor: '#fff', overflow: 'hidden' },
  off: { position: 'absolute', left: 8, top: 8, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 },
  fact: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  free: { borderRadius: 18, padding: 14, gap: 8 },
  bar: { height: 10, borderRadius: 99, overflow: 'hidden' },
  prom: { flex: 1, alignItems: 'center', gap: 6, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 6 },
  pat: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#8B1A2B', borderRadius: 24, padding: 14, overflow: 'hidden' },
  patBtn: { backgroundColor: '#F2B807', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 10 },
  patX: { width: 50, height: 50, borderRadius: 15, backgroundColor: '#FFF8EA', alignItems: 'center', justifyContent: 'center' },
  mc: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, padding: 10, paddingRight: 14, marginBottom: 10 },
  sq: { width: 60, height: 60, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingRight: 12 },
  shade: { flex: 1, backgroundColor: 'rgba(29,22,16,0.45)' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10 },
  grab: { width: 44, height: 5, borderRadius: 99, alignSelf: 'center', marginBottom: 12 },
  qty: { flexDirection: 'row', alignItems: 'center', borderRadius: 999 },
  qb: { alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
});
