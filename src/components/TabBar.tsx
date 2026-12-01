import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCart } from '../shopify/cart';
import { useTheme } from '../theme/theme';
import { Icon, type IconName } from './Icon';
import { T } from './ui';

const ICONS: Record<string, IconName> = { index: 'home', account: 'user', basket: 'bag', shop: 'menu', chat: 'chat' };
/** Pages without a button light up the button they belong to. */
const OWNER: Record<string, string> = { threads: 'shop' };

/** Floating pill tab bar; the current tab sits on the sun-yellow pill. */
export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const { c } = useTheme();
  const { cart } = useCart();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <View style={[s.bar, { bottom: Math.max(bottom, 12) + 6, backgroundColor: c.bar, borderColor: c.line }]}>
      {state.routes.filter((r) => ICONS[r.name]).map((r) => {
        const cur = state.routes[state.index]?.name;
        const on = cur === r.name || OWNER[cur] === r.name;
        const label = (descriptors[r.key].options.title ?? r.name) as string;
        const count = r.name === 'basket' ? cart?.totalQuantity ?? 0 : 0;
        return (
          <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}
            onPress={() => { if (cur !== r.name) navigateToTab(r.key); }}
            style={[s.tab, on && { backgroundColor: c.accent }]}>
            <Icon name={ICONS[r.name]} size={23} color={on ? c.accentInk : c.soft} />
            <T heavy size={11} color={on ? c.accentInk : c.soft}>{label}</T>
            {count > 0 && <View style={[s.badge, { backgroundColor: c.sale }]}><T heavy size={11} color="#fff">{count}</T></View>}
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { position: 'absolute', left: 14, right: 14, height: 68, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 22, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
  tab: { flex: 1, height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center', gap: 3 },
  badge: { position: 'absolute', top: 4, left: '55%', minWidth: 19, height: 19, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
});
