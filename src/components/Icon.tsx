import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Line icons only (house rule: no system emoji anywhere).
export type IconName =
  | 'home' | 'grid' | 'spool' | 'bag' | 'user' | 'search' | 'moon' | 'sun' | 'left' | 'right' | 'close' | 'plus' | 'minus'
  | 'check' | 'heart' | 'truck' | 'bolt' | 'return' | 'filter' | 'sort' | 'copy' | 'kit' | 'yarn' | 'palette' | 'scissors'
  | 'fabric' | 'hoop' | 'box' | 'tag' | 'bulb' | 'help' | 'doc' | 'swap' | 'x' | 'menu' | 'chat' | 'send';

export function Icon({ name, size = 22, color = '#2B2118', stroke = 2 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const p = { stroke: color, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      {name === 'home' && <Path {...p} d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />}
      {name === 'grid' && <><Rect {...p} x={4} y={4} width={7} height={7} rx={2} /><Rect {...p} x={13} y={4} width={7} height={7} rx={2} /><Rect {...p} x={4} y={13} width={7} height={7} rx={2} /><Rect {...p} x={13} y={13} width={7} height={7} rx={2} /></>}
      {name === 'spool' && <Path {...p} d="M7 4h10M7 20h10M9 4v16M15 4v16M9 9h6M9 13h6" />}
      {name === 'bag' && <><Path {...p} d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" /><Path {...p} d="M9 8V6a3 3 0 0 1 6 0v2" /></>}
      {name === 'user' && <><Circle {...p} cx={12} cy={8} r={4} /><Path {...p} d="M4 21a8 8 0 0 1 16 0" /></>}
      {name === 'search' && <><Circle {...p} cx={11} cy={11} r={7} /><Path {...p} d="m20 20-3.5-3.5" /></>}
      {name === 'moon' && <Path {...p} d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />}
      {name === 'sun' && <><Circle {...p} cx={12} cy={12} r={4} /><Path {...p} d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>}
      {name === 'left' && <Path {...p} d="m15 6-6 6 6 6" />}
      {name === 'right' && <Path {...p} d="m9 6 6 6-6 6" />}
      {(name === 'close' || name === 'x') && <Path {...p} d="M6 6l12 12M18 6 6 18" />}
      {name === 'plus' && <Path {...p} d="M12 5v14M5 12h14" />}
      {name === 'minus' && <Path {...p} d="M5 12h14" />}
      {name === 'check' && <Path {...p} d="m5 12 5 5 9-10" />}
      {name === 'heart' && <Path {...p} d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />}
      {name === 'truck' && <><Path {...p} d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><Circle {...p} cx={7} cy={18} r={1.6} /><Circle {...p} cx={17} cy={18} r={1.6} /></>}
      {name === 'bolt' && <Path {...p} d="M13 3 5 14h6l-1 7 8-11h-6l1-7Z" />}
      {name === 'return' && <><Path {...p} d="M9 14 4 9l5-5" /><Path {...p} d="M4 9h10a6 6 0 0 1 0 12h-3" /></>}
      {name === 'filter' && <Path {...p} d="M4 6h16M7 12h10M10 18h4" />}
      {name === 'sort' && <Path {...p} d="M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3" />}
      {name === 'copy' && <><Rect {...p} x={7} y={4} width={12} height={16} rx={2} /><Path {...p} d="M5 8v12a2 2 0 0 0 2 2h9" /></>}
      {name === 'kit' && <><Circle {...p} cx={12} cy={13.5} r={7} /><Path {...p} d="M9.5 11l5 5M14.5 11l-5 5M10 3.5h4v3h-4z" /></>}
      {name === 'yarn' && <><Circle {...p} cx={11} cy={11} r={8} /><Path {...p} d="M4.5 8c4 0 9 3 11 9M8 3.6c4 1 8 5 9 11M3.5 13c3 0 6 2 7 6M14 19c2 1 4 1.5 7 1" /></>}
      {name === 'palette' && <><Path {...p} d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-2 0-1-1-1.3-1-2.3 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z" /><Circle {...p} cx={7.5} cy={11} r={1.2} /><Circle {...p} cx={10.5} cy={7} r={1.2} /><Circle {...p} cx={15} cy={7.5} r={1.2} /></>}
      {name === 'scissors' && <><Circle {...p} cx={6.5} cy={18} r={2.5} /><Circle {...p} cx={17.5} cy={18} r={2.5} /><Path {...p} d="M8.3 16.2 18 4M15.7 16.2 6 4" /></>}
      {name === 'fabric' && <><Rect {...p} x={4} y={4} width={16} height={16} rx={2} /><Path {...p} d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16" /></>}
      {name === 'hoop' && <><Circle {...p} cx={12} cy={13} r={7.5} /><Circle {...p} cx={12} cy={13} r={5} /><Path {...p} d="M10 3.5h4v2h-4z" /></>}
      {name === 'box' && <><Path {...p} d="M3 8l9-4 9 4-9 4-9-4z" /><Path {...p} d="M3 8v8l9 4 9-4V8M12 12v8" /></>}
      {name === 'tag' && <><Path {...p} d="M3 12V4h8l10 10-8 8z" /><Circle {...p} cx={7.5} cy={8.5} r={1.4} /></>}
      {name === 'bulb' && <Path {...p} d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />}
      {name === 'help' && <><Circle {...p} cx={12} cy={12} r={9} /><Path {...p} d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01" /></>}
      {name === 'doc' && <Path {...p} d="M4 5h16v14H4zM8 9h8M8 13h5" />}
      {name === 'menu' && <Path {...p} d="M4 6h16M4 12h16M4 18h10" />}
      {name === 'chat' && <><Path {...p} d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" /><Path {...p} d="M8 10h8M8 13.5h5" /></>}
      {name === 'send' && <Path {...p} d="M4 12 20 4l-4 16-4-6.5L4 12zM12 13.5 20 4" />}
      {name === 'swap' && <Path {...p} d="M7 7h12l-3-3M17 17H5l3 3" />}
    </Svg>
  );
}

/** Drawn emblem for a menu title (website: hj-emblem). Falls back to the first letter. */
export function emblemFor(title: string): IconName | null {
  const t = title.toLowerCase();
  if (/kit|stitch|petit|sampler|pattern/.test(t)) return 'kit';
  if (/thread|cotton|embroider|dmc|anchor|gutermann|madeira/.test(t)) return 'spool';
  if (/yarn|crochet|knit|wool|fibre/.test(t)) return 'yarn';
  if (/craft|paint|diamond|macrame|felt|miniature/.test(t)) return 'palette';
  if (/suppl|needle|tool|scissor/.test(t)) return 'scissors';
  if (/fabric|aida|canvas|count/.test(t)) return 'fabric';
  if (/hoop|frame|stand/.test(t)) return 'hoop';
  if (/storage|organi|box|bead/.test(t)) return 'box';
  if (/price|£|sale|offer|clearance|outlet/.test(t)) return 'tag';
  if (/guide|tip|how/.test(t)) return 'bulb';
  return null;
}
