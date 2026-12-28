// The owner's panel: reading, ticking off and deleting what players send in. Used by both servers.
const tries = new Map()
const hash = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
const same = async (a, b) => { const [x, y] = await Promise.all([hash(a), hash(b)]); return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0 } // takes as long for a near miss as for a wild guess

// answers [status, data]. auth is the Authorization header, who is the caller's address
export async function adminCall(room, { method, auth, body, who }, key) {
  if (!key || key.length < 12) return [503, { error: 'Set an admin password of at least 12 characters on this server first' }]
  const now = Date.now(), t = tries.get(who), recent = t && now - t.at < 60000
  if (recent && t.n >= 8) return [429, { error: 'Too many wrong tries. Wait a minute' }]
  if (!(await same(auth || '', `Bearer ${key}`))) { if (tries.size > 1000) tries.clear(); tries.set(who, { n: recent ? t.n + 1 : 1, at: now }); return [401, { error: 'Wrong password' }] }
  tries.delete(who)
  if (method === 'GET') return [200, room.feedback()]
  if (method !== 'POST') return [405, { error: 'Not allowed' }]
  let m; try { m = JSON.parse(body) } catch { return [400, { error: 'That request could not be read' }] }
  if (m?.do === 'kick' || m?.do === 'ban') return room.out(m.id, m.do === 'ban' ? { days: Math.max(0, Number(m.days) || 0), why: m.why } : {}) ? [200, room.feedback()] : [404, { error: 'That player could not be found' }]
  if (m?.do === 'erase' || m?.do === 'unban') return room[m.do](m.id) ? [200, room.feedback()] : [404, { error: 'That player is no longer there' }]
  return room.sort(m?.id, m?.do) ? [200, room.feedback()] : [404, { error: 'That message is no longer there' }]
}
