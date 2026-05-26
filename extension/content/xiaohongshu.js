(function() {
  'use strict';

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function extractXiaohongshuData() {
    const url = window.location.href;
    const isNote = url.includes('/explore/') || url.includes('/discovery/item/') || url.includes('/note/');
    const isProfile = url.includes('/user/profile/') || url.includes('/user/');

    const data = { platform: 'xiaohongshu', url, type: isNote ? 'note' : (isProfile ? 'profile' : 'unknown') };

    // 等待页面加载
    const selectors = [
      // 点赞 - 尝试多种选择器
      '.like-wrapper .count, .like-active .count, [class*="like"] [class*="count"], .like-btn .count',
      // 收藏
      '.collect-wrapper .count, .collect-active .count, [class*="collect"] [class*="count"], .collect-btn .count',
      // 评论
      '.comment-wrapper .count, [class*="comment"] [class*="count"], .comment-btn .count',
      // 粉丝
      '.follower-count, [class*="follower"] [class*="count"], .fans-count, [class*="fans"]'
    ];

    // 使用通用选择器提取数字
    function findNumber(selectors) {
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el) {
          const text = el.textContent.trim();
          const num = parseCount(text);
          if (num !== null) return num;
        }
      }
      return 0;
    }

    if (data.type === 'note') {
      data.likes = extractMetric(['赞', 'like'], /(\d[\d,.万w]*)/);
      data.favorites = extractMetric(['收藏', 'collect', 'favorite', 'star'], /(\d[\d,.万w]*)/);
      data.comments = extractMetric(['评论', 'comment'], /(\d[\d,.万w]*)/);
    }

    if (data.type === 'profile') {
      data.followers = extractMetric(['粉丝', 'follower', 'fans'], /(\d[\d,.万w]*)/);
    }

    // 如果上面没取到，用全局文本扫描兜底
    if (!data.likes && !data.favorites && !data.comments && !data.followers) {
      data._raw = scanPageForNumbers();
    }

    return data;
  }

  function extractMetric(keywords, regex) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent.trim();
      if (!text) continue;
      for (const kw of keywords) {
        if (text.toLowerCase().includes(kw.toLowerCase())) {
          const match = text.match(regex);
          if (match) return parseCount(match[1]);
        }
      }
    }
    return 0;
  }

  function scanPageForNumbers() {
    const allText = document.body.innerText;
    const result = {};
    const patterns = {
      likes: /赞[：:\s]*(\d[\d,.万w]*)/i,
      favorites: /(?:收藏|star)[：:\s]*(\d[\d,.万w]*)/i,
      comments: /评论[：:\s]*(\d[\d,.万w]*)/i,
      followers: /(?:粉丝|follower)[：:\s]*(\d[\d,.万w]*)/i
    };
    for (const [key, pattern] of Object.entries(patterns)) {
      const m = allText.match(pattern);
      if (m) result[key] = parseCount(m[1]);
    }
    return result;
  }

  function parseCount(text) {
    if (!text) return 0;
    text = text.replace(/,/g, '').trim();
    if (text.includes('万') || text.includes('w')) {
      return Math.round(parseFloat(text) * 10000);
    }
    const num = parseInt(text, 10);
    return isNaN(num) ? 0 : num;
  }

  function detectPageType() {
    // 检测是作品页还是个人主页
    if (document.querySelector('.note-content, [class*="note-scroller"], [class*="note-detail"]')) {
      return 'note';
    }
    if (document.querySelector('[class*="user-info"], [class*="profile"], [class*="user-card"]')) {
      return 'profile';
    }
    return 'unknown';
  }

  // 监听来自background的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SIDEBAR_OPENED' || message.type === 'GET_PAGE_DATA') {
      extractXiaohongshuData().then(data => {
        data.pageType = detectPageType();
        chrome.runtime.sendMessage({ type: 'PAGE_DATA', data });
      });
    }
  });

  // 页面加载完成后自动发送数据
  let lastUrl = location.href;
  setTimeout(async () => {
    const data = await extractXiaohongshuData();
    data.pageType = detectPageType();
    chrome.runtime.sendMessage({ type: 'PAGE_DATA', data });
  }, 1500);

  // 监听URL变化（SPA页面）
  const observer = new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      setTimeout(async () => {
        const data = await extractXiaohongshuData();
        data.pageType = detectPageType();
        chrome.runtime.sendMessage({ type: 'PAGE_DATA', data });
      }, 1500);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
