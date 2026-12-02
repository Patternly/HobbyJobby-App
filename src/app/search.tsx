import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { brand } from '../brands';
import { BackBar, Loading, Problem, ProductCard, T } from '../components/ui';
import { PRODUCTS_QUERY, SEARCH } from '../shopify/queries';
import type { ProductCard as Card } from '../shopify/types';
import { useShop } from '../shopify/useShop';
import { useTheme } from '../theme/theme';

export default function Search() {
  const params = useLocalSearchParams<{ q?: string; vendor?: string }>();
  const { c } = useTheme();
  const [q, setQ] = useState(params.q ?? '');
  const [ran, setRan] = useState(params.q ?? '');
  const byVendor = !!params.vendor;
  const { data, loading, error, reload } = useShop<{ search?: { nodes: Card[] }; products?: { nodes: Card[] } }>(
    byVendor ? PRODUCTS_QUERY : ran ? SEARCH : null,
    byVendor ? { q: `vendor:'${params.vendor}'`, first: 40 } : { q: ran, first: 40 });
  const found = (data?.search?.nodes ?? data?.products?.nodes ?? []).filter((p) => p && p.id);
  // a brand page shows what can be bought first; search keeps the shop's own order
  const list = byVendor ? [...found.filter((p) => p.availableForSale), ...found.filter((p) => !p.availableForSale)] : found;
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <FlatList data={list} numColumns={2} keyExtractor={(p) => p.id}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 18 }} contentContainerStyle={{ gap: 16, paddingBottom: 60 }}
        ListHeaderComponent={<View style={{ paddingBottom: 10 }}>
          <BackBar />
          <View style={{ paddingHorizontal: 18 }}>
            {byVendor ? <T display size={36}>{params.vendor}</T> : (
              <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => setRan(q)} autoFocus={!q} returnKeyType="search" placeholder="Search the shop" placeholderTextColor={c.soft}
                accessibilityLabel="Search" style={{ height: 50, borderRadius: 999, borderWidth: 2, borderColor: c.ink, backgroundColor: c.card, paddingHorizontal: 18, color: c.ink, fontFamily: brand.fonts.body, fontSize: 16 }} />
            )}
          </View>
          {error ? <Problem text={error} onRetry={reload} /> : null}
        </View>}
        renderItem={({ item }) => <View style={{ flex: 1, maxWidth: '50%' }}><ProductCard p={item} width="100%" /></View>}
        ListFooterComponent={loading ? <Loading /> : undefined} />
    </View>
  );
}
