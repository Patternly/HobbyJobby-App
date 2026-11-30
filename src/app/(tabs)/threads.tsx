import { router, type Href } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import { MenuCard, T } from '../../components/ui';
import { rangeLinks, useMenu } from '../../shopify/menu';
import { toAppHref } from '../../shopify/routes';
import { useTheme } from '../../theme/theme';

/** Every thread range the website menu links to (links ending ?colours=all), so new ranges appear here by themselves. */
export default function Threads() {
  const { c } = useTheme();
  const { items } = useMenu();
  const top = useSafeAreaInsets().top;
  const ranges = brand.threadRanges
    ? brand.threadRanges.map((r) => ({ id: r.href, title: r.title, url: r.href, hint: r.hint }))
    : rangeLinks(items).map((r) => ({ id: r.id, title: `${r.title.trim()} Stranded Cotton`.replace(/Stranded Cotton Stranded Cotton/, 'Stranded Cotton'), url: r.url, hint: 'All colours' }));
  return (
    <ScrollView style={{ backgroundColor: c.page }} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 18, paddingBottom: 130 }}>
      <T display size={44}>Threads</T>
      <T bold soft size={15} style={{ marginTop: 4, marginBottom: 18 }}>Every colour of every range. Pick colours, paste your chart's list, add them all at once.</T>
      {ranges.map((r, i) => (
        <MenuCard key={r.id} title={r.title} hint={r.hint ?? 'All colours'}
          tint={brand.menuTints[i % brand.menuTints.length]} onPress={() => { const u = r.url ?? ''; const h = u.startsWith('/collection/') || u.startsWith('/product/') ? u : toAppHref(u); if (h) router.push(h as Href); }} />
      ))}
      {!ranges.length && <View><T soft>No thread ranges in the menu yet.</T></View>}
    </ScrollView>
  );
}
