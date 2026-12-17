/**
 * Token 加解密（Web Crypto API）
 * ------------------------------------------------------------
 * 以「主辦人密碼」經 PBKDF2-SHA256 推導金鑰，再用 AES-GCM 加密 GitHub Token。
 * 程式中只存放加密後的內容；輸入正確密碼才能解開 Token。
 *
 * 注意：加密強度取決於密碼長度。密碼越長、越難猜，越難被暴力破解。
 * 產生新的加密內容請使用 tools/encrypt-token.html。
 */

const DEFAULT_ITERATIONS = 1_000_000;

const toBase64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromBase64 = text => Uint8Array.from(atob(text), ch => ch.charCodeAt(0));

async function deriveKey(password, salt, iterations) {
  const material = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/**
 * 加密 Token
 * @returns {Promise<{ iterations: number, salt: string, iv: string, data: string }>}
 */
export async function encryptToken(token, password, iterations = DEFAULT_ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, iterations);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(token));
  return { iterations, salt: toBase64(salt), iv: toBase64(iv), data: toBase64(data) };
}

/**
 * 解密 Token；密碼錯誤時回傳 null
 * @param {{ iterations: number, salt: string, iv: string, data: string }} encrypted
 */
export async function decryptToken(encrypted, password) {
  try {
    const key = await deriveKey(password, fromBase64(encrypted.salt), encrypted.iterations);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(encrypted.iv) }, key, fromBase64(encrypted.data),
    );
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}
