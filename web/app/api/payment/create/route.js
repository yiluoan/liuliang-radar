import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { createPayment } from '@/lib/xunhu';

export async function POST(request) {
  try {
    const chromeId = request.headers.get('X-Chrome-Id');
    const body = await request.json();

    if (!chromeId) {
      return NextResponse.json({ error: 'Missing X-Chrome-Id header' }, { status: 400 });
    }

    const { type, amount } = body;
    if (!type || !amount) {
      return NextResponse.json({ error: 'Missing type or amount' }, { status: 400 });
    }

    // 查找或创建用户
    let user = await findOrCreateUser(chromeId);

    // 调用虎皮椒创建支付
    const result = await createPayment({
      type,
      amount,
      userId: user.id,
      chromeId
    });

    if (result.error) {
      // 虎皮椒未配置时，创建模拟支付记录（开发阶段用）
      if (result.error.includes('未配置')) {
        const { data: order } = await supabase.from('orders').insert({
          user_id: user.id,
          amount,
          type,
          status: 'pending',
          xunhu_order_id: `DEV_${Date.now()}`
        }).select('*').single();

        return NextResponse.json({
          order_id: order.id,
          qr_url: null,
          message: '支付渠道未配置，请在生产环境配置虎皮椒密钥',
          dev_mode: true
        });
      }

      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    // 保存订单
    await supabase.from('orders').insert({
      user_id: user.id,
      amount,
      type,
      status: 'pending',
      xunhu_order_id: result.trade_order_id
    });

    return NextResponse.json({
      order_id: result.order_id,
      trade_order_id: result.trade_order_id,
      qr_url: result.qr_url,
      pay_url: result.pay_url
    });
  } catch (error) {
    console.error('[API] Payment create error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function findOrCreateUser(chromeId) {
  const { data: existing } = await supabase.from('users')
    .select('*').eq('chrome_id', chromeId).single();

  if (existing) return existing;

  const { data: created } = await supabase.from('users')
    .insert({ chrome_id: chromeId }).select('*').single();

  return created;
}
