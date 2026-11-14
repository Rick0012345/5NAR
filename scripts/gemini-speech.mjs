import {setTimeout as delay} from 'node:timers/promises';

export const model = 'gemini-3.8-flash-tts';

export async function synthesize({apiKey, voice, speechText, style}) {
  let response;
  try {
    const request = {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(90_000),
      headers: {'x-goog-api-key': apiKey, 'content-type': 'application/json'},
      body: JSON.stringify({
        model,
        input: [{
          type: 'user_input',
          content: [{type: 'text', text: speechText, annotations: [{type: 'speech_metadata', style}]}],
        }],
        response_format: {type: 'audio', mime_type: 'audio/wav'},
        generation_config: {speech_config: [{voice}]},
        store: false,
      }),
    };
    response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', request);
    if (response.status === 429) {
      console.log('Gemini limitou a frequência. Nova tentativa em 60 segundos.');
      await response.body?.cancel();
      await delay(60_000);
      response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        ...request,
        signal: AbortSignal.timeout(90_000),
      });
    }
  } catch {
    throw new Error('Gemini: a conexão caiu ou excedeu o tempo limite.');
  }
  if (!response.ok) throw new Error(`Gemini: HTTP ${response.status}.`);

  const data = await response.json();
  const audio = data.steps
    ?.filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .findLast((item) => item.type === 'audio' && typeof item.data === 'string');
  if (!audio?.data) throw new Error('Gemini não retornou o áudio solicitado.');

  const usage = Object.fromEntries(
    Object.entries(data.usage ?? {}).filter(([, count]) => Number.isSafeInteger(count) && count >= 0),
  );
  return {wav: Buffer.from(audio.data, 'base64'), usage};
}
