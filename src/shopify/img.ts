import { PixelRatio } from 'react-native';

/**
 * A Shopify CDN picture at the size it is shown (points x screen density), in 100 px steps so
 * the same file is reused across screens. Full-size originals were the main reason pictures
 * came in slowly. Other URLs are returned as they are.
 */
export function sized(url: string | undefined | null, points: number): string | undefined {
  if (!url) return undefined;
  if (!/cdn\.shopify\.com|\/cdn\/shop\//.test(url)) return url;
  const px = Math.min(2048, Math.max(100, Math.ceil((points * PixelRatio.get()) / 100) * 100));
  const clean = url.replace(/([?&])(width|height|crop)=[^&]*/g, '$1').replace(/[?&]+$/, '').replace(/\?&+/, '?').replace(/&&+/g, '&');
  return `${clean}${clean.includes('?') ? '&' : '?'}width=${px}`;
}
