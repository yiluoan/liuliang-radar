const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

// DeepSeek 作为国内可用方案（默认优先使用）
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

const SYSTEM_PROMPT = '你是一个专业的自媒体数据分析师，请根据用户提供的平台数据，分析内容表现，给出具体可执行的建议。用中文回复，分三部分：\n\n1.表现评估 — 当前数据在同类内容中的水平，亮点是什么\n2.问题诊断 — 指出最关键的1-2个问题\n3.改进建议 — 给出具体可执行的优化方向\n\n每部分3条以内，简洁直接。';

export async function analyzeContent(pageData) {
  const platformNames = {
    xiaohongshu: '小红书',
    bilibili: 'B站',
    douyin: '抖音',
    weibo: '微博'
  };

  const userMessage = '平台：' + (platformNames[pageData.platform] || pageData.platform) + '\n' +
    '页面类型：' + (pageData.type || pageData.pageType || '未知') + '\n' +
    'URL：' + (pageData.url || '无') + '\n' +
    '数据：' + JSON.stringify(pageData, null, 2) + '\n\n请分析以上数据。';

  const fullPrompt = SYSTEM_PROMPT + '\n\n' + userMessage;

  // 优先使用 DeepSeek（国内可用），否则用 Gemini
  if (DEEPSEEK_API_KEY) {
    return callDeepSeek(fullPrompt);
  }
  if (GEMINI_API_KEY) {
    return callGemini(fullPrompt);
  }
  return { error: 'No AI API key configured. Set DEEPSEEK_API_KEY or GEMINI_API_KEY in .env.local' };
}

async function callDeepSeek(prompt) {
  try {
    const res = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + DEEPSEEK_API_KEY
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 800,
        temperature: 0.7
      })
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error('DeepSeek API error: ' + res.status + ' ' + err);
    }

    const data = await res.json();
    const analysis = (data.choices && data.choices[0] && data.choices[0].message &&
      data.choices[0].message.content) || '';
    return { analysis };
  } catch (error) {
    console.error('[DeepSeek] Error:', error.message);
    return { error: error.message };
  }
}

async function callGemini(prompt) {
  try {
    const res = await fetch(GEMINI_API_URL + '?key=' + GEMINI_API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 800, temperature: 0.7 }
      })
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error('Gemini API error: ' + res.status + ' ' + err);
    }

    const data = await res.json();
    const analysis = (data.candidates && data.candidates[0] && data.candidates[0].content &&
      data.candidates[0].content.parts && data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text) || '';
    return { analysis };
  } catch (error) {
    console.error('[Gemini] Error:', error.message);
    return { error: error.message };
  }
}
