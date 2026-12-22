// WCAG 2.2 AA for normal text.
const MIN_CONTRAST = 4.5;
const MIX_STEP = 0.04;

type IRgb = readonly [number, number, number];

function toRgb(hex: string): IRgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex(rgb: IRgb): string {
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function toLinear(channel: number): number {
  const ratio = channel / 255;
  return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const [red, green, blue] = toRgb(hex);
  return 0.2126 * toLinear(red) + 0.7152 * toLinear(green) + 0.0722 * toLinear(blue);
}

export function contrast(first: string, second: string): number {
  const [high = 0, low = 0] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

function mix(hex: string, target: IRgb, amount: number): string {
  const [red, green, blue] = toRgb(hex).map((channel, index) => {
    return Math.round(channel + ((target[index] ?? 0) - channel) * amount);
  });
  return toHex([red ?? 0, green ?? 0, blue ?? 0]);
}

export function readableAccent(accent: string, background: string): string {
  const target: IRgb = luminance(background) > 0.5 ? [0, 0, 0] : [255, 255, 255];
  for (let amount = 0; amount < 1; amount += MIX_STEP) {
    const candidate = mix(accent, target, amount);
    if (contrast(candidate, background) >= MIN_CONTRAST) {
      return candidate;
    }
  }
  return toHex(target);
}

export function textOnAccent(accent: string): string {
  return contrast(accent, '#000000') >= contrast(accent, '#ffffff') ? '#000000' : '#ffffff';
}
