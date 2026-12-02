import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import { Icon, type IconName } from '../../components/Icon';
import { PatternlyCard, T } from '../../components/ui';
import { useTheme } from '../../theme/theme';

const web = (path: string) => router.push(`/web?url=${encodeURIComponent(path)}`);

export default function Account() {
  const { c, mode, setMode } = useTheme();
  const top = useSafeAreaInsets().top;
  const rows: [IconName, string, () => void][] = [
    ['truck', 'My orders', () => web('/account')],
    ['help', 'Help Center', () => web(brand.helpPage ?? '/pages/contact')],
    ['doc', 'Blog', () => web('/blogs/cross-stitch-embroidery')],
    ['return', 'Returns', () => web('/policies/refund-policy')],
  ];
  return (
    <ScrollView style={{ backgroundColor: c.page }} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 18, paddingBottom: 130 }}>
      <T display size={44}>Account</T>
      <View style={{ backgroundColor: c.tint, borderRadius: 24, padding: 18, marginTop: 14, gap: 6 }}>
        <T display size={22}>Sign in</T>
        <T bold color={c.mid}>Orders and tracking from your {brand.name} account.</T>
        <Pressable onPress={() => web('/account/login')} style={{ alignSelf: 'flex-start', marginTop: 8, backgroundColor: c.ink, borderRadius: 99, paddingHorizontal: 22, height: 46, justifyContent: 'center' }}>
          <T heavy color={c.page}>Sign in</T>
        </Pressable>
      </View>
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
