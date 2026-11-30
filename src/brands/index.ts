import type { Brand } from './types';
import hobbyjobby from './hobbyjobby';
import lucas from './luca-s';

const BRANDS: Record<string, Brand> = { hobbyjobby, 'luca-s': lucas };

/** The brand this build is for. This repo (Patternly/HobbyJobby-App) builds HobbyJobby by default; EXPO_PUBLIC_BRAND=luca-s switches. */
export const brand: Brand = BRANDS[process.env.EXPO_PUBLIC_BRAND ?? 'hobbyjobby'] ?? hobbyjobby;
export type { Brand } from './types';

/** Product name as the brand shows it (see Brand.displayTitle). */
export const showTitle = (p: { title: string; productType?: string }) => brand.displayTitle?.({ title: p.title, productType: p.productType ?? '' }) ?? p.title;
