import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(request) {
  try {
    const chromeId = request.headers.get('X-Chrome-Id');

    if (!chromeId) {
      return NextResponse.json({ error: 'Missing X-Chrome-Id header' }, { status: 400 });
    }

    const { data: user } = await supabase.from('users')
      .select('*')
      .eq('chrome_id', chromeId)
      .single();

    if (!user) {
      return NextResponse.json({
        is_paid: false,
        paid_type: null,
        daily_remaining: 3,
        daily_count: 0
      });
    }

    // 检查包月是否过期
    let isPaid = user.is_paid;
    if (isPaid && user.paid_type === 'monthly' && user.paid_until) {
      if (new Date(user.paid_until) < new Date()) {
        isPaid = false;
        await supabase.from('users')
          .update({ is_paid: false, paid_type: null, paid_until: null })
          .eq('id', user.id);
      }
    }

    // 重置每日计数
    const today = new Date().toISOString().split('T')[0];
    let dailyCount = user.daily_count || 0;
    if (user.daily_date !== today) {
      dailyCount = 0;
      await supabase.from('users')
        .update({ daily_count: 0, daily_date: today })
        .eq('id', user.id);
    }

    const dailyRemaining = isPaid ? -1 : Math.max(0, 3 - dailyCount);

    return NextResponse.json({
      id: user.id,
      chrome_id: user.chrome_id,
      is_paid: isPaid,
      paid_type: isPaid ? user.paid_type : null,
      paid_until: user.paid_until,
      daily_count: dailyCount,
      daily_remaining: dailyRemaining,
      created_at: user.created_at
    });
  } catch (error) {
    console.error('[API] User status error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
