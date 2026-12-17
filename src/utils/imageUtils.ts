/**
 * Client-side image compression and center-cropping helpers for StudentSpend avatars.
 * Keeps photos compact (~25–45 KB JPEG) so localStorage persistence never hits quota limits.
 */

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i;

export function isLikelyImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return IMAGE_EXT_REGEX.test(file.name || '');
}

/**
 * Center-crops and resizes an uploaded image File into a crisp square JPEG Data URL.
 */
export async function compressImageFileToAvatarDataUrl(
  file: File,
  targetSize = 320
): Promise<string> {
  if (!isLikelyImageFile(file)) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Could not decode this image format. Try JPG or PNG.'));
      el.src = objectUrl;
    });

    const sw = img.naturalWidth || img.width;
    const sh = img.naturalHeight || img.height;
    if (!sw || !sh) {
      throw new Error('Selected image appears empty.');
    }

    const side = Math.min(sw, sh);
    const sx = Math.floor((sw - side) / 2);
    const sy = Math.floor((sh - side) / 2);

    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas unavailable.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetSize, targetSize);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    return canvas.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Captures and center-crops a live <video> camera frame into a square JPEG Data URL.
 */
export function captureVideoFrameToAvatarDataUrl(
  video: HTMLVideoElement,
  mirror: boolean,
  targetSize = 320
): string {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) {
    throw new Error('Camera feed is still starting. Please wait a moment.');
  }

  const side = Math.min(vw, vh);
  const sx = Math.floor((vw - side) / 2);
  const sy = Math.floor((vh - side) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable.');
  }

  ctx.save();
  if (mirror) {
    ctx.translate(targetSize, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, side, side, 0, 0, targetSize, targetSize);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.88);
}
