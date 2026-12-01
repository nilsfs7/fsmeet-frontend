/** Max length of the longer edge after resize (never upscaled). */
export const MAX_IMAGE_EDGE = 2000;

/**
 * Max binary size before Base64 sessionStorage (~5 MB quota, Base64 adds ~33%).
 * 3 MB binary is about 4 MB as a data URL, leaving room for other keys.
 */
export const MAX_IMAGE_STORAGE_BYTES = 3 * 1024 * 1024;

const INITIAL_QUALITY = 0.88;
const MIN_QUALITY = 0.4;
const QUALITY_STEP = 0.08;
const MIN_EDGE_SCALE = 0.5;
const EDGE_SCALE_STEP = 0.85;

export function formatFileSizeMb(bytes: number, locale?: string): string {
  const mb = bytes / (1024 * 1024);
  const formatted = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(mb);
  return `${formatted} MB`;
}

function replaceExtension(name: string, ext: string): string {
  const base = name.replace(/\.[^.]+$/, '').trim() || 'poster';
  return `${base}.${ext}`;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (!blob) {
          reject(new Error(`Cannot encode image as ${type}`));
          return;
        }
        resolve(blob);
      },
      type,
      quality,
    );
  });
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  if (typeof createImageBitmap !== 'function') {
    throw new Error('Image compression is not supported in this browser');
  }
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return await createImageBitmap(file);
  }
}

function canvasHasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const pixels = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 255) {
      return true;
    }
  }
  return false;
}

function drawScaled(bitmap: ImageBitmap, width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Cannot create canvas');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  return { canvas, ctx };
}

function targetSize(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width, height };
  }
  const scale = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * Shrinks and re-encodes an image so it fits sessionStorage after Base64 encoding.
 * Images already within the size and edge limits are returned unchanged.
 * Opaque images become JPEG; images with actual transparency become WebP.
 */
export async function compressImage(
  file: File,
  options?: { maxEdge?: number; maxBytes?: number; quality?: number },
): Promise<File> {
  const maxEdge = options?.maxEdge ?? MAX_IMAGE_EDGE;
  const maxBytes = options?.maxBytes ?? MAX_IMAGE_STORAGE_BYTES;
  const initialQuality = options?.quality ?? INITIAL_QUALITY;

  let bitmap: ImageBitmap;
  try {
    bitmap = await loadBitmap(file);
  } catch (error) {
    throw error instanceof Error ? error : new Error('Cannot read image');
  }

  try {
    const alreadyFits = file.size <= maxBytes && Math.max(bitmap.width, bitmap.height) <= maxEdge;
    if (alreadyFits) {
      return file;
    }

    let { width, height } = targetSize(bitmap.width, bitmap.height, maxEdge);
    let { canvas, ctx } = drawScaled(bitmap, width, height);

    const jpegType = file.type === 'image/jpeg' || file.type === 'image/jpg';
    const hasTransparency = !jpegType && canvasHasTransparency(ctx, width, height);
    let outputType = hasTransparency ? 'image/webp' : 'image/jpeg';
    let ext = hasTransparency ? 'webp' : 'jpg';

    let quality = initialQuality;
    let blob: Blob;
    try {
      blob = await canvasToBlob(canvas, outputType, quality);
    } catch (error) {
      if (!hasTransparency) {
        throw error;
      }
      // Older browsers may not encode WebP; flatten onto white and use JPEG.
      ctx.fillStyle = '#ffffff';
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillRect(0, 0, width, height);
      outputType = 'image/jpeg';
      ext = 'jpg';
      blob = await canvasToBlob(canvas, outputType, quality);
    }

    while (blob.size > maxBytes && (quality > MIN_QUALITY + 0.001 || width > Math.max(1, Math.round(targetSize(bitmap.width, bitmap.height, maxEdge).width * MIN_EDGE_SCALE)))) {
      if (quality - QUALITY_STEP >= MIN_QUALITY - 0.001) {
        quality = Math.max(MIN_QUALITY, quality - QUALITY_STEP);
      } else {
        width = Math.max(1, Math.round(width * EDGE_SCALE_STEP));
        height = Math.max(1, Math.round(height * EDGE_SCALE_STEP));
        ({ canvas, ctx } = drawScaled(bitmap, width, height));
        quality = initialQuality;
      }
      blob = await canvasToBlob(canvas, outputType, quality);
    }

    // If WebP is unsupported (toBlob falls through earlier) we already threw.
    // If the result is still over the limit, return it anyway so the caller can toast.
    if (blob.size >= file.size && file.size <= maxBytes) {
      return file;
    }

    return new File([blob], replaceExtension(file.name, ext), { type: outputType, lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}
