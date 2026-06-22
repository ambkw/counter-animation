import { CounterConfig, GeneratorSettings } from './types';

/**
 * Formats a given number based on counter padding and prefix/suffix configurations.
 */
export function formatValue(val: number, padZeros: boolean, padLength: number, prefix: string, suffix: string): string {
  const isNegative = val < 0;
  let str = Math.abs(val).toString();
  if (padZeros && str.length < padLength) {
    str = '0'.repeat(padLength - str.length) + str;
  }
  return `${prefix}${isNegative ? '-' : ''}${str}${suffix}`;
}

/**
 * Generates the stable sequence of numbers.
 */
export function generateSequence(config: CounterConfig): number[] {
  const { start, end, mode, frameCount } = config;
  if (frameCount <= 1) return [start];

  if (mode === 'incremental') {
    const seq: number[] = [];
    for (let i = 0; i < frameCount; i++) {
      const ratio = i / (frameCount - 1);
      const val = start + (end - start) * ratio;
      seq.push(Math.round(val));
    }
    return seq;
  } else {
    // Random mode: values between start and end
    const seq: number[] = [];
    const min = Math.min(start, end);
    const max = Math.max(start, end);

    seq.push(start);
    for (let i = 1; i < frameCount - 1; i++) {
      const rand = min + Math.random() * (max - min);
      seq.push(Math.round(rand));
    }
    if (frameCount > 1) {
      seq.push(end);
    }
    return seq;
  }
}

/**
 * Renders a specific frame to the canvas context based on settings and preloaded assets.
 */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frameIndex: number,
  totalFrames: number,
  settings: GeneratorSettings,
  sequence: number[],
  bgImageElement: HTMLImageElement | null
): void {
  // 1. Clear background
  ctx.clearRect(0, 0, width, height);

  // 2. Draw backgrounds if not transparent
  if (settings.bgType !== 'transparent') {
    if (settings.bgType === 'solid') {
      ctx.fillStyle = settings.bgColor;
      ctx.fillRect(0, 0, width, height);
    } else if (settings.bgType === 'gradient') {
      let grad: CanvasGradient;
      if (settings.gradient.type === 'linear') {
        const angleRad = (settings.gradient.angle * Math.PI) / 180;
        // Bounding box center coordinates projection
        const r = Math.max(width, height) / 2;
        const x1 = width / 2 - Math.cos(angleRad) * r;
        const y1 = height / 2 - Math.sin(angleRad) * r;
        const x2 = width / 2 + Math.cos(angleRad) * r;
        const y2 = height / 2 + Math.sin(angleRad) * r;
        grad = ctx.createLinearGradient(x1, y1, x2, y2);
      } else {
        // Radial
        grad = ctx.createRadialGradient(
          width / 2,
          height / 2,
          0,
          width / 2,
          height / 2,
          Math.max(width, height) / 1.5
        );
      }
      grad.addColorStop(0, settings.gradient.startColor);
      grad.addColorStop(1, settings.gradient.endColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // Process image background layer
    if (settings.bgType === 'image' && bgImageElement) {
      ctx.save();
      ctx.globalAlpha = settings.image.opacity;

      // Blur filter (if browsers support it)
      if (settings.image.blur > 0) {
        ctx.filter = `blur(${settings.image.blur}px)`;
      }

      const iw = bgImageElement.width;
      const ih = bgImageElement.height;

      if (settings.image.fit === 'stretch') {
        ctx.drawImage(bgImageElement, 0, 0, width, height);
      } else if (settings.image.fit === 'cover') {
        const scale = Math.max(width / iw, height / ih);
        const nw = iw * scale;
        const nh = ih * scale;
        const nx = (width - nw) / 2;
        const ny = (height - nh) / 2;
        ctx.drawImage(bgImageElement, nx, ny, nw, nh);
      } else {
        // contain
        const scale = Math.min(width / iw, height / ih);
        const nw = iw * scale;
        const nh = ih * scale;
        const nx = (width - nw) / 2;
        const ny = (height - nh) / 2;
        ctx.drawImage(bgImageElement, nx, ny, nw, nh);
      }
      ctx.restore();
    }
  }

  // 3. Prepare counter text value
  const val = sequence[frameIndex] ?? 0;
  const text = formatValue(
    val,
    settings.counter.padZeros,
    settings.counter.padLength,
    settings.counter.prefix,
    settings.counter.suffix
  );

  // 4. Calculate effect transformations
  ctx.save();
  const centerX = width / 2;
  const centerY = height / 2;
  ctx.translate(centerX, centerY);

  let scale = 1;
  let rotate = 0;
  let dx = 0;
  let dy = 0;
  let blurAmount = 0;

  const progress = totalFrames > 1 ? frameIndex / (totalFrames - 1) : 0.5;
  const intensity = settings.effectIntensity;

  if (settings.effect === 'pulse') {
    const cycleVal = Math.sin(progress * Math.PI * 2);
    scale = 1 + cycleVal * 0.18 * intensity;
  } else if (settings.effect === 'shake') {
    // Generate simple pseudo-random offsets based on frame count
    if (frameIndex > 0 && frameIndex < totalFrames - 1) {
      dx = Math.sin(frameIndex * 1.7) * 15 * intensity;
      dy = Math.cos(frameIndex * 2.3) * 15 * intensity;
    }
  } else if (settings.effect === 'rotate') {
    const cycleVal = Math.sin(progress * Math.PI * 2);
    rotate = cycleVal * 0.15 * intensity;
  } else if (settings.effect === 'slide-up') {
    dy = (progress - 0.5) * 50 * intensity;
  } else if (settings.effect === 'blur-in') {
    const cycleVal = Math.sin(progress * Math.PI); // 1 at peak
    blurAmount = (1 - cycleVal) * 12 * intensity;
  }

  // Apply transforms
  ctx.scale(scale, scale);
  ctx.rotate(rotate);
  ctx.translate(dx, dy);

  if (blurAmount > 0) {
    ctx.filter = `blur(${blurAmount}px)`;
  }

  // Text Alignments
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Calculate dynamic font size relative to output canvas width
  const fontSize = Math.round((settings.font.size / 100) * width);
  ctx.font = `${settings.font.italic ? 'italic ' : ''}${settings.font.weight} ${fontSize}px "${settings.font.family}"`;

  // Draw Glow under the text
  if (settings.font.glowBlur > 0 && settings.font.glowColor) {
    ctx.save();
    ctx.shadowColor = settings.font.glowColor;
    ctx.shadowBlur = settings.font.glowBlur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = settings.font.glowColor;
    // Draw 2 times for absolute neon power
    ctx.fillText(text, 0, 0);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  // Configure standard shadow
  if (settings.font.shadowBlur > 0 && settings.font.shadowColor) {
    ctx.shadowColor = settings.font.shadowColor;
    ctx.shadowBlur = settings.font.shadowBlur;
    ctx.shadowOffsetX = settings.font.shadowOffsetX;
    ctx.shadowOffsetY = settings.font.shadowOffsetY;
  } else {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }

  // Draw core filled text
  ctx.fillStyle = settings.font.color;
  ctx.fillText(text, 0, 0);

  // Clear shadow before stroke to avoid double shadow and blurred stroke
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.filter = 'none';

  // Draw Stroke outline on top
  if (settings.font.outlineWidth > 0 && settings.font.outlineColor) {
    ctx.strokeStyle = settings.font.outlineColor;
    // Stroke width relative to width of canvas
    const strokeWidth = (settings.font.outlineWidth / 100) * width;
    ctx.lineWidth = Math.max(1, strokeWidth);
    ctx.strokeText(text, 0, 0);
  }

  ctx.restore();
}
