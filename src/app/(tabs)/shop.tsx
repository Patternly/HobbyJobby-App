import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import { Icon } from '../../components/Icon';
import { MenuList } from '../../components/MenuList';
import { PatternlyCard, T } from '../../components/ui';
import { useMenu } from '../../shopify/menu';
import { useTheme } from '../../theme/theme';

export default function Shop() {
  const { c } = useTheme();
  const { items } = useMenu();
  const top = useSafeAreaInsets().top;
  const [q, setQ] = useState('');
  return (
    <ScrollView style={{ backgroundColor: c.cream }} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 18, paddingBottom: 130 }}>
      <T display size={44}>Menu</T>
      <View style={{ marginTop: 14, marginBottom: 16, height: 50, borderRadius: 999, borderWidth: 2, borderColor: c.ink, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 5 }}>
        <TextInput value={q} onChangeText={setQ} placeholder="Search the shop" placeholderTextColor={c.soft} returnKeyType="search" accessibilityLabel="Search"
          onSubmitEditing={() => router.push(`/search?q=${encodeURIComponent(q)}`)} style={{ flex: 1, color: c.ink, fontFamily: brand.fonts.body, fontSize: 16 }} />
        <Pressable accessibilityLabel="Search" onPress={() => router.push(`/search?q=${encodeURIComponent(q)}`)} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="search" color={c.accentInk} size={20} stroke={2.4} />
        </Pressable>
      </View>
      <MenuList items={items} bigCards />
      {brand.showPatternly && <View style={{ marginTop: 6 }}><PatternlyCard title="Stitch wherever you are" /></View>}
    </ScrollView>
  );
}
