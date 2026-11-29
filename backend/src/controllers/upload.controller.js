import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { detectImageType } from '../middleware/upload.js';

/**
 * POST /api/uploads  (admin) - multipart form with one field named "image".
 * Saves the image under a random name and returns its URL, e.g. { url: "/uploads/3f9c...a1.jpg" }.
 * The original file name is never used, so it cannot be used to overwrite files.
 */
export async function uploadImage(req, res) {
  if (!req.file) throw new ApiError(400, 'Choose an image to upload.', 'NO_FILE');

  const extension = detectImageType(req.file.buffer);
  if (!extension) throw new ApiError(400, 'This file is not a valid JPG, PNG, or WebP image.', 'INVALID_FILE_TYPE');

  const fileName = `${crypto.randomBytes(16).toString('hex')}.${extension}`;
  await fs.mkdir(env.UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(env.UPLOAD_DIR, fileName), req.file.buffer);

  res.status(201).json({ success: true, message: 'Image uploaded.', data: { url: `/uploads/${fileName}` } });
}
