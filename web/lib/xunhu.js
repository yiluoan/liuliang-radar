import crypto from 'crypto-js';

const XUNHU_APPID = process.env.XUNHU_APPID;
const XUNHU_APPSECRET = process.env.XUNHU_APPSECRET;
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://liuliang-radar.vercel.app';

const XUNHU_API = 'https://api.xunhupay.com/payment/do.html';

/**
 * 创建虎皮椒支付订单
 * @param {object} params
 * @param {string} params.type - 'single' | 'monthly'
 * @param {number} params.amount - 金额(元)
 * @param {string} params.userId - 用户ID
 * @param {string} params.chromeId - Chrome用户标识
 */
export async function createPayment({ type, amount, userId, chromeId }) {
  if (!XUNHU_APPID || !XUNHU_APPSECRET) {
    return { error: '支付渠道未配置 (XUNHU_APPID / XUNHU_APPSECRET)' };
  }

  const orderId = `LL${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
  const tradeOrderId = `TRADE_${orderId}`;

  const params = {
    appid: XUNHU_APPID,
    version: '1.1',
    trade_order_id: tradeOrderId,
    total_fee: amount,
    title: type === 'single' ? '流量雷达-单次解锁' : '流量雷达-包月会员',
    notify_url: `${BASE_URL}/api/payment/callback`,
    return_url: `${BASE_URL}/payment/result`,
    nonce_str: Math.random().toString(36).slice(2),
    attach: JSON.stringify({ chrome_id: chromeId, user_id: userId, type })
  };

  // 签名
  params.hash = sign(params, XUNHU_APPSECRET);

  try {
    const formBody = new URLSearchParams(params).toString();
    const response = await fetch(XUNHU_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formBody
    });

    const data = await response.json();

    if (data.errcode === 0 || data.errcode === 200) {
      return {
        success: true,
        order_id: orderId,
        trade_order_id: tradeOrderId,
        qr_url: data.url_qrcode || data.url,
        pay_url: data.url,
        data
      };
    }

    return { error: data.errmsg || data.msg || '支付创建失败', data };
  } catch (error) {
    console.error('[XunhuPay] Create payment error:', error);
    return { error: error.message };
  }
}

/**
 * 验证虎皮椒回调签名
 */
export function verifyCallback(body) {
  if (!XUNHU_APPSECRET) return false;

  const receivedHash = body.hash;
  const params = { ...body };
  delete params.hash;

  const computedHash = sign(params, XUNHU_APPSECRET);
  return receivedHash === computedHash;
}

function sign(params, secret) {
  // 按key排序
  const sortedKeys = Object.keys(params)
    .filter(k => params[k] !== '' && params[k] !== null && params[k] !== undefined && k !== 'hash')
    .sort();

  const signStr = sortedKeys.map(k => `${k}=${params[k]}`).join('&') + secret;
  return crypto.MD5(signStr).toString();
}
