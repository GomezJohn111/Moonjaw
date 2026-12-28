// Voice may only ever travel through a relay. These two throw away anything that could tell one player where another one is.
// The browser uses them before sending and after receiving, and the server uses them on everything it passes on.
const wipe = (l) => l.replace(/ raddr \S+/, ' raddr 0.0.0.0').replace(/ rport \d+/, ' rport 0')
export const relayed = (c) => typeof c === 'string' && c.length < 400 && /^(a=)?candidate:/.test(c) && / typ relay( |$)/.test(c)
export const cleanIce = (i) => (i && relayed(i.candidate) ? { candidate: wipe(i.candidate), sdpMid: typeof i.sdpMid === 'string' ? i.sdpMid.slice(0, 16) : null, sdpMLineIndex: Number.isInteger(i.sdpMLineIndex) ? i.sdpMLineIndex : 0 } : null)
export function cleanSdp(d) {
  if (!d || !['offer', 'answer'].includes(d.type) || typeof d.sdp !== 'string' || d.sdp.length > 16000 || /^m=(?!audio )/m.test(d.sdp)) return null // sound only
  return { type: d.type, sdp: d.sdp.split(/\r?\n/).filter((l) => l && (!l.startsWith('a=candidate') || relayed(l))).map((l) => (l.startsWith('a=candidate') ? wipe(l) : l.replace(/^(c=|a=rtcp:\d+ )IN IP[46] \S+/, '$1IN IP4 0.0.0.0').replace(/^(o=\S+ \S+ \S+) IN IP[46] \S+/, '$1 IN IP4 127.0.0.1'))).join('\r\n') + '\r\n' }
}
// from whatever list of servers we are given, only the relays. A "stun" server would tell the browser its own address, so those go
export const relaysOnly = (l) => (Array.isArray(l) ? l : [l]).flatMap((s) => { const urls = [s?.urls].flat().filter((u) => typeof u === 'string' && /^turns?:/.test(u) && !/:53(\?|$)/.test(u)); return urls.length && s.username && s.credential ? [{ urls, username: String(s.username), credential: String(s.credential) }] : [] })
