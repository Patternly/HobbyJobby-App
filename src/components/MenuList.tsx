import { router, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { brand } from '../brands';
import { menuKind } from '../shopify/menu';
import { toAppHref } from '../shopify/routes';
import type { MenuItem } from '../shopify/types';
import { useTheme } from '../theme/theme';
import { MenuCard, T } from './ui';

export function openMenuItem(it: MenuItem) {
  if (it.items?.length) return router.push(`/menu/${encodeURIComponent(it.id)}`);
  const href = toAppHref(it.url);
  if (href) router.push(href as Href);
}

const hintOf = (it: MenuItem) => (it.items ?? []).slice(0, 3).map((x) => x.title.trim()).join(', ');

/** Big New / Sale / Black Friday cards on top, then one picture card per menu item (website phone menu). */
export function MenuList({ items, tintStart = 0, bigCards = false, tint }: { items: MenuItem[]; tintStart?: number; bigCards?: boolean; tint?: [string, string] }) {
  const { c, dark } = useTheme();
  const big = bigCards ? items.filter((i) => menuKind(i.title)) : [];
  const black = big.find((i) => menuKind(i.title) === 'black');
  const pair = big.filter((i) => i !== black);
  const rest = items.filter((i) => !big.includes(i));
  const card = (it: MenuItem, wide = false) => {
    const k = menuKind(it.title);
    const nc = (dark ? brand.newCard?.night : brand.newCard?.day) ?? (dark ? ['#F6EAD2', '#2B2118', '#5A4A3A'] : ['#2B2118', '#F2B807', '#FFF8EA']);
    const bg = k === 'new' ? nc[0] : c.sale;
    const fg = k === 'new' ? nc[1] : '#fff';
    const sub = k === 'new' ? nc[2] : '#FFE1DC';
    return (
      <Pressable key={it.id} accessibilityRole="button" onPress={() => openMenuItem(it)}
        style={{ flex: wide ? undefined : 1, backgroundColor: bg, borderRadius: 20, padding: 15, minHeight: wide ? 76 : 96, gap: 4, marginBottom: wide ? 10 : 0 }}>
        <T display size={24} color={fg} style={{ lineHeight: 27 }}>{it.title}</T>
        <T bold size={14} color={sub}>{k === 'new' ? 'Just arrived' : 'Best prices now'}</T>
      </Pressable>
    );
  };
  return (
    <View>
      {black && card(black, true)}
      {pair.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>{pair.slice(0, 2).map((i) => card(i))}</View>
      )}
      {pair.slice(2).map((i) => card(i, true))}
      {rest.map((it, i) => (
        <MenuCard key={it.id} title={it.title.trim()} hint={hintOf(it)} tint={tint ?? brand.menuTints[(tintStart + i) % brand.menuTints.length]} onPress={() => openMenuItem(it)} />
      ))}
    </View>
  );
}
