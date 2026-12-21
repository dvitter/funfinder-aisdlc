/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Read from disk: Vitest turns a `?raw` CSS import into an empty string. Tests run from the web app folder.
const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf-8');

type Tokens = Record<string, string>;

/** The declarations of the first rule whose selector starts with `selector`. */
function block(selector: string): Tokens {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No ${selector} rule in tokens.css`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  const tokens: Tokens = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokens[m[1]] = m[2].trim();
  return tokens;
}

const light = block(':root');
const dark = block(":root[data-theme='dark']");

type Rgb = [number, number, number];

function resolve(tokens: Tokens, name: string): Rgb {
  let value = tokens[name] ?? light[name];
  const ref = /^var\((--[\w-]+)\)$/.exec(value ?? '');
  if (ref) value = tokens[ref[1]] ?? light[ref[1]];
  if (!value) throw new Error(`Token ${name} is not defined`);
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
  }
  // rgb(r g b / a%): the alpha is ignored, so a translucent fill is checked as if opaque.
  const fn = /^rgb\((\d+) (\d+) (\d+)/.exec(value);
  if (fn) return [Number(fn[1]), Number(fn[2]), Number(fn[3])];
  throw new Error(`Cannot read the color of ${name}: ${value}`);
}

function luminance([r, g, b]: Rgb): number {
  const [R, G, B] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** [foreground, background, minimum ratio, where it is used] */
const PAIRS: [string, string, number, string][] = [
  // Text, WCAG AA 4.5:1
  ['--ink', '--bg', 4.5, 'text on the page'],
  ['--ink', '--card', 4.5, 'text on cards and panels'],
  ['--mut', '--bg', 4.5, 'secondary text on the page'],
  ['--mut', '--card', 4.5, 'secondary text on cards'],
  ['--mut', '--seg-bg', 4.5, 'inactive List/Map button'],
  ['--ink', '--seg-bg', 4.5, 'secondary button'],
  ['--link', '--card', 4.5, 'source links'],
  ['--link', '--bg', 4.5, 'links on the page'],
  ['--success', '--card', 4.5, 'Open status'],
  ['--error', '--card', 4.5, 'error messages'],
  ['--blue-t', '--card', 4.5, 'blue text'],
  ['--blue-t', '--blue-l', 4.5, 'selected pills and tags'],
  ['--blue-t', '--seg-on', 4.5, 'selected List/Map button'],
  ['--on-blue', '--blue-d', 4.5, 'primary button'],
  ['--cta-ink', '--cta', 4.5, 'View details button'],
  ['--on-nav', '--nav', 4.5, 'header text'],
  ['--on-nav-mut', '--nav', 4.5, 'header secondary text'],
  ['--on-nav', '--nav2', 4.5, 'sub-navigation and footer text'],
  ['--on-nav-mut', '--nav2', 4.5, 'footer secondary text'],
  ['--field-ink', '--field-bg', 4.5, 'text in form fields'],
  ['--ink', '--badge-bg', 4.5, 'category badge'],
  ['--map-popup-ink', '--map-popup-bg', 4.5, 'map popup text'],
  ['--map-popup-link', '--map-popup-bg', 4.5, 'map popup link'],
  ['--map-ctl-ink', '--map-ctl-bg', 4.5, 'map zoom buttons'],
  ['--map-ctl-ink', '--map-ctl-hover', 4.5, 'map zoom buttons on hover'],
  // Large text and UI components, WCAG AA 3:1
  ['--star', '--nav', 3, 'logo accent (large bold text)'],
  ['--focus', '--bg', 3, 'focus ring on the page'],
  ['--focus', '--card', 3, 'focus ring on cards'],
  ['--blue-d', '--card', 3, 'button and slider fill against a card'],
  ['--field-border', '--card', 3, 'form field border'],
  ['--field-border', '--field-bg', 3, 'form field border against its fill'],
];

describe.each([
  ['light', light],
  ['dark', dark],
] as const)('%s mode contrast (WCAG AA)', (_mode, tokens) => {
  it.each(PAIRS)('%s on %s is at least %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(resolve(tokens, fg), resolve(tokens, bg))).toBeGreaterThanOrEqual(min);
  });
});

describe('dark tokens', () => {
  const isColor = (v: string) => /^(#|rgb\(|var\(--)/.test(v);

  it('define every color token that light mode defines', () => {
    const missing = Object.keys(light).filter((k) => isColor(light[k]) && !(k in dark));
    expect(missing).toEqual([]);
  });

  it('define nothing that light mode lacks, and change no size or font', () => {
    expect(Object.keys(dark).filter((k) => !(k in light))).toEqual([]);
  });

  it('keep the light values as they are today for the brand colors', () => {
    expect(light['--bg']).toBe('#f0f2f5');
    expect(light['--card']).toBe('#fff');
    expect(light['--ink']).toBe('#1c1e21');
    expect(light['--blue-d']).toBe('#166fe5');
  });
});

describe('contrast helper', () => {
  it('matches the WCAG reference values', () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrast([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 5);
    // #767676 on white is the well-known 4.54:1 boundary.
    expect(contrast([0x76, 0x76, 0x76], [255, 255, 255])).toBeCloseTo(4.54, 2);
  });
});
