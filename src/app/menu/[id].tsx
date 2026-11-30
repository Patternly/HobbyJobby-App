import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { brand } from '../../brands';
import { MenuList } from '../../components/MenuList';
import { BackBar, MenuCard, T } from '../../components/ui';
import { findItem, useMenu } from '../../shopify/menu';
import { toAppHref } from '../../shopify/routes';
import { useTheme } from '../../theme/theme';

/** One menu level: coloured "Shop all" head card, then a picture card per group or link. */
export default function MenuLevel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const { items } = useMenu();
  const found = findItem(items, decodeURIComponent(id ?? ''));
  if (!found) return <View style={{ flex: 1, backgroundColor: c.cream }}><BackBar label="Shop" /><T style={{ padding: 18 }}>This menu item has changed. Go back to the Shop menu.</T></View>;
  const { item, parent } = found;
  const index = Math.max(0, items.indexOf(parent ?? item));
  const tint = brand.menuTints[index % brand.menuTints.length];
  const all = toAppHref(item.url);
  return (
    <ScrollView style={{ backgroundColor: c.cream }} contentContainerStyle={{ paddingBottom: 60 }}>
      <BackBar label={parent?.title.trim() ?? 'Shop'} />
      <View style={{ paddingHorizontal: 18, paddingTop: 8 }}>
        <MenuCard head title={item.title.trim()} hint={all ? 'Shop all' : undefined} tint={tint} onPress={() => all && router.push(all as Href)} />
        <View style={{ height: 4 }} />
        <MenuList items={item.items ?? []} tint={tint} />
      </View>
    </ScrollView>
  );
}
