import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { brand } from '../brands';
import type { Palette } from '../brands/types';

type Mode = 'day' | 'night' | 'auto';
type Theme = { c: Palette; dark: boolean; mode: Mode; setMode: (m: Mode) => void; f: typeof brand.fonts };
const Ctx = createContext<Theme | null>(null);
const KEY = `look:${brand.id}`;

/** Day and night look, like the website's moon switch. "auto" follows the phone. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const sys = useColorScheme();
  const [mode, setModeState] = useState<Mode>('auto');
  useEffect(() => { AsyncStorage.getItem(KEY).then((m) => m && setModeState(m as Mode)).catch(() => {}); }, []);
  const setMode = (m: Mode) => { setModeState(m); AsyncStorage.setItem(KEY, m).catch(() => {}); };
  const dark = mode === 'night' || (mode === 'auto' && sys === 'dark');
  return <Ctx.Provider value={{ c: dark ? brand.night : brand.day, dark, mode, setMode, f: brand.fonts }}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const t = useContext(Ctx);
  if (!t) throw new Error('useTheme outside ThemeProvider');
  return t;
}
