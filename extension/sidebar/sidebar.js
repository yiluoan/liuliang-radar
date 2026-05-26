(function() {
  'use strict';

  // ===== 状态 =====
  let state = {
    user: { isPaid: false, paidType: null, dailyRemaining: 3 },
    pageData: null,
    platform: null,
    pageType: null
  };

  // ===== 初始化 =====
  async function init() {
    await loadUserStatus();
    await loadCachedPageData();
    setupListeners();
    requestPageData();
  }

  async function loadUserStatus() {
    try {
      const { chromeId } = await chrome.storage.local.get('chromeId');
      const res = await chrome.runtime.sendMessage({ type: 'GET_USER_STATUS' });
      if (res && !res.error) {
        state.user.isPaid = res.is_paid;
        state.user.paidType = res.paid_type;
        state.user.dailyRemaining = res.daily_remaining ?? 3;
        updateUserUI();
      }
      const cached = await chrome.storage.local.get('userStatus');
      if (cached.userStatus) {
        state.user = { ...state.user, ...cached.userStatus };
        updateUserUI();
      }
    } catch (e) {
      // 离线模式，使用缓存
    }
  }

  async function loadCachedPageData() {
    const { currentPageData } = await chrome.storage.local.get('currentPageData');
    if (currentPageData) {
      renderPageData(currentPageData);
    }
  }

  function setupListeners() {
    // 监听来自content script的数据推送
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === 'PAGE_DATA_UPDATED' || message.type === 'PAGE_DATA') {
        renderPageData(message.data);
      } else if (message.type === 'PAGE_CHANGED') {
        handlePageChanged(message.data);
      }
    });

    // 刷新按钮
    document.getElementById('refreshBtn').addEventListener('click', () => {
      requestPageData();
    });

    // AI分析按钮
    document.getElementById('analyzeBtn').addEventListener('click', () => {
      runAIAnalysis();
    });
  }

  function requestPageData() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_PAGE_DATA' }).catch(() => {});
      }
    });
  }

  function handlePageChanged(data) {
    state.platform = data.platform;
    state.pageType = null;
    state.pageData = null;
    updatePlatformBar();
    document.getElementById('dataSection').style.display = 'none';
    document.getElementById('aiSection').style.display = 'none';
    document.getElementById('competitorSection').style.display = 'none';
    document.getElementById('healthSection').style.display = 'none';
    document.getElementById('noDataHint').style.display = 'block';
  }

  // ===== 平台栏 =====
  function updatePlatformBar() {
    const dot = document.getElementById('platformDot');
    const name = document.getElementById('platformName');
    const tag = document.getElementById('pageTypeTag');

    if (state.platform) {
      dot.classList.remove('offline');
      document.getElementById('noDataHint').style.display = 'none';
      const platformNames = {
        xiaohongshu: '小红书',
        bilibili: 'Bilibili',
        douyin: '抖音',
        weibo: '微博'
      };
      name.textContent = platformNames[state.platform] || state.platform;

      if (state.pageType) {
        const typeNames = { note: '作品页', video: '作品页', post: '作品页', profile: '个人主页' };
        tag.textContent = typeNames[state.pageType] || state.pageType;
        tag.style.display = 'inline-block';
      } else {
        tag.style.display = 'none';
      }
    } else {
      dot.classList.add('offline');
      name.textContent = '等待连接...';
      tag.style.display = 'none';
    }

    const now = new Date();
    document.getElementById('updateTime').textContent =
      now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  // ===== 数据渲染 =====
  function renderPageData(data) {
    state.platform = data.platform;
    state.pageType = data.pageType || data.type;
    state.pageData = data;
    updatePlatformBar();

    document.getElementById('noDataHint').style.display = 'none';
    document.getElementById('dataSection').style.display = 'block';
    document.getElementById('aiSection').style.display = 'block';
    document.getElementById('competitorSection').style.display = 'block';
    document.getElementById('healthSection').style.display = 'block';

    renderDataCards(data);
    renderEngagementRate(data);
    loadCompetitors(data.platform);
    calculateHealthScore(data);

    document.getElementById('dataTimestamp').textContent =
      new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function renderDataCards(data) {
    const grid = document.getElementById('dataGrid');
    const cards = getDataCards(data);
    grid.innerHTML = cards.map(c => `
      <div class="data-tile">
        <div class="tile-label">${c.label}</div>
        <div class="tile-value">${formatNumber(c.value)}</div>
        ${c.change !== undefined ? `
          <div class="tile-change ${c.change > 0 ? 'up' : c.change < 0 ? 'down' : 'neutral'}">
            ${c.change > 0 ? '▲' : c.change < 0 ? '▼' : '─'} ${Math.abs(c.change)}%
          </div>
        ` : ''}
      </div>
    `).join('');
  }

  function getDataCards(data) {
    const platform = data.platform;
    const cards = [];

    const labelMap = {
      likes: '点赞', favorites: '收藏', comments: '评论', followers: '粉丝',
      views: '播放量', danmaku: '弹幕', coins: '投币', shares: '分享',
      reposts: '转发', totalLikes: '获赞'
    };

    const orderMap = {
      xiaohongshu: ['likes', 'favorites', 'comments', 'followers'],
      bilibili: ['views', 'likes', 'danmaku', 'coins', 'favorites', 'shares', 'followers'],
      douyin: ['likes', 'comments', 'shares', 'favorites', 'followers', 'totalLikes'],
      weibo: ['reposts', 'comments', 'likes', 'followers']
    };

    const order = orderMap[platform] || Object.keys(data);
    for (const key of order) {
      if (data[key] !== undefined && key !== 'platform' && key !== 'url' && key !== 'type' && key !== 'pageType' && key !== '_raw') {
        cards.push({
          label: labelMap[key] || key,
          value: data[key],
          change: getMockChange(key) // 模拟涨跌，实际应用需要历史数据对比
        });
      }
    }

    return cards.slice(0, 6); // 最多显示6个指标
  }

  function getMockChange(key) {
    // 模拟涨跌指示器 — 实际应该对比历史数据
    const seed = key.length * 3;
    const v = Math.sin(Date.now() / 10000 + seed) * 15;
    return Math.round(v);
  }

  function renderEngagementRate(data) {
    const row = document.getElementById('engagementRow');
    const num = document.getElementById('engagementNumber');
    const bar = document.getElementById('engagementBarFill');

    // 计算互动率
    let engagement = 0;
    const platform = data.platform;

    if (platform === 'xiaohongshu') {
      const total = (data.likes || 0) + (data.favorites || 0) + (data.comments || 0);
      engagement = data.views ? (total / data.views * 100) : 0;
    } else if (platform === 'bilibili') {
      const total = (data.likes || 0) + (data.coins || 0) + (data.favorites || 0) + (data.shares || 0);
      engagement = data.views ? (total / data.views * 100) : 0;
    } else if (platform === 'douyin') {
      const total = (data.likes || 0) + (data.comments || 0) + (data.shares || 0);
      engagement = data.views ? (total / data.views * 100) : 0;
    } else if (platform === 'weibo') {
      const total = (data.reposts || 0) + (data.comments || 0) + (data.likes || 0);
      engagement = data.followers ? (total / data.followers * 100) : 0;
    }

    if (engagement === 0 && !data.views && !data.followers) {
      row.style.display = 'none';
      return;
    }

    row.style.display = 'flex';
    num.textContent = engagement.toFixed(2) + '%';

    // 颜色分级
    let level;
    if (engagement >= 5) level = 'high';
    else if (engagement >= 2) level = 'mid';
    else level = 'low';

    num.className = 'engagement-number ' + level;
    bar.className = 'engagement-bar-fill ' + level;
    bar.style.width = Math.min(engagement * 20, 100) + '%';

    // 基准值
    const benchmarks = { xiaohongshu: '3-5%', bilibili: '3-5%', douyin: '3-5%', weibo: '1-3%' };
    document.getElementById('benchmarkValue').textContent = benchmarks[platform] || '3-5%';
  }

  // ===== AI分析 =====
  async function runAIAnalysis() {
    if (!state.pageData) return;

    const btn = document.getElementById('analyzeBtn');
    const loading = document.getElementById('aiLoading');
    const result = document.getElementById('aiResult');
    const paywall = document.getElementById('aiPaywall');

    if (state.user.dailyRemaining <= 0 && !state.user.isPaid) {
      paywall.style.display = 'block';
      return;
    }

    btn.style.display = 'none';
    paywall.style.display = 'none';
    loading.style.display = 'flex';
    result.style.display = 'none';

    try {
      const res = await chrome.runtime.sendMessage({
        type: 'ANALYZE',
        data: state.pageData
      });

      loading.style.display = 'none';
      result.style.display = 'block';
      result.innerHTML = parseAIResponse(res);
      state.user.dailyRemaining = Math.max(0, state.user.dailyRemaining - 1);
      updateUserUI();
    } catch (e) {
      loading.style.display = 'none';
      btn.style.display = 'block';
      result.style.display = 'block';
      result.innerHTML = `<div class="ai-part"><div class="ai-part-title red">错误</div><div class="ai-part-text">${e.message}</div></div>`;
    }
  }

  function parseAIResponse(res) {
    if (!res || res.error) {
      return `<div class="ai-part"><div class="ai-part-title red">分析失败</div><div class="ai-part-text">${res?.error || '未知错误'}</div></div>`;
    }

    const text = res.analysis || res.result || '';
    // 按部分解析
    const parts = text.split(/\d+[\.\、]/).filter(Boolean);
    const titles = ['表现评估', '问题诊断', '改进建议'];
    const colors = ['green', 'red', 'blue'];

    if (parts.length === 0) {
      return `<div class="ai-part"><div class="ai-part-text">${text}</div></div>`;
    }

    return titles.slice(0, parts.length).map((title, i) => `
      <div class="ai-part">
        <div class="ai-part-title ${colors[i]}">${title}</div>
        <div class="ai-part-text">${parts[i].trim()}</div>
      </div>
    `).join('');
  }

  // ===== 竞品加载 =====
  async function loadCompetitors(platform) {
    const list = document.getElementById('competitorList');
    const paywall = document.getElementById('competitorPaywall');

    try {
      const limit = state.user.isPaid ? 10 : 1;
      const res = await chrome.runtime.sendMessage({
        type: 'GET_COMPETITORS',
        data: { platform, limit }
      });

      if (res && res.competitors && res.competitors.length > 0) {
        list.innerHTML = res.competitors.map((c, i) => `
          <div class="competitor-row">
            <div class="comp-left">
              <span class="comp-rank ${i < 3 ? 'top' : ''}">${i + 1}</span>
              <span class="comp-name">${c.name || c.username}<span class="comp-platform">@${c.platform || platform}</span></span>
            </div>
            <div class="comp-right">
              <div class="comp-metric">${formatNumber(c.followers || 0)}</div>
              <div class="comp-metric-label">粉丝</div>
            </div>
          </div>
        `).join('');

        if (!state.user.isPaid && res.total > 1) {
          paywall.style.display = 'block';
        } else {
          paywall.style.display = 'none';
        }
      } else {
        list.innerHTML = '<div style="color:var(--text-muted);font-size:12px;text-align:center;padding:12px;">暂无竞品数据</div>';
        paywall.style.display = 'none';
      }
    } catch (e) {
      list.innerHTML = '<div style="color:var(--text-muted);font-size:12px;text-align:center;padding:12px;">加载失败</div>';
    }
  }

  // ===== 健康评分 =====
  function calculateHealthScore(data) {
    const platform = data.platform;
    let score = 50;

    // 互动率评分 (40分)
    let engagement = 0;
    if (platform === 'xiaohongshu') {
      const total = (data.likes || 0) + (data.favorites || 0) + (data.comments || 0);
      engagement = data.views ? (total / data.views * 100) : 0;
    } else if (platform === 'bilibili') {
      const total = (data.likes || 0) + (data.coins || 0) + (data.favorites || 0) + (data.shares || 0);
      engagement = data.views ? (total / data.views * 100) : 0;
    } else if (platform === 'douyin') {
      const total = (data.likes || 0) + (data.comments || 0) + (data.shares || 0);
      engagement = data.views ? (total / data.views * 100) : 0;
    } else if (platform === 'weibo') {
      const total = (data.reposts || 0) + (data.comments || 0) + (data.likes || 0);
      engagement = data.followers ? (total / data.followers * 100) : 0;
    }

    score += Math.min(engagement * 8, 40);

    // 粉丝基数评分 (10分 bonus)
    const followers = data.followers || 0;
    if (followers > 100000) score += 10;
    else if (followers > 10000) score += 5;

    score = Math.min(100, Math.max(0, Math.round(score)));

    // 更新UI
    const circle = document.getElementById('healthCircle');
    const number = document.getElementById('healthNumber');
    const label = document.getElementById('healthLabel');
    const tips = document.getElementById('healthTips');

    circle.style.setProperty('--score-pct', score + '%');
    number.textContent = score;

    let level, levelClass;
    if (score >= 70) { level = '良好'; levelClass = 'good'; }
    else if (score >= 40) { level = '一般'; levelClass = 'warn'; }
    else { level = '需优化'; levelClass = 'bad'; }

    label.textContent = level;
    label.className = 'health-label-text ' + levelClass;

    const tipItems = [];
    if (engagement < 2) tipItems.push('互动率低于平均水平，尝试优化内容标题');
    if (followers < 1000) tipItems.push('粉丝基数较小，建议持续输出垂直内容');
    if (engagement >= 5) tipItems.push('互动率表现优秀，保持内容质量');
    if (score >= 80) tipItems.push('账号整体健康，可考虑商业变现');
    if (tipItems.length === 0) tipItems.push('继续发布优质内容，关注数据趋势');

    tips.innerHTML = tipItems.map(t => `<div class="health-tip-item">${t}</div>`).join('');
  }

  // ===== 支付 =====
  let currentPayment = null;

  window.showPayment = function(type) {
    currentPayment = type;
    const modal = document.getElementById('paymentModal');
    const title = document.getElementById('paymentTitle');
    const price = document.getElementById('modalPrice');
    const qr = document.getElementById('qrContent');

    if (type === 'single') {
      title.textContent = '单次解锁';
      price.textContent = '¥1.99';
    } else {
      title.textContent = '包月无限';
      price.textContent = '¥39.90';
    }

    modal.style.display = 'flex';
    qr.innerHTML = '加载支付二维码...';

    // 请求后端创建支付订单
    chrome.runtime.sendMessage({
      type: 'CREATE_PAYMENT',
      data: { type, amount: type === 'single' ? 1.99 : 39.9 }
    }).then(res => {
      if (res && res.qr_url) {
        qr.innerHTML = `<img src="${res.qr_url}" alt="支付二维码">`;
        window._paymentOrderId = res.order_id;
      } else if (res && res.error) {
        qr.innerHTML = `<span style="color:var(--red)">${res.error}</span>`;
      } else {
        qr.innerHTML = '<span style="color:var(--text-muted)">请配置支付渠道</span>';
      }
    }).catch(() => {
      qr.innerHTML = '<span style="color:var(--text-muted)">网络错误，请稍后重试</span>';
    });
  };

  window.closePayment = function() {
    document.getElementById('paymentModal').style.display = 'none';
    currentPayment = null;
  };

  window.checkPayment = async function() {
    if (!window._paymentOrderId) {
      alert('未找到支付订单');
      return;
    }

    try {
      const { chromeId } = await chrome.storage.local.get('chromeId');
      const res = await fetch(`https://liuliang-radar.vercel.app/api/user/status`, {
        headers: { 'X-Chrome-Id': chromeId || '' }
      });
      const data = await res.json();
      if (data.is_paid) {
        state.user.isPaid = true;
        state.user.paidType = data.paid_type;
        updateUserUI();
        closePayment();
        // 刷新竞品数据
        if (state.platform) loadCompetitors(state.platform);
      } else {
        alert('支付尚未完成，请确认是否已完成扫码支付');
      }
    } catch (e) {
      alert('检查支付状态失败: ' + e.message);
    }
  };

  // ===== UI更新 =====
  function updateUserUI() {
    const badge = document.getElementById('userBadge');
    const count = document.getElementById('dailyCount');

    if (state.user.isPaid) {
      badge.textContent = state.user.paidType === 'monthly' ? 'PRO' : 'PAID';
      badge.className = 'badge badge-paid';
      count.textContent = '∞';
    } else {
      badge.textContent = 'FREE';
      badge.className = 'badge badge-free';
      count.textContent = state.user.dailyRemaining + '/3';
    }

    // AI paywall
    if (state.user.dailyRemaining <= 0 && !state.user.isPaid) {
      document.getElementById('aiPaywall').style.display = 'block';
    } else {
      document.getElementById('aiPaywall').style.display = 'none';
    }
  }

  // ===== 工具函数 =====
  function formatNumber(num) {
    if (num === undefined || num === null) return '--';
    if (num >= 100000000) return (num / 100000000).toFixed(1) + '亿';
    if (num >= 10000) return (num / 10000).toFixed(1) + '万';
    if (num >= 1000) return num.toLocaleString();
    return String(num);
  }

  // ===== 启动 =====
  init();
})();
