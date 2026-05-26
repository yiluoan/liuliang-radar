import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { verifyCallback } from '@/lib/xunhu';

export async function POST(request) {
  try {
    const body = await request.json();

    // 验证签名
    const isValid = verifyCallback(body);
    if (!isValid) {
      console.warn('[Payment] Invalid callback signature');
      // 开发模式下仍然处理（虎皮椒未配置时）
      if (!process.env.XUNHU_APPID) {
        console.log('[Payment] Dev mode: skipping signature verification');
      } else {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
      }
    }

    // 虎皮椒回调参数：
    // status: 'OD' 表示支付成功
    // trade_order_id: 订单号
    // transaction_id: 交易流水号
    // total_fee: 支付金额
    const { status, trade_order_id, total_fee, attach } = body;

    if (status !== 'OD') {
      return NextResponse.json({ error: 'Payment not completed', status });
    }

    // 解析附加数据
    let attachData = {};
    try {
      attachData = typeof attach === 'string' ? JSON.parse(attach) : attach || {};
    } catch (e) { /* ignore */ }

    // 查找订单
    const { data: order } = await supabase.from('orders')
      .select('*')
      .eq('xunhu_order_id', trade_order_id)
      .single();

    if (!order) {
      console.warn(`[Payment] Order not found: ${trade_order_id}`);

      // 如果有用户信息，直接激活
      if (attachData.user_id) {
        await activateUser(attachData.user_id, attachData.type);
      }
      return NextResponse.json({ message: 'User activated without matching order' });
    }

    // 避免重复处理
    if (order.status === 'paid') {
      return NextResponse.json({ message: 'Order already processed' });
    }

    // 更新订单状态
    await supabase.from('orders')
      .update({ status: 'paid' })
      .eq('id', order.id);

    // 激活用户
    await activateUser(order.user_id, order.type);

    return NextResponse.json({ message: 'Payment processed successfully' });
  } catch (error) {
    console.error('[API] Payment callback error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function activateUser(userId, type) {
  const updates = {
    is_paid: true,
    paid_type: type
  };

  if (type === 'monthly') {
    // 包月：从现在起30天
    const paidUntil = new Date();
    paidUntil.setDate(paidUntil.getDate() + 30);
    updates.paid_until = paidUntil.toISOString();
  }

  await supabase.from('users').update(updates).eq('id', userId);
}
