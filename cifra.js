/* Cifra: la explicación de cada incidente viaja cifrada con AES-GCM. Su llave sale de los secretos de las fichas del
   concepto, y cada secreto solo se abre con una ficha que la solución usa. Mismo formato que _fuente/cifra.py. */
(function (global) {
  'use strict';
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function abrir(dato, ...partes) {
    const raw = await crypto.subtle.digest('SHA-256', te.encode(partes.map(String).join('|')));
    const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const b = b64(dato);
    return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12))));
  }
  global.Cifra = { abrir };
})(typeof window !== 'undefined' ? window : globalThis);
