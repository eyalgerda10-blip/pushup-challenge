// נותן כתובת זמנית להעלאה או לצפייה בסרטון.
// אם הוגדרו סודות של R2 הסרטונים נשמרים ב-Cloudflare R2, ואם לא, באחסון של Supabase (דלי בשם clips).
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import { AwsClient } from 'npm:aws4fetch@1.0.20';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const R2 = Deno.env.get('R2_ACCOUNT_ID') ? {
  account: Deno.env.get('R2_ACCOUNT_ID')!,
  bucket: Deno.env.get('R2_BUCKET') ?? 'pushup-clips',
  aws: new AwsClient({ accessKeyId: Deno.env.get('R2_ACCESS_KEY_ID')!, secretAccessKey: Deno.env.get('R2_SECRET_ACCESS_KEY')!, service: 's3', region: 'auto' })
} : null;

async function r2Presign(method: 'PUT' | 'GET', key: string, seconds: number) {
  const url = new URL(`https://${R2!.account}.r2.cloudflarestorage.com/${R2!.bucket}/${key}`);
  url.searchParams.set('X-Amz-Expires', String(seconds));
  const signed = await R2!.aws.sign(new Request(url, { method }), { aws: { signQuery: true } });
  return signed.url;
}

const MAX_BYTES = 300 * 1024 * 1024;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return json({ error: 'צריך להיות מחובר' }, 401);
    const { data: me } = await admin.from('members').select('id, group_id').eq('user_id', u.user.id).limit(1).single();
    if (!me) return json({ error: 'אתה לא בקבוצה' }, 403);
    const body = await req.json();

    if (body.action === 'upload') {
      if (typeof body.size === 'number' && body.size > MAX_BYTES) return json({ error: 'הסרטון גדול מדי. נסה לצלם בתוך האפליקציה' }, 400);
      const ext = String(body.content_type ?? '').includes('webm') ? 'webm' : 'mp4';
      const key = `${me.group_id}/${me.id}/${Date.now()}.${ext}`;
      const { data: clip, error } = await admin.from('clips')
        .insert({ group_id: me.group_id, member_id: me.id, day: Number(body.day) || 1, object_key: key, caption: String(body.caption ?? '').slice(0, 80) || null })
        .select('id').single();
      if (error) throw error;
      let url: string;
      if (R2) url = await r2Presign('PUT', key, 900);
      else {
        const { data, error: e2 } = await admin.storage.from('clips').createSignedUploadUrl(key);
        if (e2) throw e2;
        url = data.signedUrl;
      }
      return json({ clip_id: clip.id, url });
    }

    if (body.action === 'view') {
      const { data: clip } = await admin.from('clips').select('object_key, group_id, expires_at').eq('id', body.clip_id).single();
      if (!clip || clip.group_id !== me.group_id || new Date(clip.expires_at) < new Date()) return json({ error: 'הסרטון כבר לא זמין' }, 404);
      if (R2) return json({ url: await r2Presign('GET', clip.object_key, 3600) });
      const { data, error } = await admin.storage.from('clips').createSignedUrl(clip.object_key, 3600);
      if (error) throw error;
      return json({ url: data.signedUrl });
    }
    return json({ error: 'פעולה לא מוכרת' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: 'משהו השתבש בשרת' }, 500);
  }
});
