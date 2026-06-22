export type BackgroundType = 'solid' | 'gradient' | 'transparent' | 'image';
export type GeneratorMode = 'incremental' | 'random';
export type FontPreset = 'Inter' | 'Space Grotesk' | 'Orbitron' | 'VT323' | 'Bebas Neue' | 'Playfair Display' | 'Fira Code' | 'Cinzel' | 'Montserrat';
export type AspectRatio = '1:1' | '3:4' | '4:5' | '9:16' | '4:3' | '5:4' | '16:9' | '2:1';
export type AnimationEffect = 'none' | 'pulse' | 'shake' | 'rotate' | 'slide-up' | 'blur-in';

export interface GradientConfig {
  type: 'linear' | 'radial';
  startColor: string;
  endColor: string;
  angle: number; // For linear gradients (0-360)
}

export interface ImageConfig {
  dataUrl: string | null;
  opacity: number; // 0 to 1
  blur: number; // px
  fit: 'cover' | 'contain' | 'stretch';
}

export interface FontConfig {
  family: FontPreset;
  size: number; // relative size (percentage of canvas width, e.g. 15%)
  color: string;
  weight: 'normal' | 'bold' | 'bolder';
  italic: boolean;
  outlineColor: string;
  outlineWidth: number; // px
  glowColor: string;
  glowBlur: number; // px
  shadowColor: string;
  shadowBlur: number; // px
  shadowOffsetX: number; // px
  shadowOffsetY: number; // px
}

export interface CounterConfig {
  start: number;
  end: number;
  step: number;
  frameCount: number; // Number of frames to generate
  mode: GeneratorMode;
  prefix: string;
  suffix: string;
  padZeros: boolean;
  padLength: number;
}

export interface GeneratorSettings {
  counter: CounterConfig;
  bgType: BackgroundType;
  bgColor: string;
  gradient: GradientConfig;
  image: ImageConfig;
  font: FontConfig;
  aspectRatio: AspectRatio;
  baseWidth: number; // Width of output (height computed from ratio)
  delay: number; // Delay per frame in ms
  effect: AnimationEffect;
  effectIntensity: number; // 0 to 1
}

export const ASPECT_RATIOS: Record<AspectRatio, { label: string; ratio: number }> = {
  '1:1': { label: 'Carré (1:1)', ratio: 1 },
  '3:4': { label: 'Portrait (3:4)', ratio: 3 / 4 },
  '4:5': { label: 'Social (4:5)', ratio: 4 / 5 },
  '9:16': { label: 'Story (9:16)', ratio: 9 / 16 },
  '4:3': { label: 'Standard (4:3)', ratio: 4 / 3 },
  '5:4': { label: 'Paysage (5:4)', ratio: 5 / 4 },
  '16:9': { label: 'Cinéma (16:9)', ratio: 16 / 9 },
  '2:1': { label: 'Bannière (2:1)', ratio: 2 / 1 },
};

export const INSTANT_GRADIENTS: Array<[string, string]> = [
  ['#ff007f', '#7f00ff'], // Neon pink to purple
  ['#00f2fe', '#4facfe'], // Blue lagoons
  ['#ff0844', '#ffb199'], // Warm Flame
  ['#f12711', '#f5af19'], // Sunshine fire
  ['#11998e', '#38ef7d'], // Emerald teal
  ['#0f2027', '#2c5364'], // Deep metallic ocean
  ['#3a1c71', '#d76d77'], // Sunset fantasy
  ['#833ab4', '#fd1d1d'], // Berry jam
  ['#fcb045', '#fd1d1d'], // Autumn dawn
  ['#232526', '#414345'], // Steel carbon
  ['#000000', '#0f9b0f'], // Matrix terminal
  ['#ec008c', '#fc6767'], // Cherry blossom
  ['#1e3c72', '#2a5298'], // Navy uniform
  ['#fa709a', '#fee140'], // Sweet apricot
  ['#a8ff78', '#78ffd6'], // Spring leaves
];

export const FONT_PRESETS: FontPreset[] = [
  'Inter',
  'Space Grotesk',
  'Orbitron',
  'VT323',
  'Bebas Neue',
  'Playfair Display',
  'Fira Code',
  'Cinzel',
  'Montserrat'
];
