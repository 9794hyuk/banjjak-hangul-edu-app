// Vercel Serverless Function: Custom Teenieping Storybook Generator powered by Gemini 4 Hydrogen

export const config = {
  runtime: 'nodejs',
};

interface StoryRequestBody {
  childName?: string;
  heroes?: string[];
  theme?: string;
  customPrompt?: string;
  difficulty?: 'easy' | 'batchim' | 'long';
  knownSyllables?: string[];
  clientApiKey?: string;
}

interface GeneratedPage {
  sceneBg: string;
  words: string[];
}

interface GeneratedStory {
  title: string;
  coverEmoji: string;
  pages: GeneratedPage[];
}

export default async function handler(req: {
  method?: string;
  body?: StoryRequestBody | string;
}, res: {
  status: (code: number) => { json: (body: unknown) => void };
  setHeader: (name: string, value: string) => void;
}) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body: StoryRequestBody = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  } catch {
    res.status(400).json({ error: 'Invalid JSON body' });
    return;
  }

  const apiKey = (body.clientApiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    res.status(503).json({ error: 'GEMINI_API_KEY_MISSING' });
    return;
  }

  const childName = (body.childName || '앤써니').trim().slice(0, 20);
  const heroes = (body.heroes?.length ? body.heroes : ['하츄핑']).slice(0, 3);
  const theme = (body.theme || '반짝 티니핑 모험').trim().slice(0, 40);
  const customPrompt = (body.customPrompt || '').trim().slice(0, 200);
  const difficulty = body.difficulty || 'easy';
  const knownSyllables = (body.knownSyllables || []).slice(0, 12);

  const difficultyRule =
    difficulty === 'easy'
      ? '48개월 유아가 혼자 읽을 수 있도록 받침이 거의 없는 아주 쉬운 단어 위주로, 각 페이지마다 짧은 어절 3개씩 구성하세요.'
      : difficulty === 'batchim'
        ? '5~6세 유아가 쉬운 받침(ㄱ,ㄴ,ㄹ,ㅁ,ㅂ,ㅅ,ㅇ — 예: 별, 달, 곰, 선물, 수박, 사랑)을 자연스럽게 읽을 수 있도록 각 페이지마다 3~4개 어절로 구성하세요.'
        : '6~7세 유아가 재미있게 소리 내어 읽을 수 있도록 자연스럽고 따뜻한 문장으로 각 페이지마다 4~5개 어절로 구성하세요.';

  const prompt = `당신은 대한민국 최고의 유아 한글 동화책 작가입니다.
아이 이름: ${childName}
주인공 티니핑: ${heroes.join(', ')}
배경/테마: ${theme}
${customPrompt ? `부모님/아이의 스토리 요청: ${customPrompt}` : ''}
아이가 최근 연습한 글자/단어: ${knownSyllables.length ? knownSyllables.join(', ') : '사자, 나비, 별, 달, 선물'}

규칙:
1. ${difficultyRule}
2. 총 4페이지 분량의 기승전결이 있는 사랑스럽고 신나는 티니핑 동화책을 써주세요.
3. 마지막 4페이지에는 반드시 아이 이름(${childName})을 넣어서 따뜻하게 칭찬하며 마무리하세요.
4. 각 페이지의 words 배열은 띄어쓰기 단위의 어절 배열이어야 합니다. (예: ["하츄핑이", "별을", "보아요."])
5. sceneBg는 밝고 부드러운 파스텔 배경 hex 색상 코드(#FFF4FA, #F6F3FF, #FFF8EC, #EFF9FF 등)로 지정하세요.
6. 반드시 순수 JSON만 반환하세요.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: 'low' },
            responseSchema: {
              type: 'OBJECT',
              properties: {
                title: { type: 'STRING' },
                coverEmoji: { type: 'STRING' },
                pages: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      sceneBg: { type: 'STRING' },
                      words: {
                        type: 'ARRAY',
                        items: { type: 'STRING' },
                      },
                    },
                    required: ['sceneBg', 'words'],
                  },
                },
              },
              required: ['title', 'coverEmoji', 'pages'],
            },
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      res.status(response.status).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        status: response.status,
        detail: errText.slice(0, 300),
      });
      return;
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      res.status(502).json({ error: 'EMPTY_GEMINI_RESPONSE' });
      return;
    }

    const parsed = JSON.parse(rawText) as GeneratedStory;
    if (!parsed?.pages?.length) {
      res.status(502).json({ error: 'INVALID_STORY_PAYLOAD' });
      return;
    }

    res.status(200).json({
      model: 'gemini-4-hydrogen',
      story: parsed,
    });
  } catch (err) {
    res.status(500).json({
      error: 'STORY_GENERATION_FAILED',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
