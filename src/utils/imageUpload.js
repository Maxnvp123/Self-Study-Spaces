import { assertSupabase } from '../lib/supabase';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_RAW_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const DEFAULT_MAX_WIDTH = 1200;
const DEFAULT_QUALITY = 0.8;
const STORAGE_BUCKET = 'spot-photos';

export function validateImageFile(file) {
  if (!file) {
    return 'Please select an image file.';
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return 'Only JPG, PNG, and WebP images are supported.';
  }
  if (file.size > MAX_RAW_SIZE_BYTES) {
    return 'Image must be 5 MB or smaller.';
  }
  return null;
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Resizes and compresses an image client-side using HTML5 Canvas.
 * Max width 1200px, quality 0.8, preferring WebP with JPEG fallback.
 */
export async function compressImage(
  file,
  { maxWidth = DEFAULT_MAX_WIDTH, quality = DEFAULT_QUALITY } = {}
) {
  const img = await loadImageFromFile(file);

  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image compression.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Prefer WebP; fall back to JPEG if WebP encoding isn't supported
  let blob = await canvasToBlob(canvas, 'image/webp', quality);
  let contentType = 'image/webp';

  if (!blob || blob.type !== 'image/webp') {
    blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    contentType = 'image/jpeg';
  }

  if (!blob) {
    throw new Error('Failed to compress image.');
  }

  return { blob, contentType };
}

/**
 * Validates, compresses, and uploads a study spot photo to Supabase Storage
 * under `${spotId}/${userId}-${timestamp}.webp`.
 */
export async function uploadSpotPhoto(file, spotId, userId) {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const supabase = assertSupabase();
  const { blob, contentType } = await compressImage(file);
  const timestamp = Date.now();
  const storagePath = `${spotId}/${userId}-${timestamp}.webp`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, blob, {
      contentType,
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Failed to upload photo.');
  }

  const { data: publicUrlData } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(storagePath);

  return {
    publicUrl: publicUrlData.publicUrl,
    storagePath,
  };
}

export async function deleteStoragePhoto(storagePath) {
  if (!storagePath) return;
  const supabase = assertSupabase();
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([storagePath]);

  if (error) {
    throw new Error(error.message || 'Failed to remove photo from storage.');
  }
}
