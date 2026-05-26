import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// 默认竞品数据（种子数据，数据库为空时返回）
const DEFAULT_COMPETITORS = {
  xiaohongshu: [
    { username: '美妆情报局', platform: 'xiaohongshu', followers: 520000, category: '美妆', avg_engagement: 4.2 },
    { username: '穿搭日记', platform: 'xiaohongshu', followers: 380000, category: '穿搭', avg_engagement: 3.8 },
    { username: '家居生活家', platform: 'xiaohongshu', followers: 450000, category: '家居', avg_engagement: 3.5 },
    { username: '美食探店', platform: 'xiaohongshu', followers: 620000, category: '美食', avg_engagement: 5.1 },
    { username: '旅行玩家', platform: 'xiaohongshu', followers: 280000, category: '旅行', avg_engagement: 4.0 },
    { username: '数码测评', platform: 'xiaohongshu', followers: 340000, category: '数码', avg_engagement: 3.2 },
    { username: '母婴达人', platform: 'xiaohongshu', followers: 710000, category: '母婴', avg_engagement: 6.0 },
    { username: '运动健身', platform: 'xiaohongshu', followers: 290000, category: '健身', avg_engagement: 4.5 },
    { username: '读书分享', platform: 'xiaohongshu', followers: 180000, category: '读书', avg_engagement: 3.9 },
    { username: '摄影技巧', platform: 'xiaohongshu', followers: 250000, category: '摄影', avg_engagement: 4.3 }
  ],
  bilibili: [
    { username: '影视飓风', platform: 'bilibili', followers: 8500000, category: '科技', avg_engagement: 6.5 },
    { username: '盗月社', platform: 'bilibili', followers: 3500000, category: '美食', avg_engagement: 5.8 },
    { username: '老番茄', platform: 'bilibili', followers: 18000000, category: '游戏', avg_engagement: 7.2 },
    { username: '何同学', platform: 'bilibili', followers: 12000000, category: '科技', avg_engagement: 8.0 },
    { username: '极客湾', platform: 'bilibili', followers: 5500000, category: '科技', avg_engagement: 5.5 },
    { username: '阿斗归来了', platform: 'bilibili', followers: 4200000, category: '影视', avg_engagement: 4.8 },
    { username: '绵羊料理', platform: 'bilibili', followers: 3800000, category: '美食', avg_engagement: 5.2 },
    { username: '毕导THU', platform: 'bilibili', followers: 6500000, category: '科普', avg_engagement: 6.1 },
    { username: '木鱼水心', platform: 'bilibili', followers: 7200000, category: '影视', avg_engagement: 5.3 },
    { username: '小潮院长', platform: 'bilibili', followers: 2800000, category: '生活', avg_engagement: 4.2 }
  ],
  douyin: [
    { username: '疯狂小杨哥', platform: 'douyin', followers: 120000000, category: '搞笑', avg_engagement: 3.5 },
    { username: '刘畊宏', platform: 'douyin', followers: 70000000, category: '健身', avg_engagement: 4.0 },
    { username: '东方甄选', platform: 'douyin', followers: 35000000, category: '电商', avg_engagement: 2.8 },
    { username: '张同学', platform: 'douyin', followers: 18000000, category: '农村', avg_engagement: 5.2 },
    { username: 'papi酱', platform: 'douyin', followers: 40000000, category: '搞笑', avg_engagement: 3.8 },
    { username: '李佳琦', platform: 'douyin', followers: 55000000, category: '美妆', avg_engagement: 4.5 },
    { username: '房琪kiki', platform: 'douyin', followers: 25000000, category: '旅行', avg_engagement: 6.0 },
    { username: '无穷小亮', platform: 'douyin', followers: 22000000, category: '科普', avg_engagement: 5.5 },
    { username: '郭德纲', platform: 'douyin', followers: 30000000, category: '相声', avg_engagement: 3.2 },
    { username: '一笑倾城', platform: 'douyin', followers: 15000000, category: '颜值', avg_engagement: 4.8 }
  ],
  weibo: [
    { username: '人民日报', platform: 'weibo', followers: 150000000, category: '新闻', avg_engagement: 2.0 },
    { username: '央视新闻', platform: 'weibo', followers: 130000000, category: '新闻', avg_engagement: 2.2 },
    { username: '娱乐红绿馆', platform: 'weibo', followers: 25000000, category: '娱乐', avg_engagement: 3.5 },
    { username: '来去之间', platform: 'weibo', followers: 8000000, category: '科技', avg_engagement: 1.8 },
    { username: '烧伤超人阿宝', platform: 'weibo', followers: 5000000, category: '医疗', avg_engagement: 4.0 },
    { username: '韩寒', platform: 'weibo', followers: 45000000, category: '文化', avg_engagement: 2.5 },
    { username: '李诞', platform: 'weibo', followers: 12000000, category: '脱口秀', avg_engagement: 3.0 },
    { username: '毒舌电影', platform: 'weibo', followers: 18000000, category: '影视', avg_engagement: 3.8 },
    { username: '回忆专用小马甲', platform: 'weibo', followers: 35000000, category: '萌宠', avg_engagement: 2.8 },
    { username: '天才小熊猫', platform: 'weibo', followers: 10000000, category: '搞笑', avg_engagement: 5.0 }
  ]
};

export async function GET(request) {
  try {
    const chromeId = request.headers.get('X-Chrome-Id');
    const { searchParams } = new URL(request.url);
    const platform = searchParams.get('platform');
    const limit = parseInt(searchParams.get('limit') || '10');

    if (!platform) {
      return NextResponse.json({ error: 'Missing platform parameter' }, { status: 400 });
    }

    // 检查用户付费状态
    let isPaid = false;
    if (chromeId) {
      const { data: user } = await supabase.from('users')
        .select('is_paid, paid_until, paid_type')
        .eq('chrome_id', chromeId)
        .single();

      if (user) {
        isPaid = user.is_paid;
        if (isPaid && user.paid_type === 'monthly' && user.paid_until) {
          if (new Date(user.paid_until) < new Date()) {
            isPaid = false;
          }
        }
      }
    }

    // 尝试从数据库获取
    const { data: dbCompetitors } = await supabase.from('competitors')
      .select('*')
      .eq('platform', platform)
      .order('followers', { ascending: false })
      .limit(limit);

    let competitors;
    if (dbCompetitors && dbCompetitors.length > 0) {
      competitors = dbCompetitors;
    } else {
      // 使用默认数据
      competitors = (DEFAULT_COMPETITORS[platform] || []).slice(0, limit);
    }

    // 免费用户只返回1个
    const resultCompetitors = isPaid ? competitors : competitors.slice(0, 1);

    return NextResponse.json({
      competitors: resultCompetitors,
      total: competitors.length,
      is_paid: isPaid,
      limit
    });
  } catch (error) {
    console.error('[API] Competitors error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
