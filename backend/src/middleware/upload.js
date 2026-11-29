import multer from 'multer';
import ApiError from '../utils/ApiError.js';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Keeps the uploaded file in memory (not on disk) until we have checked that it really is an image.
 * The browser's claimed file type is only a first filter; the real check is in detectImageType().
 */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) callback(null, true);
    else callback(new ApiError(400, 'Upload a JPG, PNG, or WebP image.', 'INVALID_FILE_TYPE'));
  },
}).single('image');

/** Wraps multer so its errors become friendly ApiErrors. */
export function handleImageUpload(req, res, next) {
  imageUpload(req, res, (error) => {
    if (!error) return next();
    if (error instanceof ApiError) return next(error);
    if (error.code === 'LIMIT_FILE_SIZE') return next(new ApiError(413, 'Images must be 2 MB or smaller.', 'FILE_TOO_LARGE'));
    return next(new ApiError(400, 'The upload could not be read. Try a different image.', 'UPLOAD_FAILED'));
  });
}

/**
 * Looks at the first bytes of the file ("magic numbers") to find its real type.
 * A file renamed from .exe to .png fails this check.
 */
export function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}
