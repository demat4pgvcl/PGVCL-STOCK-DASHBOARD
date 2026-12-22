/* Shared crypto helpers (WebCrypto). Data on GitHub is AES-256-GCM encrypted; passwords never leave the browser. */
(function (root) {
  const ITER = 600000, enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = u => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  async function pbkdf(pw, salt, iter) {
    const km = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter || ITER }, km, 256));
  }
  const aes = (raw, use) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, use);
  async function seal(raw, bytes) {
    const iv = rnd(12);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(raw, ['encrypt']), bytes));
    return { iv: b64(iv), ct: b64(ct) };
  }
  async function unseal(raw, o) {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, await aes(raw, ['decrypt']), unb64(o.ct)));
  }
  const sealJSON = (k, obj) => seal(k, enc.encode(JSON.stringify(obj)));
  const unsealJSON = async (k, o) => JSON.parse(dec.decode(await unseal(k, o)));
  async function userId(sid, name) {
    const h = await crypto.subtle.digest('SHA-256', enc.encode(sid + '|' + name.trim().toLowerCase()));
    return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  root.SD = { ITER, b64, unb64, rnd, pbkdf, seal, unseal, sealJSON, unsealJSON, userId };
})(typeof window !== 'undefined' ? window : globalThis);
