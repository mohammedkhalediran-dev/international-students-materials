// tests/mock_kv.mjs — يحاكي ما نستعمله من Cloudflare KV مباشرة (get arrayBuffer، put، delete) في الذاكرة.
export function kvOver() {
  const data = new Map();
  return {
    _data: data,
    async get(k) { const v = data.get(k); return v ? v.slice(0) : null; },
    async put(k, v) { data.set(k, v instanceof ArrayBuffer ? v.slice(0) : new Uint8Array(Buffer.from(v)).buffer); },
    async delete(k) { data.delete(k); }
  };
}
