export interface Partner {
  name: string;
  logo: string;
  /** Size of the image file (trimmed to the drawing), used to give every logo the same visual weight. */
  width: number;
  height: number;
}

export const partners: Partner[] = [
  { name: "DTC", logo: "/partners/dtc.webp", width: 189, height: 192 },
  { name: "Faisal Holding", logo: "/partners/faisal-holding.webp", width: 504, height: 142 },
  { name: "DAG Holding", logo: "/partners/dag-holding.webp", width: 304, height: 124 },
  { name: "WUJHA Development", logo: "/partners/wujha.webp", width: 226, height: 94 },
  { name: "Lotus", logo: "/partners/lotus.webp", width: 504, height: 143 },
  { name: "Özak GYO", logo: "/partners/ozak-gyo.webp", width: 504, height: 113 },
  { name: "Studio Vertebra", logo: "/partners/studio-vertebra.webp", width: 504, height: 105 }
];

const LOGO_AREA = 7200; // px² each logo covers on a wide screen
const LOGO_MAX_H = 64;
const LOGO_MAX_W = 168;

/**
 * Display size giving every logo about the same area, so a square logo and a long
 * wordmark look equally heavy instead of one towering over the other.
 */
export function partnerLogoSize(p: Partner): { width: number; height: number } {
  const ratio = p.width / p.height;
  let height = Math.min(LOGO_MAX_H, Math.sqrt(LOGO_AREA / ratio));
  if (height * ratio > LOGO_MAX_W) height = LOGO_MAX_W / ratio;
  return { width: Math.round(height * ratio), height: Math.round(height) };
}
