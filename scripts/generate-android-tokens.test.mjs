import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  compositeOver,
  contrastRatio,
  hslToRgb,
  PAIRS,
  runContrastChecks,
} from './check-contrast.mjs';
import {
  camelCase,
  GENERATED_FILES,
  OUTPUT_DIR,
  parseShadowLayers,
  renderAndroidTokens,
  validateAndroidTokens,
} from './generate-android-tokens.mjs';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const scriptPath = path.join(scriptsDir, 'generate-android-tokens.mjs');
const stylesDir = path.join(repoRoot, 'src/styles');

const tempDirs = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function runCli(args) {
  return spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
}

function makeTree() {
  const root = mkdtempSync(path.join(tmpdir(), 'ui-generate-android-tokens-'));
  tempDirs.push(root);
  const targetStyles = path.join(root, 'src/styles');
  mkdirSync(targetStyles, { recursive: true });
  copyFileSync(
    path.join(stylesDir, 'tokens.tokens.json'),
    path.join(targetStyles, 'tokens.tokens.json'),
  );
  return root;
}

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function token(value, representation, extra = {}) {
  return { $value: value, $extensions: { 'ui-components': { representation } }, ...extra };
}

function minimalDoc() {
  return {
    light: {
      color: {
        'bg-app': token('210 20% 98%', 'hsl-channels'),
        'fg-default': token('222 25% 12%', 'hsl-channels'),
        'fg-alias': token('var(--fg-default)', 'css-var-reference'),
        'accent-500': token('224 67% 51%', 'hsl-channels'),
        'accent-fg': token('0 0% 100%', 'hsl-channels'),
      },
      spacingAndSize: { 'space-4': token('1rem', 'dimension') },
      typography: {
        'font-sans-stack': token('Inter, sans-serif', 'font-family'),
        'font-sans': token('var(--font-sans-stack)', 'css-var-reference'),
        'font-size-body': token('1rem', 'dimension'),
        'line-height-body': token('1.5rem', 'dimension'),
        'font-weight-body': token('400', 'font-weight'),
        'tracking-caps': token('0.06em', 'dimension'),
      },
      effects: {
        'motion-fast': token('120ms', 'duration'),
        'motion-base': token('180ms', 'duration'),
        'motion-slow': token('240ms', 'duration'),
        'motion-reduced': token('0.01ms', 'duration'),
        'ease-standard': token('cubic-bezier(0.4, 0, 0.2, 1)', 'cubic-bezier'),
        'token-shadow-sm': token('0 0.0625rem 0.125rem rgb(16 24 40 / 0.04)', 'shadow'),
      },
      stacking: { 'z-modal': token('60', 'number') },
    },
    dark: {
      color: { 'bg-app': token('222 25% 7%', 'hsl-channels') },
      effects: { 'token-shadow-sm': token('0 0 0 0.0625rem rgb(255 255 255 / 0.04)', 'shadow') },
    },
    reducedMotion: {
      motion: { 'motion-fast': token('var(--motion-reduced)', 'css-var-reference') },
    },
  };
}

function committedDoc() {
  return readJson(path.join(stylesDir, 'tokens.tokens.json'));
}

function committedFiles() {
  return renderAndroidTokens(committedDoc());
}

function flatten(node, groupPath = []) {
  const entries = [];
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$')) continue;
    if (child && typeof child === 'object' && '$value' in child) {
      entries.push({ name: key, groupPath, node: child });
    } else if (child && typeof child === 'object') {
      entries.push(...flatten(child, [...groupPath, key]));
    }
  }
  return entries;
}

/**
 * Minimal Kotlin object parser for the generated sources: object name ->
 * identifier -> { type, expression, isGetter }. Enough to prove the emitted
 * values without depending on the generator's own model.
 */
function parseKotlinObjects(text) {
  const objects = new Map();
  const objectRe = /public object (\w+) \{/g;
  let match = objectRe.exec(text);
  while (match) {
    const name = match[1];
    const bodyStart = match.index + match[0].length;
    let depth = 1;
    let index = bodyStart;
    while (index < text.length && depth > 0) {
      if (text[index] === '{') depth += 1;
      else if (text[index] === '}') depth -= 1;
      index += 1;
    }
    const body = text.slice(bodyStart, index - 1);
    const properties = new Map();
    for (const rawLine of body.split('\n')) {
      const line = rawLine.trim();
      const property = /^public val (\w+): ([\w.]+)(?: get\(\) = (.+)| = (.+))$/.exec(line);
      if (!property) continue;
      properties.set(property[1], {
        type: property[2],
        expression: property[3] ?? property[4],
        isGetter: property[3] !== undefined,
      });
    }
    if (!objects.has(name)) objects.set(name, properties);
    match = objectRe.exec(text);
  }
  return objects;
}

function kotlinObjects() {
  const objects = new Map();
  for (const content of committedFiles().values()) {
    for (const [name, properties] of parseKotlinObjects(content)) {
      objects.set(name, properties);
    }
  }
  return objects;
}

function parseHslChannels(value) {
  const match = /^(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%$/.exec(value);
  if (!match) throw new Error(`not HSL channels: ${value}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function resolveKotlinHsl(objects, objectName, identifier, depth = 0) {
  if (depth > 10) throw new Error(`alias cycle at ${objectName}.${identifier}`);
  const property = objects.get(objectName)?.get(identifier);
  if (!property) throw new Error(`missing ${objectName}.${identifier}`);
  const literal = /^HslColor\((-?[\d.]+)f, (-?[\d.]+)f, (-?[\d.]+)f\)$/.exec(property.expression);
  if (literal) return literal.slice(1).map(Number);
  const alias = /^(\w+)\.(\w+)$/.exec(property.expression);
  if (!alias) throw new Error(`cannot resolve ${objectName}.${identifier}: ${property.expression}`);
  return resolveKotlinHsl(objects, alias[1], alias[2], depth + 1);
}

function expectedHsl(name, overrideMap, lightMap, depth = 0) {
  if (depth > 10) throw new Error(`alias cycle at ${name}`);
  const entry = overrideMap.get(name) ?? lightMap.get(name);
  if (!entry) throw new Error(`missing token ${name}`);
  const representation = entry.node.$extensions['ui-components'].representation;
  if (representation === 'hsl-channels') return parseHslChannels(entry.node.$value);
  const target = /^var\(--([a-z0-9]+(?:-[a-z0-9]+)*)\)$/.exec(entry.node.$value);
  if (!target) throw new Error(`bad alias at ${name}`);
  return expectedHsl(target[1], overrideMap, lightMap, depth + 1);
}

function resolvedRepresentation(name, overrideMap, lightMap, depth = 0) {
  if (depth > 10) throw new Error(`alias cycle at ${name}`);
  const entry = overrideMap.get(name) ?? lightMap.get(name);
  if (!entry) throw new Error(`missing token ${name}`);
  const representation = entry.node.$extensions['ui-components'].representation;
  if (representation !== 'css-var-reference') return representation;
  const target = /^var\(--([a-z0-9]+(?:-[a-z0-9]+)*)\)$/.exec(entry.node.$value);
  if (!target) throw new Error(`bad alias at ${name}`);
  return resolvedRepresentation(target[1], overrideMap, lightMap, depth + 1);
}

function resolveKotlinColor(objects, objectName, identifier, depth = 0) {
  if (depth > 10) throw new Error(`alias cycle at ${objectName}.${identifier}`);
  const property = objects.get(objectName)?.get(identifier);
  if (!property) throw new Error(`missing ${objectName}.${identifier}`);
  const literal = /^HslColor\((-?[\d.]+)f, (-?[\d.]+)f, (-?[\d.]+)f\)$/.exec(property.expression);
  if (literal) {
    const [hue, saturation, lightness] = literal.slice(1).map(Number);
    return { rgb: hslToRgb([hue, saturation, lightness]), alpha: 1 };
  }
  const alias = /^(\w+)\.(\w+)$/.exec(property.expression);
  if (!alias) throw new Error(`cannot resolve ${objectName}.${identifier}: ${property.expression}`);
  return resolveKotlinColor(objects, alias[1], alias[2], depth + 1);
}

function resolveKotlinInt(objects, objectName, identifier, depth = 0) {
  if (depth > 10) throw new Error(`alias cycle at ${objectName}.${identifier}`);
  const property = objects.get(objectName)?.get(identifier);
  if (!property) throw new Error(`missing ${objectName}.${identifier}`);
  if (/^-?\d+$/.test(property.expression)) return Number(property.expression);
  const alias = /^(\w+)\.(\w+)$/.exec(property.expression);
  if (!alias) throw new Error(`cannot resolve ${objectName}.${identifier}: ${property.expression}`);
  return resolveKotlinInt(objects, alias[1], alias[2], depth + 1);
}

function expectedDuration(name, overrideMap, lightMap, depth = 0) {
  if (depth > 10) throw new Error(`alias cycle at ${name}`);
  const entry = overrideMap.get(name) ?? lightMap.get(name);
  if (!entry) throw new Error(`missing token ${name}`);
  const representation = entry.node.$extensions['ui-components'].representation;
  if (representation === 'duration') return durationToMillis(entry.node.$value);
  const target = /^var\(--([a-z0-9]+(?:-[a-z0-9]+)*)\)$/.exec(entry.node.$value);
  if (!target) throw new Error(`bad alias at ${name}`);
  return expectedDuration(target[1], overrideMap, lightMap, depth + 1);
}

function parseKotlinShadowLayers(expression) {
  const layers = [];
  const layerRe =
    /ShadowLayer\(offsetX = (-?[\d.]+)f\.dp, offsetY = (-?[\d.]+)f\.dp, blur = (-?[\d.]+)f\.dp, spread = (-?[\d.]+)f\.dp, color = Color\(([^)]*)\), inset = (true|false)\)/g;
  let match = layerRe.exec(expression);
  while (match) {
    const color = { red: 0, green: 0, blue: 0, alpha: 1 };
    for (const part of match[5].split(',')) {
      const [key, raw] = part.split('=').map((text) => text.trim());
      color[key] = Number(raw.replace(/f$/, ''));
    }
    layers.push({
      offsetX: Number(match[1]),
      offsetY: Number(match[2]),
      blur: Number(match[3]),
      spread: Number(match[4]),
      color,
      inset: match[6] === 'true',
    });
    match = layerRe.exec(expression);
  }
  return layers;
}

function expectShadowLayers(expression, expected) {
  const actual = parseKotlinShadowLayers(expression);
  expect(actual).toHaveLength(expected.length);
  expected.forEach((layer, index) => {
    expect(actual[index].offsetX).toBe(layer.offsetX);
    expect(actual[index].offsetY).toBe(layer.offsetY);
    expect(actual[index].blur).toBe(layer.blur);
    expect(actual[index].spread).toBe(layer.spread);
    expect(actual[index].inset).toBe(layer.inset);
    expect(actual[index].color.red).toBeCloseTo(layer.color.red / 255, 5);
    expect(actual[index].color.green).toBeCloseTo(layer.color.green / 255, 5);
    expect(actual[index].color.blue).toBeCloseTo(layer.color.blue / 255, 5);
    expect(actual[index].color.alpha).toBeCloseTo(layer.color.alpha, 5);
  });
}

function toIdentifier(cssName) {
  return camelCase(cssName.replace(/^--/, ''));
}

function evaluateKotlinPair(objects, objectName, pair) {
  const fg = resolveKotlinColor(objects, objectName, toIdentifier(pair.fg));
  const bg = resolveKotlinColor(objects, objectName, toIdentifier(pair.bg));
  const bgAlpha = (pair.bgAlpha ?? 1) * bg.alpha;
  let bgEffective;
  if (bgAlpha >= 1) {
    bgEffective = bg.rgb;
  } else {
    const over = resolveKotlinColor(
      objects,
      objectName,
      toIdentifier(pair.bgOver ?? '--bg-surface'),
    );
    bgEffective = compositeOver(bg.rgb, bgAlpha, over.rgb);
  }
  const fgEffective = compositeOver(fg.rgb, fg.alpha, bgEffective);
  return contrastRatio(fgEffective, bgEffective);
}

function dimensionToKotlin(value) {
  const match = /^(-?\d+(?:\.\d+)?)(rem|em|px)$/.exec(value);
  if (!match) throw new Error(`bad dimension ${value}`);
  const number = Number(match[1]);
  const scaled = match[2] === 'rem' ? Number((number * 16).toFixed(6)) : number;
  return scaled;
}

function durationToMillis(value) {
  const match = /^(\d+(?:\.\d+)?)(ms|s)$/.exec(value);
  const millis = match[2] === 's' ? Number(match[1]) * 1000 : Number(match[1]);
  return Math.round(millis);
}

function fontFamilies(value) {
  return value
    .split(',')
    .map((family) => family.trim())
    .map((family) => (/^".*"$/.test(family) ? family.slice(1, -1) : family));
}

describe('validateAndroidTokens', () => {
  it('accepts a minimal valid document', () => {
    expect(validateAndroidTokens(minimalDoc())).toEqual([]);
  });

  it('rejects an alias to a missing target', () => {
    const doc = minimalDoc();
    doc.light.color['fg-alias'] = token('var(--not-there)', 'css-var-reference');
    expect(validateAndroidTokens(doc).join('\n')).toMatch(
      /alias target --not-there is not defined/,
    );
  });

  it('rejects an alias cycle', () => {
    const doc = minimalDoc();
    doc.light.misc = {
      'loop-a': token('var(--loop-b)', 'css-var-reference'),
      'loop-b': token('var(--loop-a)', 'css-var-reference'),
    };
    expect(validateAndroidTokens(doc).join('\n')).toMatch(/cyclic alias/);
  });

  it('rejects a dark-only override', () => {
    const doc = minimalDoc();
    doc.dark.misc = { 'only-dark': token('210 20% 98%', 'hsl-channels') };
    expect(validateAndroidTokens(doc).join('\n')).toMatch(/dark override has no light-mode token/);
  });

  it('rejects dark overrides of non-color tokens and reduced-motion overrides of non-durations', () => {
    const dark = minimalDoc();
    dark.dark.effects['motion-fast'] = token('200ms', 'duration');
    expect(validateAndroidTokens(dark).join('\n')).toMatch(/dark override maps to 'duration'/);

    const reduced = minimalDoc();
    reduced.reducedMotion.color = { 'bg-app': token('222 25% 7%', 'hsl-channels') };
    expect(validateAndroidTokens(reduced).join('\n')).toMatch(
      /reducedMotion override maps to 'color'/,
    );
  });

  it('rejects unsupported dimension units and misused em dimensions', () => {
    const unsupported = minimalDoc();
    unsupported.light.spacingAndSize['space-x'] = token('2ch', 'dimension');
    expect(validateAndroidTokens(unsupported).join('\n')).toMatch(/unsupported dimension/);

    const tracking = minimalDoc();
    tracking.light.typography['tracking-x'] = token('0.1rem', 'dimension');
    expect(validateAndroidTokens(tracking).join('\n')).toMatch(/tracking must be an em dimension/);

    const spacing = minimalDoc();
    spacing.light.spacingAndSize['space-y'] = token('2em', 'dimension');
    expect(validateAndroidTokens(spacing).join('\n')).toMatch(
      /em dimensions are only supported for typography tracking/,
    );
  });

  it('accepts dimension aliases and validates the resolved target', () => {
    const doc = minimalDoc();
    doc.light.interaction = {
      'focus-ring-width': token('var(--space-4)', 'css-var-reference'),
    };
    expect(validateAndroidTokens(doc)).toEqual([]);
    const text = [...renderAndroidTokens(doc).values()].join('\n');
    expect(text).toContain('public val focusRingWidth: Dp get() = Spacing.space4');
  });

  it('rejects Kotlin identifier collisions and keywords', () => {
    const collision = minimalDoc();
    collision.light.misc = {
      'space-10': token('1rem', 'dimension'),
      'space-1-0': token('1rem', 'dimension'),
    };
    expect(validateAndroidTokens(collision).join('\n')).toMatch(/Kotlin identifier collision/);

    const keyword = minimalDoc();
    keyword.light.misc = { object: token('1rem', 'dimension') };
    expect(validateAndroidTokens(keyword).join('\n')).toMatch(/Kotlin keyword 'object'/);
  });
});

describe('mapping helpers', () => {
  it('camel-cases token names and keeps digits attached', () => {
    expect(camelCase('bg-app')).toBe('bgApp');
    expect(camelCase('space-0')).toBe('space0');
    expect(camelCase('space-10')).toBe('space10');
    expect(camelCase('font-sans-stack')).toBe('fontSansStack');
    expect(() => camelCase('object')).toThrow(/Kotlin keyword/);
  });

  it('parses shadow layers into structured dp/color data', () => {
    const layers = parseShadowLayers(
      '0 0.25rem 0.75rem -0.125rem rgb(16 24 40 / 0.08), inset 0 0.0625rem 0 rgb(255 255 255 / 0.04)',
    );
    expect(layers).toHaveLength(2);
    expect(layers[0]).toMatchObject({ inset: false, offsetX: 0, offsetY: 4, blur: 12, spread: -2 });
    expect(layers[0].color).toEqual({ red: 16, green: 24, blue: 40, alpha: 0.08 });
    expect(layers[1]).toMatchObject({ inset: true, offsetY: 1, blur: 0, spread: 0 });
    expect(layers[1].color.alpha).toBe(0.04);
  });

  it('reads alpha from the comma form of rgba', () => {
    expect(parseShadowLayers('0 0 0 1px rgba(0, 0, 0, 0.5)')[0].color).toEqual({
      red: 0,
      green: 0,
      blue: 0,
      alpha: 0.5,
    });
    expect(parseShadowLayers('0 0 0 1px rgba(255, 255, 255, 50%)')[0].color.alpha).toBe(0.5);
  });
});

describe('renderAndroidTokens', () => {
  it('emits every representation with the documented mapping', () => {
    const files = renderAndroidTokens(minimalDoc());
    const text = [...files.values()].join('\n');

    expect(text).toContain('public val bgApp: HslColor = HslColor(210f, 20f, 98f)');
    expect(text).toContain('public val fgAlias: HslColor get() = LightColors.fgDefault');
    expect(text).toContain('public val space4: Dp = 16f.dp');
    expect(text).toContain('public val fontSizeBody: TextUnit = 16f.sp');
    expect(text).toContain('public val lineHeightBody: TextUnit = 24f.sp');
    expect(text).toContain('public val fontWeightBody: Int = 400');
    expect(text).toContain('public val trackingCaps: Float = 0.06f');
    expect(text).toContain(
      'public val fontSansStack: FontStack = FontStack(listOf("Inter", "sans-serif"))',
    );
    expect(text).toContain(
      'public val fontSans: FontStack get() = Typography.FontStacks.fontSansStack',
    );
    expect(text).toContain('public val motionFast: Int = 120');
    expect(text).toContain('public val motionReduced: Int = 0');
    expect(text).toContain('public val easeStandard: Easing = Easing(0.4f, 0f, 0.2f, 1f)');
    expect(text).toContain('public val zModal: Int = 60');
    expect(text).toContain('public val motionFast: Int get() = MotionDurations.motionReduced');
    expect(text).toMatch(
      /public val tokenShadowSm: TokenShadow = TokenShadow\(listOf\(ShadowLayer\(/,
    );

    // Dark mode is layered and also fully resolved.
    const darkColors = parseKotlinObjects(files.get('GeneratedColorTokens.kt')).get('DarkColors');
    expect(darkColors.get('bgApp').expression).toBe('HslColor(222f, 25f, 7f)');
    const darkOverrides = parseKotlinObjects(files.get('GeneratedColorTokens.kt')).get(
      'DarkColorOverrides',
    );
    expect([...darkOverrides.keys()]).toEqual(['bgApp']);
  });

  it('keeps literal reduced-motion durations literal and delegates references', () => {
    const doc = minimalDoc();
    doc.reducedMotion.motion['motion-base'] = token('var(--motion-reduced)', 'css-var-reference');
    doc.reducedMotion.motion['motion-slow'] = token('0ms', 'duration');
    const files = renderAndroidTokens(doc);
    const reduced = parseKotlinObjects(files.get('GeneratedMotionTokens.kt')).get(
      'ReducedMotionDurations',
    );
    expect(reduced.get('motionFast')).toMatchObject({
      isGetter: true,
      expression: 'MotionDurations.motionReduced',
    });
    expect(reduced.get('motionBase')).toMatchObject({
      isGetter: true,
      expression: 'MotionDurations.motionReduced',
    });
    expect(reduced.get('motionSlow')).toMatchObject({ isGetter: false, expression: '0' });
    expect(reduced.get('motionSlow').expression).not.toContain('ReducedMotionDurations.motionSlow');
  });

  it('marks every file generated, ends with a newline, and uses LF', () => {
    const files = renderAndroidTokens(minimalDoc());
    expect([...files.keys()]).toEqual(GENERATED_FILES);
    for (const [name, content] of files) {
      expect(content, name).toContain('// @generated by scripts/generate-android-tokens.mjs');
      expect(content, name).toContain('do not edit by hand');
      expect(content, name).not.toContain('\r');
      expect(content.endsWith('\n'), name).toBe(true);
    }
  });

  it('is deterministic', () => {
    expect([...renderAndroidTokens(committedDoc()).entries()]).toEqual([
      ...committedFiles().entries(),
    ]);
  });
});

describe('committed Kotlin parity with tokens.tokens.json', () => {
  it('is fresh relative to the DTCG source (freshness gate)', () => {
    const result = runCli(['--check']);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('183 tokens');
  });

  it('emits every light, dark-override and reduced-motion token exactly once', () => {
    const doc = committedDoc();
    const objects = kotlinObjects();
    const nonLightObjects = new Set([
      'Typography',
      'DarkColors',
      'DarkColorOverrides',
      'DarkShadows',
      'DarkShadowOverrides',
      'ReducedMotionDurations',
    ]);
    const lightObjects = [...objects.keys()].filter((name) => !nonLightObjects.has(name));
    const lightIdentifiers = new Set(lightObjects.flatMap((name) => [...objects.get(name).keys()]));
    expect(lightIdentifiers.size).toBe(flatten(doc.light).length);
    expect(lightIdentifiers).toEqual(
      new Set(flatten(doc.light).map((entry) => camelCase(entry.name))),
    );

    const darkIdentifiers = new Set([
      ...objects.get('DarkColorOverrides').keys(),
      ...objects.get('DarkShadowOverrides').keys(),
    ]);
    expect(darkIdentifiers).toEqual(
      new Set(flatten(doc.dark).map((entry) => camelCase(entry.name))),
    );

    expect(new Set(objects.get('ReducedMotionDurations').keys())).toEqual(
      new Set(flatten(doc.reducedMotion).map((entry) => camelCase(entry.name))),
    );
  });

  it('matches every color channel in light and resolved dark modes', () => {
    const doc = committedDoc();
    const lightMap = new Map(flatten(doc.light).map((entry) => [entry.name, entry]));
    const darkMap = new Map(flatten(doc.dark).map((entry) => [entry.name, entry]));
    const objects = kotlinObjects();

    const lightColors = flatten(doc.light).filter(
      (entry) => resolvedRepresentation(entry.name, lightMap, lightMap) === 'hsl-channels',
    );
    for (const entry of lightColors) {
      const identifier = camelCase(entry.name);
      expect(resolveKotlinHsl(objects, 'LightColors', identifier), `light ${entry.name}`).toEqual(
        expectedHsl(entry.name, lightMap, lightMap),
      );
      expect(resolveKotlinHsl(objects, 'DarkColors', identifier), `dark ${entry.name}`).toEqual(
        expectedHsl(entry.name, darkMap, lightMap),
      );
    }
  });

  it('matches dimensions, typography, motion and stacking values', () => {
    const doc = committedDoc();
    const objects = kotlinObjects();

    for (const entry of flatten(doc.light)) {
      const identifier = camelCase(entry.name);
      const representation = entry.node.$extensions['ui-components'].representation;
      if (representation === 'dimension') {
        const value = dimensionToKotlin(entry.node.$value);
        if (entry.groupPath[0] === 'typography') {
          if (entry.name.startsWith('tracking-')) {
            expect(objects.get('Tracking').get(identifier).expression, entry.name).toBe(
              `${value}f`,
            );
          } else {
            const bucket = entry.name.startsWith('font-size-') ? 'FontSizes' : 'LineHeights';
            expect(objects.get(bucket).get(identifier).expression, entry.name).toBe(`${value}f.sp`);
          }
        } else {
          const group = entry.groupPath[0];
          const bucket =
            group === 'spacingAndSize'
              ? entry.name.startsWith('space-')
                ? 'Spacing'
                : 'Sizes'
              : group === 'effectsAndMotion'
                ? 'Radii'
                : 'Interaction';
          expect(objects.get(bucket).get(identifier).expression, entry.name).toBe(`${value}f.dp`);
        }
      } else if (representation === 'duration') {
        expect(objects.get('MotionDurations').get(identifier).expression, entry.name).toBe(
          String(durationToMillis(entry.node.$value)),
        );
      } else if (representation === 'cubic-bezier') {
        const points = entry.node.$value
          .replace(/^cubic-bezier\(|\)$/g, '')
          .split(',')
          .map((part) => `${Number(part)}f`);
        expect(objects.get('MotionEasings').get(identifier).expression, entry.name).toBe(
          `Easing(${points.join(', ')})`,
        );
      } else if (representation === 'font-weight') {
        expect(objects.get('FontWeights').get(identifier).expression, entry.name).toBe(
          String(Number(entry.node.$value)),
        );
      } else if (representation === 'number') {
        expect(objects.get('ZIndex').get(identifier).expression, entry.name).toBe(
          String(Number(entry.node.$value)),
        );
      } else if (representation === 'font-family') {
        const expression = objects.get('FontStacks').get(identifier).expression;
        expect(expression, entry.name).toMatch(/^FontStack\(listOf\(.+\)\)$/);
        for (const family of fontFamilies(entry.node.$value)) {
          expect(expression, entry.name).toContain(`"${family}"`);
        }
      }
    }
  });

  it('keeps shadow values in light, dark overrides and resolved dark', () => {
    const doc = committedDoc();
    const objects = kotlinObjects();
    const darkMap = new Map(flatten(doc.dark).map((entry) => [entry.name, entry]));
    const lightShadows = flatten(doc.light).filter(
      (entry) => entry.node.$extensions['ui-components'].representation === 'shadow',
    );
    for (const entry of lightShadows) {
      const identifier = camelCase(entry.name);
      expectShadowLayers(
        objects.get('LightShadows').get(identifier).expression,
        parseShadowLayers(entry.node.$value),
      );
      expectShadowLayers(
        objects.get('DarkShadows').get(identifier).expression,
        parseShadowLayers((darkMap.get(entry.name) ?? entry).node.$value),
      );
    }
    const darkShadows = flatten(doc.dark).filter(
      (entry) => entry.node.$extensions['ui-components'].representation === 'shadow',
    );
    expect(new Set(objects.get('DarkShadowOverrides').keys())).toEqual(
      new Set(darkShadows.map((entry) => camelCase(entry.name))),
    );
  });

  it('delegates reduced-motion references to their actual target values', () => {
    const doc = committedDoc();
    const objects = kotlinObjects();
    const lightMap = new Map(flatten(doc.light).map((entry) => [entry.name, entry]));
    const reducedMap = new Map(flatten(doc.reducedMotion).map((entry) => [entry.name, entry]));
    for (const entry of flatten(doc.reducedMotion)) {
      const identifier = camelCase(entry.name);
      expect(resolveKotlinInt(objects, 'ReducedMotionDurations', identifier), entry.name).toBe(
        expectedDuration(entry.name, reducedMap, lightMap),
      );
      expect(objects.get('ReducedMotionDurations').get(identifier).isGetter, entry.name).toBe(true);
    }
  });

  it('mirrors every check-contrast.mjs WCAG pair against the generated Kotlin colors', () => {
    const libraryCss = readFileSync(path.join(stylesDir, 'tokens.css'), 'utf8');
    const { results } = runContrastChecks({ libraryCss });
    const objects = kotlinObjects();
    for (const mode of ['light', 'dark']) {
      const cssResults = results.filter((result) => result.mode === mode);
      expect(cssResults).toHaveLength(PAIRS.length);
      const objectName = mode === 'light' ? 'LightColors' : 'DarkColors';
      PAIRS.forEach((pair, index) => {
        const css = cssResults[index];
        expect(css.error, `${mode} ${css.pair}`).toBeUndefined();
        const ratio = evaluateKotlinPair(objects, objectName, pair);
        expect(ratio, `${mode} ${css.pair}`).toBeCloseTo(css.ratio, 10);
        expect(ratio, `${mode} ${css.pair} (min ${pair.min})`).toBeGreaterThanOrEqual(pair.min);
      });
    }
  });
});

describe('CLI in a temp tree', () => {
  it('writes, checks clean, and is idempotent', () => {
    const root = makeTree();
    const first = runCli(['--root', root]);
    expect(first.status, first.stderr).toBe(0);
    const outputDir = path.join(root, OUTPUT_DIR);
    const firstTexts = GENERATED_FILES.map((name) =>
      readFileSync(path.join(outputDir, name), 'utf8'),
    );
    const second = runCli(['--root', root]);
    expect(second.status, second.stderr).toBe(0);
    expect(GENERATED_FILES.map((name) => readFileSync(path.join(outputDir, name), 'utf8'))).toEqual(
      firstTexts,
    );
    const check = runCli(['--root', root, '--check']);
    expect(check.status, check.stderr).toBe(0);
  });

  it('fails --check when the JSON is edited without regeneration', () => {
    const root = makeTree();
    const outputDir = path.join(root, OUTPUT_DIR);
    const jsonPath = path.join(root, 'src/styles/tokens.tokens.json');
    expect(runCli(['--root', root]).status).toBe(0);
    const before = readFileSync(path.join(outputDir, 'GeneratedColorTokens.kt'), 'utf8');

    const doc = readJson(jsonPath);
    doc.light.background['bg-app'].$value = '211 20% 98%';
    writeFileSync(jsonPath, `${JSON.stringify(doc, null, 2)}\n`);

    const stale = runCli(['--root', root, '--check']);
    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain('stale');
    expect(readFileSync(path.join(outputDir, 'GeneratedColorTokens.kt'), 'utf8')).toBe(before);
  });

  it('exits non-zero on malformed JSON without corrupting the output', () => {
    const root = makeTree();
    const outputDir = path.join(root, OUTPUT_DIR);
    const jsonPath = path.join(root, 'src/styles/tokens.tokens.json');
    expect(runCli(['--root', root]).status).toBe(0);
    const before = readFileSync(path.join(outputDir, 'GeneratedColorTokens.kt'), 'utf8');

    writeFileSync(jsonPath, '{ this is not json');
    const broken = runCli(['--root', root]);
    expect(broken.status).not.toBe(0);
    expect(readFileSync(path.join(outputDir, 'GeneratedColorTokens.kt'), 'utf8')).toBe(before);
    expect(readdirSync(outputDir).filter((name) => name.includes('.tmp'))).toEqual([]);
  });

  it('exits non-zero on an invalid mapping without corrupting the output', () => {
    const root = makeTree();
    const outputDir = path.join(root, OUTPUT_DIR);
    const jsonPath = path.join(root, 'src/styles/tokens.tokens.json');
    expect(runCli(['--root', root]).status).toBe(0);
    const before = readFileSync(path.join(outputDir, 'GeneratedColorTokens.kt'), 'utf8');

    const doc = readJson(jsonPath);
    doc.light.foreground.fg.$value = 'var(--not-there)';
    writeFileSync(jsonPath, `${JSON.stringify(doc, null, 2)}\n`);
    const broken = runCli(['--root', root]);
    expect(broken.status).toBe(1);
    expect(broken.stderr).toContain('alias target --not-there is not defined');
    expect(readFileSync(path.join(outputDir, 'GeneratedColorTokens.kt'), 'utf8')).toBe(before);
  });
});
