// Vercel Serverless Function: Studio-grade Korean Voice TTS powered by Gemini 3.8 Flash TTS

export const config = {
  runtime: 'nodejs',
};

interface TtsRequestBody {
  text?: string;
  style?: string;
  voice?: string;
}

export default async function handler(req: {
  method?: string;
  body?: TtsRequestBody | string;
}, res: {
  status: (code: number) => {
    json: (body: unknown) => void;
    send: (body: Buffer) => void;
  };
  setHeader: (name: string, value: string) => void;
}) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body: TtsRequestBody = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  } catch {
    res.status(400).json({ error: 'Invalid JSON body' });
    return;
  }

  const text = (body.text || '').trim().slice(0, 180);
  if (!text) {
    res.status(400).json({ error: 'Empty text' });
    return;
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    res.status(503).json({ error: 'GEMINI_API_KEY_MISSING' });
    return;
  }

  const style =
    body.style ||
    'warm, cheerful, bright Korean kindergarten storyteller speaking playfully and clearly to a 4-year-old child';
  const voiceName = body.voice || 'Leda';

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text,
                  speech_metadata: {
                    style,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName,
                },
              },
            },
          },
        }),
      }
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      res.status(response.status).json({
        error: 'GEMINI_TTS_ERROR',
        status: response.status,
        detail: detail.slice(0, 260),
      });
      return;
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { mimeType?: string; data?: string };
          }>;
        };
      }>;
    };

    const inline = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inline?.data) {
      res.status(502).json({ error: 'NO_AUDIO_RETURNED' });
      return;
    }

    const buf = Buffer.from(inline.data, 'base64');
    res.setHeader('Content-Type', inline.mimeType || 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.status(200).send(buf);
  } catch (err) {
    res.status(500).json({
      error: 'TTS_FAILED',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
