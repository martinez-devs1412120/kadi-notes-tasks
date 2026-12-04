// Push a short notification to the signed-in user's other devices.
//
// Deploy: supabase functions deploy notify-change
// The function runs with the service role, so it can read the caller's device
// tokens. It never trusts a user id from the request body.

import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const CHUNK = 100;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const authorization = req.headers.get('Authorization');
  if (!supabaseUrl || !serviceKey) return json({ error: 'Server is not configured' }, 500);
  if (!authorization) return json({ error: 'Missing authorization' }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const token = authorization.replace(/^Bearer\s+/i, '');
  const {
    data: { user },
    error: userError,
  } = await admin.auth.getUser(token);
  if (userError || !user) return json({ error: 'Invalid session' }, 401);

  let body: { titles?: unknown; deviceId?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const titles = Array.isArray(body.titles)
    ? body.titles
        .filter((title): title is string => typeof title === 'string' && title.trim().length > 0)
        .map((title) => title.trim().slice(0, 120))
        .slice(0, 3)
    : [];

  if (!titles.length) return json({ sent: 0, devices: 0 });

  const deviceId = typeof body.deviceId === 'string' ? body.deviceId.slice(0, 128) : null;
  let query = admin.from('devices').select('expo_push_token').eq('user_id', user.id);
  if (deviceId) query = query.neq('id', deviceId);

  const { data: devices, error: deviceError } = await query;
  if (deviceError) return json({ error: deviceError.message }, 500);

  const tokens = [...new Set((devices ?? []).map((row) => row.expo_push_token as string))]
    .filter((pushToken) => pushToken.startsWith('ExponentPushToken') || pushToken.startsWith('ExpoPushToken'));

  if (!tokens.length) return json({ sent: 0, devices: 0 });

  const message =
    titles.length === 1
      ? `New task: ${titles[0]}`
      : `${titles.length} new tasks, including “${titles[0]}”`;

  const messages = tokens.map((to) => ({
    to,
    title: 'Kadi',
    body: message,
    sound: 'default',
    priority: 'high',
    channelId: 'reminders',
    data: { app: 'kadi', type: 'sync' },
  }));

  let sent = 0;
  const failed: string[] = [];
  const stale = new Set<string>();

  for (let index = 0; index < messages.length; index += CHUNK) {
    const chunk = messages.slice(index, index + CHUNK);
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(chunk),
      });
      if (!response.ok) {
        failed.push(`Expo push API returned ${response.status}`);
        continue;
      }
      const result = (await response.json()) as {
        data?: Array<{ status?: string; details?: { error?: string } }>;
      };
      (result.data ?? []).forEach((ticket, ticketIndex) => {
        if (ticket.status === 'ok') {
          sent += 1;
          return;
        }
        const error = ticket.details?.error;
        if (error) failed.push(error);
        if (error === 'DeviceNotRegistered' && chunk[ticketIndex]) {
          stale.add(chunk[ticketIndex].to);
        }
      });
    } catch (error) {
      failed.push(error instanceof Error ? error.message : 'Push request failed');
    }
  }

  if (stale.size) {
    await admin
      .from('devices')
      .delete()
      .eq('user_id', user.id)
      .in('expo_push_token', [...stale]);
  }

  return json({ sent, devices: tokens.length, errors: failed.slice(0, 5) });
});
