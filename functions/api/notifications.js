// うずしお（Muse）向けの未通知取得エンドポイント。
//
// GET  /api/notifications        未通知（last_reported_id より新しい）の投稿一覧を返す
// POST /api/notifications        { "ack_id": <id> } で「id まで通知済み」を記録する
//
// 認証: Authorization: Bearer <NOTIFICATION_TOKEN>
// NOTIFICATION_TOKEN は Cloudflare Pages の環境変数（Secret）に設定する。
// 未設定の場合は常に 503 を返し、情報を一切出さない。

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function timingSafeEqual(a, b) {
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i += 1) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

function authorized(request, env) {
  if (!env.NOTIFICATION_TOKEN) return false;
  const header = request.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  return token.length > 0 && timingSafeEqual(token, env.NOTIFICATION_TOKEN);
}

export async function onRequestGet({ request, env }) {
  if (!env.NOTIFICATION_TOKEN) return json({ error: 'not configured' }, 503);
  if (!authorized(request, env)) return json({ error: 'unauthorized' }, 401);

  const state = await env.REQUESTS_DB.prepare(
    'SELECT last_reported_id FROM request_notification_state WHERE id = 1',
  ).first();
  const lastReportedId = state?.last_reported_id ?? 0;

  const { results } = await env.REQUESTS_DB.prepare(
    `SELECT id, kind, question, email, created_at
       FROM experiment_requests
      WHERE id > ?
      ORDER BY id ASC
      LIMIT 100`,
  ).bind(lastReportedId).all();

  return json({ last_reported_id: lastReportedId, pending: results ?? [] });
}

export async function onRequestPost({ request, env }) {
  if (!env.NOTIFICATION_TOKEN) return json({ error: 'not configured' }, 503);
  if (!authorized(request, env)) return json({ error: 'unauthorized' }, 401);

  let ackId;
  try {
    const body = await request.json();
    ackId = body?.ack_id;
  } catch {
    return json({ error: 'invalid json' }, 400);
  }
  if (!Number.isInteger(ackId) || ackId < 0) {
    return json({ error: 'ack_id must be a non-negative integer' }, 400);
  }

  // 後戻りしないよう、現在値より大きい場合のみ更新する
  await env.REQUESTS_DB.prepare(
    `UPDATE request_notification_state
        SET last_reported_id = ?
      WHERE id = 1 AND last_reported_id < ?`,
  ).bind(ackId, ackId).run();

  const state = await env.REQUESTS_DB.prepare(
    'SELECT last_reported_id FROM request_notification_state WHERE id = 1',
  ).first();
  return json({ last_reported_id: state?.last_reported_id ?? ackId });
}
