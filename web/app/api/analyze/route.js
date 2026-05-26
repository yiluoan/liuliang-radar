import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { analyzeContent } from '@/lib/gemini';

export async function POST(request) {
  try {
    const chromeId = request.headers.get('X-Chrome-Id');
    const body = await request.json();

    if (!chromeId) {
      return NextResponse.json({ error: 'Missing X-Chrome-Id header' }, { status: 400 });
    }

    if (!body.platform) {
      return NextResponse.json({ error: 'Missing platform data' }, { status: 400 });
    }

    // 查找或创建用户
    let user = await findOrCreateUser(chromeId);

    // 检查使用次数
    const today = new Date().toISOString().split('T')[0];

    if (!user.is_paid) {
      // 重置每日计数
      if (user.daily_date !== today) {
        await supabase.from('users').update({ daily_count: 0, daily_date: today }).eq('id', user.id);
        user.daily_count = 0;
        user.daily_date = today;
      }

      if (user.daily_count >= 3) {
        return NextResponse.json({
          error: '今日免费次数已用完（3次/天）',
          daily_remaining: 0,
          is_paid: false
        }, { status: 402 });
      }
    }

    // 调用Claude API分析
    const result = await analyzeContent(body);

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    // 更新使用次数
    if (!user.is_paid) {
      await supabase.from('users')
        .update({ daily_count: (user.daily_count || 0) + 1, daily_date: today })
        .eq('id', user.id);
    }

    // 记录查询
    await supabase.from('queries').insert({
      user_id: user.id,
      platform: body.platform,
      url: body.url || '',
      data: body,
      analysis: result.analysis
    });

    const dailyRemaining = user.is_paid ? -1 : Math.max(0, 3 - (user.daily_count || 0) - 1);

    return NextResponse.json({
      analysis: result.analysis,
      daily_remaining: dailyRemaining,
      is_paid: user.is_paid
    });
  } catch (error) {
    console.error('[API] Analyze error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function findOrCreateUser(chromeId) {
  const { data: existing } = await supabase.from('users')
    .select('*')
    .eq('chrome_id', chromeId)
    .single();

  if (existing) return existing;

  const { data: created } = await supabase.from('users')
    .insert({ chrome_id: chromeId })
    .select('*')
    .single();

  return created;
}
