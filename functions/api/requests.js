const KINDS = new Set(['training', 'experiment', 'contact']);
const KIND_LABELS = {
  training: 'AI研修相談',
  experiment: '実験リクエスト',
  contact: 'お問い合わせ',
};

function reply(request, message, status) {
  if (request.headers.get('Accept')?.includes('application/json')) {
    return Response.json({ message }, { status });
  }
  if (status === 201) {
    return new Response(null, { status: 303, headers: { Location: '/request/thanks/' } });
  }
  return new Response(message, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

// 通知メール。フォーム送信が入ったら、うずしおの Muse Mail
// （uzushio@muse.ai）宛に送る。本人のメールには送らない。
// RESEND_API_KEY と NOTIFY_FROM が未設定の間は通知をスキップし、
// D1への保存のみ行う（設定手順は README「投稿の通知」）。
// 保存が正、通知は補助：送信に失敗しても受付は成功扱いで、失敗はログに残す。
async function notifyByEmail(env, { id, kind, question, email, receivedAt }) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_FROM) {
    console.log('Notification email skipped: RESEND_API_KEY or NOTIFY_FROM not set');
    return;
  }
  const to = env.NOTIFY_TO || 'uzushio@muse.ai';
  const receivedJst = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(receivedAt);
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.NOTIFY_FROM,
        to: [to],
        reply_to: email,
        subject: `[Guardrail Labo Media] ${KIND_LABELS[kind]}が届きました`,
        text: [
          'Guardrail Labo Media のフォームに新しい投稿がありました。',
          '',
          `種別: ${KIND_LABELS[kind]}`,
          `受付日時: ${receivedJst}（日本時間）`,
          `返信用メールアドレス: ${email}`,
          ...(id ? [`受付ID: ${id}`] : []),
          '',
          '--- 本文 ---',
          question,
          '--- ここまで ---',
          '',
          'うずしおへ：内容を新井さんに伝え、必要なら返信の下書きを用意してください。',
        ].join('\n'),
      }),
    });
    if (!response.ok) {
      console.error('Notification email failed with status', response.status);
    }
  } catch (error) {
    console.error('Could not send notification email', error.name);
  }
}

export async function onRequestPost({ request, env, waitUntil }) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return reply(request, 'フォームのページから送信してください。', 403);
  }

  if (!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) {
    return reply(request, '送信形式を確認してください。', 415);
  }

  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let body = '';
  let length = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 16000) {
      await reader.cancel();
      return reply(request, '入力が長すぎます。', 413);
    }
    body += decoder.decode(value, { stream: true });
  }
  body += decoder.decode();
  const fields = new URLSearchParams(body);

  // ハニーポット: 人間には見えない欄が埋まっていたら、成功を装って捨てる
  if (fields.get('website')) {
    return reply(request, '送信内容を受け付けました。ありがとうございます。', 201);
  }

  const kind = fields.get('kind')?.trim() ?? 'experiment';
  if (!KINDS.has(kind)) {
    return reply(request, '送信種別を確認してください。', 400);
  }

  const question = fields.get('question')?.trim() ?? '';
  const email = fields.get('email')?.trim() ?? '';
  if (question.length < 10 || question.length > 1000) {
    return reply(request, '10〜1000文字で入力してください。', 400);
  }

  // Use the same address syntax as an HTML email input.
  const emailPattern = /^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;
  if (email.length > 254 || !emailPattern.test(email)) {
    return reply(request, '返信用メールアドレスを正しく入力してください。', 400);
  }

  let insertedId;
  try {
    const result = await env.REQUESTS_DB.prepare(
      'INSERT INTO experiment_requests (kind, question, email) VALUES (?, ?, ?)',
    ).bind(kind, question, email).run();
    insertedId = result?.meta?.last_row_id;
  } catch (error) {
    console.error('Could not store inquiry', error.name);
    return reply(request, '現在、送信内容を保存できません。時間をおいてお試しください。', 503);
  }

  const notification = notifyByEmail(env, {
    id: insertedId,
    kind,
    question,
    email,
    receivedAt: new Date(),
  });
  if (waitUntil) {
    waitUntil(notification);
  } else {
    await notification;
  }

  return reply(request, '送信内容を受け付けました。ありがとうございます。', 201);
}
