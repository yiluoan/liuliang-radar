const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';

const SYSTEM_PROMPT = `你是一个专业的自媒体数据分析师，请根据用户提供的平台数据，分析内容表现，给出具体可执行的建议。用中文回复，分三部分：

1.表现评估 — 当前数据在同类内容中的水平，亮点是什么
2.问题诊断 — 指出最关键的1-2个问题
3.改进建议 — 给出具体可执行的优化方向

每部分3条以内，简洁直接。`;

export async function analyzeContent(pageData) {
  if (!ANTHROPIC_API_KEY) {
    return { error: 'ANTHROPIC_API_KEY not configured' };
  }

  const platformNames = {
    xiaohongshu: '小红书',
    bilibili: 'B站',
    douyin: '抖音',
    weibo: '微博'
  };

  const userMessage = `平台：${platformNames[pageData.platform] || pageData.platform}
页面类型：${pageData.type || pageData.pageType || '未知'}
URL：${pageData.url || '无'}
数据：${JSON.stringify(pageData, null, 2)}

请分析以上数据。`;

  try {
    const response = await fetch(CLAUDE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 800,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userMessage }]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Claude API error: ${response.status} ${err}`);
    }

    const data = await response.json();
    const analysis = data.content?.[0]?.text || '';
    return { analysis };
  } catch (error) {
    console.error('[Claude] Analysis error:', error);
    return { error: error.message };
  }
}
