import * as WebBrowser from 'expo-web-browser';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { brand } from '../brands';
import { Loading } from '../components/ui';
import { useTheme } from '../theme/theme';

/** Pages, blog posts and account pages open the website in an in-app browser, then come back. */
export default function Web() {
  const { url } = useLocalSearchParams<{ url: string }>();
  const { c } = useTheme();
  useEffect(() => {
    const u = decodeURIComponent(url ?? '/');
    const full = /^https?:/.test(u) ? u : `https://${brand.webDomains[0]}${u.startsWith('/') ? u : `/${u}`}`;
    WebBrowser.openBrowserAsync(full, { toolbarColor: c.cream, controlsColor: c.ink }).finally(() => (router.canGoBack() ? router.back() : router.replace('/')));
  }, [url, c]);
  return <View style={{ flex: 1, backgroundColor: c.page }}><Loading /></View>;
}
