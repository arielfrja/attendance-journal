/** Guide identity tokens: base64(UTF-8 of the name) in the `?g=` URL param. */

export function encodeGuideToken(name: string): string {
  try {
    const bytes = new TextEncoder().encode(String(name).trim());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  } catch {
    return btoa(String(name).trim());
  }
}

export function decodeGuideToken(token: string): string {
  try {
    const binary = atob(String(token).trim());
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return token;
  }
}

export function getQueryParam(name: string): string {
  return new URLSearchParams(window.location.search).get(name) || '';
}
