// Memeriksa token "Sign in with Google" langsung di server.
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), teks = (b) => JSON.parse(new TextDecoder().decode(b));
let kunci = null, sampai = 0;
async function ambilKunci(env) {
  if (env.KUNCI_UJI) return JSON.parse(env.KUNCI_UJI); // hanya saat tes di komputer sendiri
  if (kunci && Date.now() < sampai) return kunci;
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs'); if (!r.ok) throw new Error('kunci google');
  kunci = (await r.json()).keys; sampai = Date.now() + 3600_000; return kunci;
}
// Mengembalikan { sub, email }, atau null kalau tokennya palsu, basi, atau bukan untuk game ini.
export async function periksaGoogle(token, nonce, env) {
  try {
    const [a, b, c] = String(token).split('.'), kepala = teks(b64(a)), isi = teks(b64(b)); if (kepala.alg !== 'RS256') return null;
    const jwk = (await ambilKunci(env)).find((k) => k.kid === kepala.kid); if (!jwk) return null;
    const k = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, b64(c), new TextEncoder().encode(`${a}.${b}`))) return null;
    const kini = Date.now() / 1000;
    if (!env.GOOGLE_KLIEN || isi.aud !== env.GOOGLE_KLIEN || !['accounts.google.com', 'https://accounts.google.com'].includes(isi.iss)) return null;
    if (!(isi.exp > kini - 30) || !(isi.iat > kini - 3600) || !nonce || isi.nonce !== nonce) return null;
    if (typeof isi.sub !== 'string' || typeof isi.email !== 'string' || isi.email_verified !== true) return null;
    return { sub: isi.sub, email: isi.email.toLowerCase().slice(0, 200) };
  } catch (e) { if (e.message === 'kunci google') throw e; return null; }
}
