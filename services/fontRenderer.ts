import { CHINESE_LINES_POOL, ENGLISH_LINES_POOL, PREVIEW_CONFIG } from '../constants';
import { FontFile, GeneratedPreview } from '../types';

const getRandomItem = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// Helper to load font into the browser's FontFace API
const loadFont = async (fontFile: FontFile): Promise<string> => {
  const fontName = `PreviewFont_${fontFile.id}_${Math.random().toString(36).substr(2, 9)}`;
  const buffer = await fontFile.file.arrayBuffer();
  const fontFace = new FontFace(fontName, buffer);
  
  await fontFace.load();
  document.fonts.add(fontFace);
  return fontName;
};

// Measure text width helper
const getTextWidth = (ctx: CanvasRenderingContext2D, text: string, fontName: string, fontSize: number): number => {
  ctx.font = `${fontSize}px "${fontName}"`;
  return ctx.measureText(text).width;
};

// Measure text height (ascent + descent)
const getTextHeight = (ctx: CanvasRenderingContext2D, text: string, fontName: string, fontSize: number): number => {
  ctx.font = `${fontSize}px "${fontName}"`;
  const metrics = ctx.measureText(text);
  // Fallback for older browsers if actualBoundingBox is missing, though unlikely in modern envs
  return (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent) || fontSize;
};

export const generateFontPreview = async (fontFile: FontFile): Promise<GeneratedPreview> => {
  const { width, height, margin, lineSpacing, initialChineseSize } = PREVIEW_CONFIG;
  const maxTextWidth = width - (2 * margin);

  // 1. Prepare Content
  let chinese1 = getRandomItem(CHINESE_LINES_POOL);
  let chinese2 = getRandomItem(CHINESE_LINES_POOL);
  while (chinese1 === chinese2) {
    chinese2 = getRandomItem(CHINESE_LINES_POOL);
  }
  const english = getRandomItem(ENGLISH_LINES_POOL);
  const numberLine = "0123456789";

  const lines = [chinese1, chinese2, english, numberLine];

  // 2. Load Font
  const fontFamily = await loadFont(fontFile);

  // 3. Setup Canvas
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error("Could not get canvas context");

  // Background
  ctx.fillStyle = PREVIEW_CONFIG.backgroundColor;
  ctx.fillRect(0, 0, width, height);

  // 4. Calculate Font Sizes
  let chineseFontSize = initialChineseSize;
  
  // Decrease size until it fits
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const w1 = getTextWidth(ctx, chinese1, fontFamily, chineseFontSize);
    const w2 = getTextWidth(ctx, chinese2, fontFamily, chineseFontSize);
    
    if (Math.max(w1, w2) <= maxTextWidth || chineseFontSize <= 10) {
      break;
    }
    chineseFontSize -= 2;
  }

  const englishFontSize = Math.floor(chineseFontSize * 0.6);
  const numberFontSize = englishFontSize;

  const fontSizes = [chineseFontSize, chineseFontSize, englishFontSize, numberFontSize];

  // 5. Calculate Layout (Vertical Centering)
  const lineHeights = lines.map((line, idx) => 
    getTextHeight(ctx, line, fontFamily, fontSizes[idx])
  );

  const totalContentHeight = lineHeights.reduce((a, b) => a + b, 0) + (lineSpacing * 1.2 * (lines.length - 1));
  let currentY = (height - totalContentHeight) / 2;

  // 6. Draw Text
  ctx.fillStyle = PREVIEW_CONFIG.textColor;
  ctx.textBaseline = 'top'; // Easier to manage with bbox calculations

  lines.forEach((line, idx) => {
    const fontSize = fontSizes[idx];
    ctx.font = `${fontSize}px "${fontFamily}"`;
    
    const textWidth = ctx.measureText(line).width;
    const x = (width - textWidth) / 2;
    
    // Adjust Y to account for ascent (since we use top baseline, but metrics might vary)
    // To mimic PIL's centering exactly, we rely on the visual center.
    // However, simplest consistent approach with Canvas:
    const metrics = ctx.measureText(line);
    const actualHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    
    // Draw
    ctx.fillText(line, x, currentY); // Simplified Y positioning
    
    currentY += actualHeight + (lineSpacing * 1.2);
  });

  // 7. Draw Watermark
  ctx.font = `${PREVIEW_CONFIG.watermarkSize}px "${fontFamily}"`;
  ctx.fillStyle = PREVIEW_CONFIG.watermarkColor;
  const wmMetrics = ctx.measureText(PREVIEW_CONFIG.watermarkText);
  const wmWidth = wmMetrics.width;
  const wmHeight = wmMetrics.actualBoundingBoxAscent + wmMetrics.actualBoundingBoxDescent;
  
  const wmX = width - margin - wmWidth;
  const wmY = height - margin - wmHeight;
  
  ctx.fillText(PREVIEW_CONFIG.watermarkText, wmX, wmY);

  // 8. Output
  return new Promise<GeneratedPreview>((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) throw new Error("Canvas to Blob failed");
      const url = URL.createObjectURL(blob);
      const fileName = fontFile.name.replace(/\.[^/.]+$/, "") + "_preview.png";
      
      resolve({
        id: fontFile.id,
        fontName: fontFile.file.name,
        imageUrl: url,
        blob: blob,
        fileName: fileName
      });
    }, 'image/png');
  });
};