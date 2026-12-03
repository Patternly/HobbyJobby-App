import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import { Icon, type IconName } from '../../components/Icon';
import { PatternlyCard, T } from '../../components/ui';
import { money } from '../../shopify/client';
import { useCustomer } from '../../shopify/customer';
import { useTheme } from '../../theme/theme';

const web = (path: string) => router.push(`/web?url=${encodeURIComponent(path)}`);

export default function Account() {
  const { c, mode, setMode } = useTheme();
  const top = useSafeAreaInsets().top;
  const me = useCustomer();
  const rows: [IconName, string, () => void][] = [
    ...(me.ready ? [] : [['truck', 'My orders', () => web('/account')] as [IconName, string, () => void]]),
    ['help', 'Help Center', () => web(brand.helpPage ?? '/pages/contact')],
    ['doc', 'Blog', () => web('/blogs/cross-stitch-embroidery')],
    ['return', 'Returns', () => web('/policies/refund-policy')],
  ];
  return (
    <ScrollView style={{ backgroundColor: c.page }} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 18, paddingBottom: 130 }}>
      <T display size={44}>Account</T>
      {me.customer ? (
        <View style={{ marginTop: 14, gap: 14 }}>
          <View style={{ backgroundColor: c.tint, borderRadius: 24, padding: 18, gap: 4 }}>
            <T display size={22} numberOfLines={1}>{me.customer.name ? `Hello, ${me.customer.name.split(' ')[0]}` : 'Signed in'}</T>
            {!!me.customer.email && <T bold color={c.mid} numberOfLines={1}>{me.customer.email}</T>}
            <Pressable accessibilityRole="button" onPress={me.signOut} hitSlop={8} style={{ alignSelf: 'flex-start', marginTop: 6 }}>
              <T heavy size={14} style={{ textDecorationLine: 'underline' }}>Sign out</T>
            </Pressable>
          </View>
          <View>
            <T display size={24}>My orders</T>
            {!me.customer.orders.length && <T bold soft style={{ marginTop: 6 }}>No orders yet.</T>}
            {me.customer.orders.map((o) => (
              <Pressable key={o.id} accessibilityRole="link" disabled={!o.url} onPress={() => o.url && web(o.url)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: 1.5, borderColor: c.line }}>
                <View style={{ flex: 1 }}>
                  <T heavy size={16}>Order {o.name}</T>
                  <T bold soft size={13}>{new Date(o.processedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}{o.status ? ` · ${o.status}` : ''}</T>
                </View>
                <T display size={17}>{money(o.total)}</T>
                {!!o.url && <Icon name="right" size={18} color={c.soft} />}
              </Pressable>
            ))}
          </View>
          {/* Apple asks every app with accounts to let people start deleting their account from inside the app. */}
          <Pressable accessibilityRole="link" onPress={() => web(brand.helpPage ?? '/pages/contact')}>
            <T heavy size={14} style={{ textDecorationLine: 'underline' }}>Delete my account</T>
            <T bold soft size={13} style={{ marginTop: 2 }}>Opens our contact form. Ask us to delete your account and we will confirm by email.</T>
          </Pressable>
        </View>
      ) : (
        <View style={{ backgroundColor: c.tint, borderRadius: 24, padding: 18, marginTop: 14, gap: 6 }}>
          <T display size={22}>Sign in</T>
          <T bold color={c.mid}>Orders and tracking from your {brand.name} account.</T>
          <Pressable accessibilityRole="button" disabled={me.busy} onPress={() => (me.ready ? me.signIn() : web('/account/login'))}
            style={{ alignSelf: 'flex-start', marginTop: 8, backgroundColor: c.ink, borderRadius: 99, paddingHorizontal: 22, height: 46, justifyContent: 'center', opacity: me.busy ? 0.6 : 1 }}>
            <T heavy color={c.page}>{me.busy ? 'Signing in…' : 'Sign in'}</T>
          </Pressable>
          {!!me.error && <T heavy size={13} color={c.sale}>{me.error}</T>}
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 }}>
        <T heavy size={16}>Look</T>
        <View style={{ flexDirection: 'row', backgroundColor: c.tint, borderRadius: 99, padding: 3 }}>
          {(['day', 'night', 'auto'] as const).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} style={{ height: 36, paddingHorizontal: 13, borderRadius: 99, justifyContent: 'center', backgroundColor: mode === m ? c.card : 'transparent' }}>
              <T heavy size={13} color={mode === m ? c.ink : c.soft}>{m === 'auto' ? 'Phone' : m[0].toUpperCase() + m.slice(1)}</T>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ marginTop: 12 }}>
        {rows.map(([icon, label, go]) => (
          <Pressable key={label} accessibilityRole="link" onPress={go} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15, borderBottomWidth: 1.5, borderColor: c.line }}>
            <Icon name={icon} color={c.ink} /><T heavy size={16} style={{ flex: 1 }}>{label}</T><Icon name="right" size={18} color={c.soft} />
          </Pressable>
        ))}
      </View>
      {brand.showPatternly && <View style={{ marginTop: 22 }}><PatternlyCard title="Turn a photo into a chart" /></View>}
    </ScrollView>
  );
}
