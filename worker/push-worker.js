// Cloudflare Worker: שולח התראות (FCM) עבור האפליקציה. מחליף את Cloud Functions, בלי תשלום ובלי כרטיס אשראי.
// הגדרות ב-Cloudflare (Settings > Variables and Secrets):
//   SERVICE_ACCOUNT  (Secret)  כל התוכן של קובץ ה-JSON מ-Firebase > Project settings > Service accounts
//   APP_URL          (Text)    כתובת האפליקציה ב-GitHub Pages, למשל https://USER.github.io/REPO/

let cached = null; // { token, exp }

const enc = new TextEncoder();
function b64u(buf) {
  let s = '';
  const a = new Uint8Array(buf);
  for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp > now + 60) return cached.token;
  const head = b64u(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claim = b64u(enc.encode(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now, exp: now + 3600
  })));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + claim));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + claim + '.' + b64u(sig)
  });
  const j = await res.json();
  if (!res.ok || !j.access_token) throw new Error('auth: ' + (j.error_description || j.error || res.status));
  cached = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return cached.token;
}

// המרה מהפורמט של Firestore REST לאובייקט רגיל
function val(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('mapValue' in v) return obj(v.mapValue.fields);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  return null;
}
function obj(fields) { const o = {}; for (const k in (fields || {})) o[k] = val(fields[k]); return o; }

const FS = 'https://firestore.googleapis.com/v1/';

async function getDoc(pid, tok, coll, id, mask) {
  let url = FS + 'projects/' + pid + '/databases/(default)/documents/' + coll + '/' + encodeURIComponent(id);
  if (mask) url += '?' + mask.map(m => 'mask.fieldPaths=' + m).join('&');
  const res = await fetch(url, { headers: { Authorization: 'Bearer ' + tok } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('firestore: ' + res.status);
  return obj((await res.json()).fields);
}

async function listTokens(pid, tok) {
  const out = [];
  let page = '';
  do {
    const res = await fetch(FS + 'projects/' + pid + '/databases/(default)/documents/tokens?pageSize=300' + (page ? '&pageToken=' + encodeURIComponent(page) : ''),
      { headers: { Authorization: 'Bearer ' + tok } });
    if (!res.ok) throw new Error('tokens: ' + res.status);
    const j = await res.json();
    (j.documents || []).forEach(d => {
      const f = obj(d.fields);
      out.push({ path: d.name, token: f.token || d.name.split('/').pop(), name: f.name || '', role: f.role || '' });
    });
    page = j.nextPageToken || '';
  } while (page);
  return out;
}

function fcmSend(pid, tok, token, title, body, link) {
  // badge: האייקון הקטן בשורת ההתראות באנדרואיד (אוטו במקום הפעמון של Chrome). icon: התמונה בתוך ההתראה
  const base = link.endsWith('/') ? link : link + '/';
  const notification = { icon: base + 'icons/icon-192.png', badge: base + 'icons/badge-96.png' };
  return fetch('https://fcm.googleapis.com/v1/projects/' + pid + '/messages:send', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: { token, notification: { title, body },
      // Urgency high: הטלפון מעיר את עצמו ומציג מיד, גם כשהאפליקציה סגורה והמכשיר במצב חיסכון. TTL: לשמור יום אם המכשיר כבוי
      webpush: { headers: { Urgency: 'high', TTL: '86400' }, notification, fcm_options: { link } } } })
  });
}

async function sendOne(pid, tok, t, title, body, link) {
  const res = await fcmSend(pid, tok, t.token, title, body, link);
  if (res.ok) return true;
  // מזהה שכבר לא קיים (האפליקציה הוסרה או ההרשאה בוטלה): מוחקים אותו
  if (res.status === 404) {
    await fetch(FS + t.path, { method: 'DELETE', headers: { Authorization: 'Bearer ' + tok } }).catch(() => {});
  }
  return false;
}

const CARS = { niro: 'קיה נירו', picanto: 'קיה פיקנטו', any: 'רכב כלשהו', both: 'שני הרכבים' };
const PARTS = { morning: 'בוקר', noon: 'צהרים', evening: 'ערב' };
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
// 2026-12-09 -> 09.12.2026
const dmy = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : (s || ''); };
const when = r => r.rec
  ? 'כל יום ' + (Array.isArray(r.dows) ? r.dows : []).map(i => DAYS[i]).filter(Boolean).join(', ')
  : dmy(r.date);
// תיאור קצר של הבקשה: רכב · מתי · חלק ביום · סיבה
const describe = r => [CARS[r.car] || '', when(r), r.part ? PARTS[r.part] : (r.parent ? '' : 'כל היום'), r.reason || '']
  .filter(Boolean).join(' · ');
const hasOk = r => r.status === 'approved' || !!(r.ok && Object.keys(r.ok).length);
const approvers = r => [r.ok && r.ok.mom ? 'אמא' : '', r.ok && r.ok.dad ? 'אבא' : ''].filter(Boolean).join(' ו');

// מחזיר { filter, title, body } או null אם אין מה לשלוח. הטקסט נבנה תמיד מהנתונים שב-Firestore, לא ממה שהדפדפן שלח.
async function build(pid, tok, kind, id, d) {
  if (kind === 'ext') {
    const v = await getDoc(pid, tok, 'vehicles', id, ['ext', 'retBy', 'name']);
    if (!v || !v.ext || !v.retBy) return null;
    return { filter: t => t.name === v.retBy, title: 'בקשת הארכה מ' + (v.ext.by || ''),
      body: [CARS[id] || v.name || '', 'להחזיר עד ' + (v.ext.txt || '')].filter(Boolean).join(' · ') };
  }
  if (kind === 'ret') {   // הורה ביקש שהרכב יחזור עד שעה מסוימת: מודיעים למי שהרכב אצלו
    const v = await getDoc(pid, tok, 'vehicles', id, ['retEnd', 'retTxt', 'retBy', 'takenBy', 'status', 'name']);
    if (!v || v.status !== 'no' || !v.takenBy || !v.retBy || v.takenBy === v.retBy || !(v.retEnd > Date.now())) return null;
    return { filter: t => t.name === v.takenBy,
      title: v.retBy + (v.retBy === 'אמא' ? ' ביקשה' : ' ביקש') + ' שהרכב יחזור עד ' + (v.retTxt || ''),
      body: CARS[id] || v.name || '' };
  }
  const r = await getDoc(pid, tok, 'requests', id);
  if (!r || !r.by) return null;
  if (kind === 'new') {
    if (r.car === 'anyweek' || r.rejected || !(Date.now() - (r.at || 0) < 10 * 60 * 1000)) return null;
    const title = 'בקשת רכב מ' + r.by, body = describe(r);
    return r.parent
      ? { filter: t => t.role === 'parent' && t.name !== r.by, title, body }
      : { filter: t => t.role === 'parent', title, body };
  }
  // d: בבקשה קבועה שהרכב שלה נבחר כל שבוע, האישור או הדחייה הם למופע של תאריך מסוים
  let q = r;
  if (d) {
    const o = r.occ && r.occ[d];
    if (!o || r.rejected) return null;
    q = Object.assign({}, r, { rec: false, date: d, car: o.car || r.car, ok: o.ok || {}, rejected: o.rejectedBy || '', status: '' });
  }
  const mine = t => t.name === r.by;
  if (kind === 'rejected') {
    if (!q.rejected) return null;
    return { filter: mine, title: 'הבקשה שלך נדחתה על ידי ' + q.rejected, body: describe(q) };
  }
  if (q.rejected || !hasOk(q)) return null;
  const who = approvers(q);
  if (kind === 'approved') {   // אישור של אחד ההורים מספיק
    return { filter: mine, title: 'הבקשה שלך אושרה ✓' + (who ? ' על ידי ' + who : ''), body: describe(q) };
  }
  return null;
}

export default {
  async fetch(req, env) {
    let appUrl = '', origin = '';
    try { appUrl = env.APP_URL || ''; origin = new URL(appUrl).origin; } catch (e) {}
    const cors = { 'Access-Control-Allow-Origin': origin || 'null', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    const reply = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors) });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method === 'GET') {
      // בדיקת תקינות: פותחים את כתובת ה-Worker בדפדפן
      let saOk = false;
      try { const s = JSON.parse(env.SERVICE_ACCOUNT); saOk = !!(s.project_id && s.client_email && s.private_key); } catch (e) {}
      return reply({ worker: 'ok', APP_URL: origin ? 'ok' : 'missing', SERVICE_ACCOUNT: saOk ? 'ok' : 'missing' });
    }
    if (req.method !== 'POST') return reply({ error: 'method' }, 405);
    if (!origin || req.headers.get('Origin') !== origin) return reply({ error: 'origin' }, 403);

    try {
      const sa = JSON.parse(env.SERVICE_ACCOUNT);
      const p = JSON.parse(await req.text());
      // בדיקה יזומה מהאפליקציה: שולחים רק למכשיר שביקש, ומחזירים את הסיבה המדויקת אם נכשל
      if (p.kind === 'test') {
        const token = String(p.token || '');
        if (token.length < 20 || token.length > 4096) return reply({ error: 'bad request' }, 400);
        const at = await accessToken(sa);
        const t = (await listTokens(sa.project_id, at)).find(x => x.token === token);
        if (!t) return reply({ sent: 0, error: 'unregistered', detail: 'המכשיר לא רשום ב-Firestore. בדוק ש-firestore.rules פורסם.' });
        const res = await fcmSend(sa.project_id, at, token, 'בדיקת התראות ✓', 'ההתראות עובדות במכשיר של ' + (t.name || ''), appUrl);
        if (res.ok) return reply({ sent: 1 });
        let detail = String(res.status);
        try { const j = await res.json(); if (j.error) detail += ' ' + (j.error.status || '') + ': ' + (j.error.message || ''); } catch (e) {}
        return reply({ sent: 0, error: 'fcm', detail });
      }
      const kind = String(p.kind || ''), id = String(p.id || ''), d = String(p.d || '');
      if (!/^(new|approved|rejected|ext|ret)$/.test(kind) || !/^[\w-]{1,64}$/.test(id) || !/^(\d{4}-\d{2}-\d{2})?$/.test(d)) return reply({ error: 'bad request' }, 400);
      const tok = await accessToken(sa);
      const msg = await build(sa.project_id, tok, kind, id, d);
      if (!msg) return reply({ sent: 0 });
      const targets = (await listTokens(sa.project_id, tok)).filter(msg.filter);
      const results = await Promise.all(targets.map(t => sendOne(sa.project_id, tok, t, msg.title, msg.body, appUrl).catch(() => false)));
      return reply({ sent: results.filter(Boolean).length, targets: targets.length });
    } catch (e) {
      return reply({ error: String(e && e.message || e) }, 500);
    }
  }
};
