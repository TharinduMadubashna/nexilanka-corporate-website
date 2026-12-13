import crypto from 'crypto';
import path from 'path';

export interface ValidatedImage {
  fileName: string;
  originalName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  fileSize: number;
  filePath: string;
  width: number;
  height: number;
}

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

/**
 * Validates magic bytes, enforces format restriction, file size,
 * extracts dimensions, and generates safe randomized filename.
 */
export function validateAndParseImage(buffer: Buffer, rawOriginalName: string): ValidatedImage {
  // 1. File size check
  if (!buffer || buffer.length === 0) {
    throw new Error('EMPTY_FILE: Uploaded file is empty.');
  }

  if (buffer.length > MAX_FILE_SIZE) {
    throw new Error(`FILE_TOO_LARGE: File size exceeds the maximum limit of 5 MB (${(buffer.length / (1024 * 1024)).toFixed(2)} MB uploaded).`);
  }

  // 2. Magic bytes verification
  let mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | null = null;
  let ext = '';

  // JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    mimeType = 'image/jpeg';
    ext = 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  else if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    mimeType = 'image/png';
    ext = 'png';
  }
  // WebP: RIFF (52 49 46 46) ... WEBP (57 45 42 50)
  else if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    mimeType = 'image/webp';
    ext = 'webp';
  }

  if (!mimeType) {
    throw new Error(
      'UNSUPPORTED_MEDIA_TYPE: File signature does not match allowed image formats. Only genuine JPEG, PNG, and WebP files are accepted.'
    );
  }

  // 3. Extract dimensions
  let width = 0;
  let height = 0;

  try {
    if (mimeType === 'image/png' && buffer.length >= 24) {
      width = buffer.readUInt32BE(16);
      height = buffer.readUInt32BE(20);
    } else if (mimeType === 'image/jpeg') {
      let offset = 2;
      while (offset < buffer.length - 8) {
        if (buffer[offset] !== 0xff) break;
        const marker = buffer[offset + 1];
        // SOF0 (0xC0), SOF1 (0xC1), SOF2 (0xC2)
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          height = buffer.readUInt16BE(offset + 5);
          width = buffer.readUInt16BE(offset + 7);
          break;
        }
        const len = buffer.readUInt16BE(offset + 2);
        offset += 2 + len;
      }
    } else if (mimeType === 'image/webp' && buffer.length >= 30) {
      const chunkHeader = buffer.toString('ascii', 12, 16);
      if (chunkHeader === 'VP8 ' && buffer.length >= 30) {
        // Lossy VP8
        width = (buffer[26] | (buffer[27] << 8)) & 0x3fff;
        height = (buffer[28] | (buffer[29] << 8)) & 0x3fff;
      } else if (chunkHeader === 'VP8L' && buffer.length >= 25) {
        // Lossless VP8L
        const b0 = buffer[21];
        const b1 = buffer[22];
        const b2 = buffer[23];
        const b3 = buffer[24];
        width = 1 + (((b1 & 0x3f) << 8) | b0);
        height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
      } else if (chunkHeader === 'VP8X' && buffer.length >= 30) {
        // Extended VP8X
        width = 1 + buffer.readUIntLE(24, 3);
        height = 1 + buffer.readUIntLE(27, 3);
      }
    }
  } catch {
    // If dimension extraction encountered unusual frame, continue with 0
  }

  // 4. Sanitize original filename (strip path and illegal characters)
  const safeOriginalName = path.basename(rawOriginalName).replace(/[^a-zA-Z0-9._-]/g, '_');

  // 5. Generate unique UUID filename
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const filePath = `/uploads/${fileName}`;

  return {
    fileName,
    originalName: safeOriginalName,
    mimeType,
    fileSize: buffer.length,
    filePath,
    width: width || 800,
    height: height || 600,
  };
}
