import { showTitle } from '../../brands';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, FreeBar, Qty, T, shadow } from '../../components/ui';
import { useCart } from '../../shopify/cart';
import { openCheckout, preloadCheckout } from '../../shopify/checkout';
import { shop } from '../../shopify/client';
import { useCustomer } from '../../shopify/customer';
import { CART_IDENTITY } from '../../shopify/queries';
import { sized } from '../../shopify/img';
import { money } from '../../shopify/client';
import { useTheme } from '../../theme/theme';

/** Basket = the Shopify cart. Checkout opens Shopify's own checkout (payments, discounts, shipping as on the website). */
export default function Basket() {
  const { c } = useTheme();
  const { cart, setQty, busy, error, ordered, paid } = useCart();
  const { accessToken } = useCustomer();
  // Signed in: tie the basket to the customer first, so checkout opens with their details filled in.
  const checkout = async () => {
    if (!cart) return;
    let to = cart.checkoutUrl;
    try {
      const token = await accessToken();
      if (token) to = (await shop<{ cartBuyerIdentityUpdate: { cart: { checkoutUrl: string } | null } }>(CART_IDENTITY, { id: cart.id, token })).cartBuyerIdentityUpdate.cart?.checkoutUrl ?? to;
    } catch { /* checkout still works signed out */ }
    openCheckout(to, paid);
  };
  const url = cart?.totalQuantity ? cart.checkoutUrl : '';
  const stamp = `${cart?.totalQuantity ?? 0}|${cart?.cost.subtotalAmount.amount ?? ''}`;
  // get the checkout ready while the basket is on screen, again after each change
  useFocusEffect(useCallback(() => { if (url) preloadCheckout(url); }, [url, stamp]));
  const { top, bottom } = useSafeAreaInsets();
  const barTop = Math.max(bottom, 12) + 6 + 68; // top edge of the floating tab bar
  const gap = 16; // space between the tab bar and the subtotal / checkout block
  const lines = cart?.lines.nodes ?? [];
  const sub = Number(cart?.cost.subtotalAmount.amount ?? 0);
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 18, paddingBottom: barTop + gap + 110, gap: 10 }}>
        <T display size={44}>Basket</T>
        <T bold soft>{cart?.totalQuantity ?? 0} {cart?.totalQuantity === 1 ? 'item' : 'items'}</T>
        {lines.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 50, gap: 10 }}>
            <T display size={28} style={{ textAlign: 'center' }}>{ordered ? 'Thank you for your order' : 'Your basket is empty'}</T>
            {ordered && <T bold color={c.mid} style={{ textAlign: 'center' }}>We have emailed your confirmation. You can follow the order under Account.</T>}
            <Btn label={ordered ? 'Keep shopping' : 'Start shopping'} onPress={() => router.navigate('/shop')} />
          </View>
        ) : <>
          <FreeBar subtotal={sub} />
          {lines.map((l) => (
            <View key={l.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: c.card, borderRadius: 20, padding: 10, ...shadow(c) }}>
              {l.merchandise.image ? <Image source={sized(l.merchandise.image.url, 72)} style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: '#fff' }} contentFit="contain" /> : <View style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: c.tint }} />}
              <View style={{ flex: 1 }}>
                <T heavy size={15} numberOfLines={2}>{showTitle(l.merchandise.product)}</T>
                {l.merchandise.title !== 'Default Title' && <T bold soft size={12.5}>{l.merchandise.title}</T>}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                  <Qty small value={l.quantity} onChange={(n) => setQty(l.id, n)} />
                  <T display size={17}>{money(l.cost.totalAmount.amount)}</T>
                </View>
              </View>
            </View>
          ))}
          {error ? <T color={c.sale} heavy>{error}</T> : null}
        </>}
      </ScrollView>
      {lines.length > 0 && cart && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: barTop + gap, backgroundColor: c.bar, borderWidth: 1, borderColor: c.line, borderRadius: 26, padding: 12, paddingLeft: 18, flexDirection: 'row', alignItems: 'center', gap: 12, ...shadow(c) }}>
          <View style={{ flex: 1 }}><T heavy soft size={12}>Subtotal</T><T display size={22}>{money(sub)}</T></View>
          <Btn label="Checkout" icon="right" busy={busy} onPress={checkout} />
        </View>
      )}
    </View>
  );
}
