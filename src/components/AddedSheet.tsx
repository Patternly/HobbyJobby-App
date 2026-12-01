import { Image } from 'expo-image';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useCart } from '../shopify/cart';
import { sized } from '../shopify/img';
import { useTheme } from '../theme/theme';
import { Icon } from './Icon';
import { Btn, FreeBar, Sheet, T, shadow } from './ui';

/** "Added to your basket" bottom sheet with the free-delivery bar (website: LoveCrafts-style pop-up). */
export function AddedSheet() {
  const { lastAdded, clearLastAdded, cart } = useCart();
  const { c } = useTheme();
  const sub = Number(cart?.cost.subtotalAmount.amount ?? 0);
  return (
    <Sheet open={!!lastAdded} onClose={clearLastAdded}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" color="#fff" size={18} stroke={3} /></View>
        <T display size={24} style={{ flex: 1 }}>Added to your basket</T>
      </View>
      {lastAdded && (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: c.card, borderRadius: 20, padding: 10, marginTop: 12, ...shadow(c) }}>
          {lastAdded.image ? <Image source={sized(lastAdded.image, 72)} style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: '#fff' }} contentFit="contain" />
            : <View style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: lastAdded.colour ?? c.tint }} />}
          <View style={{ flex: 1 }}>
            <T heavy size={15}>{lastAdded.title}</T>
            <T bold soft size={13} style={{ marginTop: 3 }}>{lastAdded.sub}</T>
          </View>
        </View>
      )}
      <View style={{ marginTop: 12 }}><FreeBar subtotal={sub} /></View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        <Btn label="Keep shopping" kind="line" style={{ flex: 1 }} onPress={clearLastAdded} />
        <Btn label="View basket" style={{ flex: 1 }} onPress={() => { clearLastAdded(); router.navigate('/basket'); }} />
      </View>
    </Sheet>
  );
}
