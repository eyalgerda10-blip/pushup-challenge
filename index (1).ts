// רץ כל 15 דקות (מתוזמן ב-cron.sql):
// 1. שולח תזכורת למי שבחר את השעה הזו ועוד לא סימן היום.
// 2. מוחק סרטונים שעברו 24 שעות.
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import webpush from 'npm:web-push@3.6.7';
import { AwsClient } from 'npm:aws4fetch@1.0.20';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com', Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);
const R2 = Deno.env.get('R2_ACCOUNT_ID') ? {
  base: `https://${Deno.env.get('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com/${Deno.env.get('R2_BUCKET') ?? 'pushup-clips'}/`,
  aws: new AwsClient({ accessKeyId: Deno.env.get('R2_ACCESS_KEY_ID')!, secretAccessKey: Deno.env.get('R2_SECRET_ACCESS_KEY')!, service: 's3', region: 'auto' })
} : null;

function israelNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  const y = +p.year, m = +p.month, d = +p.day;
  const day = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  return { year: y, day, minutes: +p.hour * 60 + +p.minute };
}

// אותו חישוב עונש כמו באפליקציה: פספוס יום N = 2N על 3 הימים הבאים
function targetFor(done: Set<number>, joinDay: number, today: number) {
  const due: Record<number, number> = {};
  const add = (d: number, n: number) => { if (n > 0) due[d] = (due[d] ?? 0) + n; };
  for (let d = joinDay; d < today; d++) {
    if (done.has(d)) continue;
    add(d + 1, due[d] ?? 0);
    const t = 2 * d, b = Math.floor(t / 3), r = t % 3;
    [b + (r > 0 ? 1 : 0), b + (r > 1 ? 1 : 0), b].forEach((x, i) => add(d + 1 + i, x));
  }
  return { target: today + (due[today] ?? 0), penalty: due[today] ?? 0 };
}

async function cleanup() {
  const { data: old } = await admin.from('clips').select('id, object_key').lt('expires_at', new Date().toISOString()).limit(200);
  for (const c of old ?? []) {
    try {
      if (R2) await R2.aws.fetch(R2.base + c.object_key, { method: 'DELETE' });
      else await admin.storage.from('clips').remove([c.object_key]);
    } catch (e) { console.error('delete failed', c.id, e); }
    await admin.from('clips').delete().eq('id', c.id);
  }
  return old?.length ?? 0;
}

async function reminders() {
  const now = israelNow();
  const { data: members } = await admin.from('members').select('id, group_id, join_day, remind_time').not('remind_time', 'is', null);
  let sent = 0;
  for (const m of members ?? []) {
    const [h, mi] = String(m.remind_time).split(':').map(Number);
    const t = h * 60 + mi;
    if (!(t <= now.minutes && t > now.minutes - 15)) continue; // השעה שלו נפלה ברבע השעה האחרון
    const { data: rows } = await admin.from('checkins').select('day').eq('member_id', m.id);
    const done = new Set((rows ?? []).map((r) => r.day));
    if (done.has(now.day)) continue;
    const { target, penalty } = targetFor(done, m.join_day ?? 1, now.day);
    const { data: groupMates } = await admin.from('members').select('id').eq('group_id', m.group_id);
    const ids = (groupMates ?? []).map((g) => g.id);
    const { count } = await admin.from('checkins').select('member_id', { count: 'exact', head: true }).in('member_id', ids).eq('day', now.day);
    const body = (count ? `${count} מהקבוצה כבר סיימו. ` : '') + (penalty ? `כולל ${penalty} עונש.` : 'יאללה, לפני שהיום נגמר.');
    const { data: subs } = await admin.from('push_subs').select('*').eq('member_id', m.id);
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: `היום ${target} שכיבות`, body, url: './' }), { TTL: 3600 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from('push_subs').delete().eq('endpoint', s.endpoint);
        else console.error('push failed', code);
      }
    }
  }
  return sent;
}

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return new Response('no', { status: 401 });
  const deleted = await cleanup();
  const sent = await reminders();
  return new Response(JSON.stringify({ deleted, sent }), { headers: { 'Content-Type': 'application/json' } });
});
