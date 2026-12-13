import crypto from 'crypto';

const PREVIEW_SECRET = process.env.CMS_PREVIEW_SECRET || 'nexilanka-cms-preview-hmac-sha256-secret-key-2026';
export const PREVIEW_COOKIE_NAME = 'nexilanka_preview_active';

export interface PreviewTokenPayload {
  slug: string;
  userId: number;
  exp: number; // Unix timestamp in seconds
}

/**
 * Creates a signed cryptographic HMAC-SHA256 preview token for safe draft viewing.
 */
export function generatePreviewToken(slug: string, userId: number, durationSeconds: number = 3600): string {
  const exp = Math.floor(Date.now() / 1000) + durationSeconds;
  const data = JSON.stringify({ slug, userId, exp });
  const encodedData = Buffer.from(data, 'utf-8').toString('base64url');
  
  const hmac = crypto.createHmac('sha256', PREVIEW_SECRET);
  hmac.update(encodedData);
  const signature = hmac.digest('base64url');
  
  return `${encodedData}.${signature}`;
}

/**
 * Verifies the cryptographic signature and expiration of a preview token.
 */
export function verifyPreviewToken(token: string): { valid: boolean; payload?: PreviewTokenPayload; error?: string } {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) {
      return { valid: false, error: 'MALFORMED_TOKEN' };
    }
    
    const [encodedData, signature] = parts;
    const hmac = crypto.createHmac('sha256', PREVIEW_SECRET);
    hmac.update(encodedData);
    const expectedSig = hmac.digest('base64url');
    
    // Constant-time signature verification
    const sigBuf = Buffer.from(signature, 'utf-8');
    const expectedSigBuf = Buffer.from(expectedSig, 'utf-8');
    if (sigBuf.length !== expectedSigBuf.length || !crypto.timingSafeEqual(sigBuf, expectedSigBuf)) {
      return { valid: false, error: 'INVALID_SIGNATURE' };
    }
    
    const decodedJson = Buffer.from(encodedData, 'base64url').toString('utf-8');
    const payload: PreviewTokenPayload = JSON.parse(decodedJson);
    
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp < now) {
      return { valid: false, error: 'TOKEN_EXPIRED' };
    }
    
    return { valid: true, payload };
  } catch (err: any) {
    return { valid: false, error: err.message || 'VERIFICATION_FAILED' };
  }
}
