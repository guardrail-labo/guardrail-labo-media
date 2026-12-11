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

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return reply(request, '実験リクエスト・相談のページから送信してください。', 403);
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

  try {
    await env.REQUESTS_DB.prepare(
      'INSERT INTO experiment_requests (question, email) VALUES (?, ?)',
    ).bind(question, email).run();
  } catch (error) {
    console.error('Could not store experiment request', error.name);
    return reply(request, '現在、送信内容を保存できません。時間をおいてお試しください。', 503);
  }

  return reply(request, '送信内容を受け付けました。ありがとうございます。', 201);
}
