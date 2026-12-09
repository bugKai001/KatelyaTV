const PASSWORD_PREFIX = 'pbkdf2';
const DEFAULT_ITERATIONS = 210_000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

function getWebCrypto(): Crypto {
  const webCrypto = globalThis.crypto;
  if (!webCrypto?.subtle) {
    throw new Error('当前运行环境不支持 Web Crypto');
  }
  return webCrypto;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function derivePassword(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const webCrypto = getWebCrypto();
  const passwordKey = await webCrypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await webCrypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations,
    },
    passwordKey,
    HASH_BYTES * 8
  );
  return new Uint8Array(bits);
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) return false;

  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}

export function isPasswordHash(value: string): boolean {
  return value.startsWith(`${PASSWORD_PREFIX}$`);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = getWebCrypto().getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derivePassword(password, salt, DEFAULT_ITERATIONS);
  return [
    PASSWORD_PREFIX,
    DEFAULT_ITERATIONS,
    bytesToBase64(salt),
    bytesToBase64(hash),
  ].join('$');
}

export async function verifyPassword(
  storedPassword: string,
  password: string
): Promise<boolean> {
  if (!isPasswordHash(storedPassword)) {
    return storedPassword === password;
  }

  const [, iterationsRaw, saltRaw, expectedRaw] = storedPassword.split('$');
  const iterations = Number(iterationsRaw);
  if (
    !Number.isSafeInteger(iterations) ||
    iterations <= 0 ||
    iterations > 1_000_000 ||
    !saltRaw ||
    !expectedRaw
  ) {
    return false;
  }

  try {
    const salt = base64ToBytes(saltRaw);
    const expected = base64ToBytes(expectedRaw);
    const actual = await derivePassword(password, salt, iterations);
    return constantTimeEqual(actual, expected);
  } catch {
    return false;
  }
}
