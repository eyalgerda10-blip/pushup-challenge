// שכבת הנתונים. שני מצבים:
// 1. הדגמה: בלי שרת, הכל נשמר בטלפון, עם חברים מומצאים. נדלק כשאין כתובת שרת ב-config.js.
// 2. אמיתי: Supabase (טבלאות וכניסה) + פונקציית clip-url (סרטונים ב-R2 או ב-Supabase).
import { memberStats, penaltyParts } from './core.js';

const CFG = window.APP_CONFIG || {};
export const DEMO = !CFG.supabaseUrl;

// ---------- מצב הדגמה ----------
function demoToday(realDay) {
  const q = new URLSearchParams(location.search).get('day');
  return q ? Math.max(1, Math.min(365, +q)) : realDay;
}

function seedDemo(today) {
  const friends = [
    ['נועם', '#C6F432', []], ['איתי', '#22D3EE', [17]], ['דניאל', '#FF7A1A', [25]],
    ['עומר', '#F472B6', [12, today - 6]], ['יונתן', '#FFFFFF', [8, 20, today - 1]]
  ];
  const members = friends.map(([name, color], i) => ({ id: 'f' + i, name, color, join_day: 1, is_admin: i === 0 }));
  const checkins = [];
  friends.forEach(([, , miss], i) => {
    const done = new Set(), counts = new Map();
    for (let d = 1; d < today; d++) if (!miss.includes(d)) done.add(d);
    if (i < 3) done.add(today);
    const s = memberStats({ done, counts, joinDay: 1, today });
    for (const d of done) checkins.push({ member_id: 'f' + i, day: d, count: d + (s.due[d] || 0) });
  });
  return { group: { id: 'demo', code: 'PUSH47', name: 'אתגר 365', year: 2027 }, members, checkins, clips: [], reactions: [], me: null, pins: {} };
}

function demoBackend(realDay) {
  const KEY = 'pushup365-demo';
  const today = demoToday(realDay);
  let st = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (!st || st.seedDay !== today) { st = seedDemo(today); st.seedDay = today; }
  const save = () => localStorage.setItem(KEY, JSON.stringify(st));
  const blobs = new Map();
  const meOrThrow = () => { if (!st.me) throw new Error('לא מחובר'); return st.me; };
  return {
    demo: true,
    today,
    async session() { return st.me ? { memberId: st.me, group: st.group } : null; },
    async preview(code) { return code.toUpperCase() === st.group.code ? { name: st.group.name, names: st.members.map((m) => m.name) } : null; },
    async createGroup(groupName, name, color, pin) { return this.joinGroup(st.group.code, name, color, pin); },
    async joinGroup(code, name, color, pin) {
      if (code.toUpperCase() !== st.group.code) throw new Error('לא מצאתי קבוצה עם הקוד הזה. בהדגמה הקוד הוא PUSH47');
      if (st.members.some((m) => m.name === name)) throw new Error('השם הזה כבר תפוס בקבוצה');
      const id = 'me';
      st.members.push({ id, name, color, join_day: 1, is_admin: false, remind_time: null });
      // בהדגמה "אתה" עשית הכל חוץ משני ימים, כדי שיהיה מה לראות
      const done = new Set(), counts = new Map();
      for (let d = 1; d < today; d++) if (d !== today - 2 && d !== Math.floor(today * 0.7)) done.add(d);
      const s = memberStats({ done, counts, joinDay: 1, today });
      for (const d of done) st.checkins.push({ member_id: id, day: d, count: d + (s.due[d] || 0) });
      st.me = id; st.pins[id] = pin; save();
      return { memberId: id };
    },
    async recover(code, name, pin) {
      const m = st.members.find((x) => x.name === name);
      if (!m || st.pins[m.id] !== pin) throw new Error('קוד שחזור לא נכון');
      st.me = m.id; save(); return { memberId: m.id };
    },
    async load() { return { group: st.group, members: st.members, checkins: st.checkins, me: st.me }; },
    async checkin(day, count) { const me = meOrThrow(); st.checkins = st.checkins.filter((c) => !(c.member_id === me && c.day === day)); st.checkins.push({ member_id: me, day, count }); save(); },
    async undo(day) { const me = meOrThrow(); st.checkins = st.checkins.filter((c) => !(c.member_id === me && c.day === day)); save(); },
    async setReminder(time) { const m = st.members.find((x) => x.id === meOrThrow()); m.remind_time = time; save(); },
    async savePush() { /* בהדגמה אין שרת ששולח */ },
    async listClips() { return st.clips.filter((c) => c.expires > Date.now()).map((c) => ({ ...c, reactions: st.reactions.filter((r) => r.clip_id === c.id) })); },
    async clipUrl(id) { return blobs.get(id) || null; },
    async thumbs(ids) { const o = {}; ids.forEach((id) => { if (blobs.get(id)) o[id] = { url: blobs.get(id), kind: 'video' }; }); return o; },
    async uploadClip(blob, day, caption, onProgress, thumb) {
      const id = 'c' + Date.now();
      blobs.set(id, URL.createObjectURL(blob));
      for (let p = 0; p <= 100; p += 20) { onProgress && onProgress(p); await new Promise((r) => setTimeout(r, 120)); }
      st.clips.unshift({ id, member_id: meOrThrow(), day, caption, created_at: new Date().toISOString(), expires: Date.now() + 86400000 });
      save();
    },
    async react(clipId, kind, on) {
      const me = meOrThrow();
      st.reactions = st.reactions.filter((r) => !(r.clip_id === clipId && r.member_id === me && r.kind === kind));
      if (on) st.reactions.push({ clip_id: clipId, member_id: me, kind });
      save();
    },
    async removeMember(id) { st.members = st.members.filter((m) => m.id !== id); save(); },
    async leave() { localStorage.removeItem(KEY); }
  };
}

// ---------- מצב אמיתי ----------
async function realBackend(realDay) {
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.49.1');
  const sb = createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  const ensureUser = async () => {
    const { data } = await sb.auth.getSession();
    if (data.session) return data.session.user;
    const r = await sb.auth.signInAnonymously();
    if (r.error) throw new Error('לא הצלחתי להתחבר לשרת');
    return r.data.user;
  };
  const rpc = async (fn, args) => {
    await ensureUser();
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw new Error(error.message);
    if (data && data.error) throw new Error(data.error);
    return data;
  };
  // הטלפון זוכר איזה חבר הוא (אם פעם היה ביותר מקבוצה אחת, הולכים לזאת שנכנס אליה אחרונה)
  const ME_KEY = 'pushup365-member';
  let meId = null;
  const setMe = (id) => { meId = id; try { localStorage.setItem(ME_KEY, id); } catch (e) { /* */ } return id; };
  const fn = async (name, body) => {
    const { data, error } = await sb.functions.invoke(name, { body });
    if (error) throw new Error('השרת לא הגיב. נסה שוב');
    if (data && data.error) throw new Error(data.error);
    return data;
  };
  return {
    demo: false,
    today: realDay,
    async session() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return null;
      const { data: rows } = await sb.from('members').select('id, group_id, created_at').eq('user_id', data.session.user.id).order('created_at', { ascending: false });
      if (!rows || !rows.length) return null;
      let saved = null; try { saved = localStorage.getItem(ME_KEY); } catch (e) { /* */ }
      const pick = rows.find((r) => r.id === saved) || rows[0];
      setMe(pick.id);
      return { memberId: meId };
    },
    async preview(code) { const d = await rpc('group_preview', { p_code: code }); return d; },
    async createGroup(groupName, name, color, pin) { const d = await rpc('create_group', { p_group_name: groupName, p_name: name, p_color: color, p_pin: pin }); setMe(d.member_id); return { memberId: meId, code: d.code }; },
    async joinGroup(code, name, color, pin) { const d = await rpc('join_group', { p_code: code, p_name: name, p_color: color, p_pin: pin }); setMe(d.member_id); return { memberId: meId }; },
    async recover(code, name, pin) { const d = await rpc('recover_member', { p_code: code, p_name: name, p_pin: pin }); setMe(d.member_id); return { memberId: meId }; },
    async load() {
      const { data: me } = await sb.from('members').select('group_id').eq('id', meId).single();
      const [g, m, c] = await Promise.all([
        sb.from('groups').select('*').eq('id', me.group_id).single(),
        sb.from('members').select('id, name, color, join_day, is_admin, remind_time').eq('group_id', me.group_id).order('created_at'),
        sb.from('checkins').select('member_id, day, count').in('member_id', (await sb.from('members').select('id').eq('group_id', me.group_id)).data.map((x) => x.id))
      ]);
      return { group: g.data, members: m.data, checkins: c.data || [], me: meId };
    },
    async checkin(day, count) { const { error } = await sb.from('checkins').insert({ member_id: meId, day, count }); if (error) throw new Error(error.message); },
    async undo(day) { await sb.from('checkins').delete().eq('member_id', meId).eq('day', day); },
    async setReminder(time) {
      const { data, error } = await sb.from('members').update({ remind_time: time }).eq('id', meId).select('id');
      if (error || !data || !data.length) throw new Error('השעה לא נשמרה בשרת. נסה שוב');
    },
    async savePush(sub) {
      const j = sub.toJSON();
      await sb.from('push_subs').delete().eq('endpoint', j.endpoint);
      const { error } = await sb.from('push_subs').insert({ endpoint: j.endpoint, member_id: meId, p256dh: j.keys.p256dh, auth: j.keys.auth });
      if (error) throw new Error('ההרשמה להתראות לא נשמרה בשרת');
    },
    async listClips() {
      const { data } = await sb.from('clips').select('id, member_id, day, caption, created_at, reactions(member_id, kind)').eq('ready', true).order('created_at', { ascending: false });
      return data || [];
    },
    async clipUrl(id) { const d = await fn('clip-url', { action: 'view', clip_id: id }); return d.url; },
    async thumbs(ids) { if (!ids.length) return {}; const d = await fn('clip-url', { action: 'thumbs', clip_ids: ids }); return d.thumbs || {}; },
    async uploadClip(blob, day, caption, onProgress, thumb) {
      if (!blob || blob.size < 20000) throw new Error('הסרטון יצא ריק. צלם שוב או בחר מהגלריה');
      const d = await fn('clip-url', { action: 'upload', member_id: meId, day, caption, content_type: blob.type || 'video/mp4', size: blob.size, has_thumb: !!thumb });
      if (thumb && d.thumb_url) { try { await fetch(d.thumb_url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: thumb }); } catch (e) { /* בלי תמונה זה עדיין עובד */ } }
      await new Promise((resolve, reject) => {
        const x = new XMLHttpRequest();
        x.open('PUT', d.url);
        x.setRequestHeader('Content-Type', blob.type || 'video/mp4');
        x.upload.onprogress = (e) => e.lengthComputable && onProgress && onProgress(Math.round((e.loaded / e.total) * 100));
        x.onload = () => (x.status < 300 ? resolve() : reject(new Error('ההעלאה נכשלה. נסה שוב')));
        x.onerror = () => reject(new Error('ההעלאה נכשלה. בדוק את החיבור'));
        x.send(blob);
      });
      // השרת בודק שהקובץ באמת הגיע ולא ריק, ורק אז הסרטון נחשב
      await fn('clip-url', { action: 'commit', member_id: meId, clip_id: d.clip_id });
    },
    async react(clipId, kind, on) {
      if (on) await sb.from('reactions').insert({ clip_id: clipId, member_id: meId, kind });
      else await sb.from('reactions').delete().match({ clip_id: clipId, member_id: meId, kind });
    },
    async removeMember(id) { await rpc('remove_member', { p_member: id }); },
    async leave() { await sb.auth.signOut(); }
  };
}

export async function makeBackend(realDay) { return DEMO ? demoBackend(realDay) : realBackend(realDay); }
export { penaltyParts };
