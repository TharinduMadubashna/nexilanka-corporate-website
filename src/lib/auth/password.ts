import crypto from 'crypto';

const SCRYPT_PARAMS = {
  N: 16384, // CPU/memory cost factor
  r: 8,     // block size
  p: 1,     // parallelization
  maxmem: 32 * 1024 * 1024,
  keyLen: 64,
};

/**
 * Hashes a plaintext password using Node.js crypto.scrypt with a secure random 16-byte salt.
 * Output format: scrypt$N=16384,r=8,p=1$<saltHex>$<derivedKeyHex>
 */
export async function hashPassword(password: string): Promise<string> {
  if (!password || password.length < 8) {
    throw new Error('Password must be at least 8 characters long');
  }

  const salt = crypto.randomBytes(16).toString('hex');

  return new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      SCRYPT_PARAMS.keyLen,
      {
        cost: SCRYPT_PARAMS.N,
        blockSize: SCRYPT_PARAMS.r,
        parallelization: SCRYPT_PARAMS.p,
        maxmem: SCRYPT_PARAMS.maxmem,
      },
      (err, derivedKey) => {
        if (err) return reject(err);
        resolve(`scrypt$N=${SCRYPT_PARAMS.N},r=${SCRYPT_PARAMS.r},p=${SCRYPT_PARAMS.p}$${salt}$${derivedKey.toString('hex')}`);
      }
    );
  });
}

/**
 * Verifies a plaintext password against a stored scrypt hash string in constant time.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    const parts = storedHash.split('$');
    if (parts.length !== 4 || parts[0] !== 'scrypt') {
      // Legacy fallback check (salt:hash or plain sha256)
      if (storedHash.includes(':')) {
        const [hash, salt] = storedHash.split(':');
        const computed = crypto.createHash('sha256').update(password + salt).digest('hex');
        return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(hash));
      }
      return false;
    }

    const salt = parts[2];
    const originalHash = Buffer.from(parts[3], 'hex');

    return new Promise((resolve, reject) => {
      crypto.scrypt(
        password,
        salt,
        SCRYPT_PARAMS.keyLen,
        {
          cost: SCRYPT_PARAMS.N,
          blockSize: SCRYPT_PARAMS.r,
          parallelization: SCRYPT_PARAMS.p,
          maxmem: SCRYPT_PARAMS.maxmem,
        },
        (err, derivedKey) => {
          if (err) return reject(err);
          // Constant-time buffer comparison to prevent timing attacks
          if (derivedKey.length !== originalHash.length) {
            return resolve(false);
          }
          resolve(crypto.timingSafeEqual(derivedKey, originalHash));
        }
      );
    });
  } catch {
    return false;
  }
}
