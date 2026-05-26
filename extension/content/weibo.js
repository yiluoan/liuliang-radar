(function() {
  'use strict';

  async function extractWeiboData() {
    const url = window.location.href;
    const isPost = url.includes('/status/') || url.includes('/detail/') || /\/\d+\/\d+/.test(url);
    const isProfile = url.includes('/u/') || /weibo\.com\/[^/]+\/?$/.test(url) || url.includes('/profile/');

    const data = { platform: 'weibo', url, type: isPost ? 'post' : (isProfile ? 'profile' : 'unknown') };

    function parseCount(text) {
      if (!text) return 0;
      text = text.trim().replace(/,/g, '');
      if (text.includes('万')) return Math.round(parseFloat(text) * 10000);
      if (text.includes('亿')) return Math.round(parseFloat(text) * 100000000);
      const num = parseInt(text, 10);
      return isNaN(num) ? 0 : num;
    }

    if (data.type === 'post') {
      // 转发数
      const repostEl = document.querySelector('[class*="repost"] [class*="count"], [class*="forward"] em, [class*="repost"] em, .WB_feed_repeat em');
      data.reposts = repostEl ? parseCount(repostEl.textContent) : 0;

      // 评论数
      const commentEl = document.querySelector('[class*="comment"] [class*="count"], [class*="comment"] em, .WB_feed_repeat + [class*="W_"] em, [node-type="comment_btn"] em');
      data.comments = commentEl ? parseCount(commentEl.textContent) : 0;

      // 点赞数
      const likeEl = document.querySelector('[class*="like"] [class*="count"], [class*="like"] em, [class*="attitude"] em, [node-type="like_btn"] em, [action-type="feed_list_like"] em');
      data.likes = likeEl ? parseCount(likeEl.textContent) : 0;

      // 从底部工具栏提取
      if (!data.reposts && !data.comments && !data.likes) {
        const toolbarItems = document.querySelectorAll('.WB_feed_handle .WB_row_line, .toolbar_item, [class*="tb_"], [class*="toolbar-item"]');
        toolbarItems.forEach(item => {
          const text = item.textContent.trim();
          const actionText = item.querySelector('em')?.textContent || text;
          if (text.includes('转发') || text.includes('Repost')) data.reposts = data.reposts || parseCount(actionText);
          if (text.includes('评论') || text.includes('Comment')) data.comments = data.comments || parseCount(actionText);
          if (text.includes('赞') || text.includes('Like')) data.likes = data.likes || parseCount(actionText);
        });
      }

      // 从页面文本中提取
      if (!data.reposts && !data.comments && !data.likes) {
        const pageText = document.body.innerText;
        const rMatch = pageText.match(/转发[：:\s]*(\d[\d,.万]*)/);
        const cMatch = pageText.match(/评论[：:\s]*(\d[\d,.万]*)/);
        const lMatch = pageText.match(/赞[：:\s]*(\d[\d,.万]*)/);
        if (rMatch) data.reposts = parseCount(rMatch[1]);
        if (cMatch) data.comments = parseCount(cMatch[1]);
        if (lMatch) data.likes = parseCount(lMatch[1]);
      }
    }

    if (data.type === 'profile') {
      // 粉丝数 - 尝试多种选择器
      const fansSelectors = [
        '[class*="fans"] [class*="count"]', '.tb_counter .W_autocut', '.fans .W_autocut',
        '[class*="follower"] strong', '[class*="follower-count"]', '.follower_num'
      ];
      for (const sel of fansSelectors) {
        const el = document.querySelector(sel);
        if (el) {
          data.followers = parseCount(el.textContent);
          if (data.followers > 0) break;
        }
      }

      // 从count区域扫描
      if (!data.followers) {
        const counters = document.querySelectorAll('.tb_counter, [class*="counter"], [class*="follow"]');
        counters.forEach(counter => {
          const text = counter.textContent;
          if (text.includes('粉丝') || text.includes('粉丝')) {
            const match = text.match(/(\d[\d,.万]*)/);
            if (match) data.followers = parseCount(match[1]);
          }
        });
      }
    }

    return data;
  }

  function detectPageType() {
    if (document.querySelector('.WB_feed_detail, .FeedCard, .detail_wbtext, [class*="feed-detail"]')) {
      return 'post';
    }
    if (document.querySelector('.profile_cover, .WB_profile_bg, .tb_counter, [class*="profile"], [class*="user-head"]')) {
      return 'profile';
    }
    return 'unknown';
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SIDEBAR_OPENED' || message.type === 'GET_PAGE_DATA') {
      extractWeiboData().then(data => {
        data.pageType = detectPageType();
        chrome.runtime.sendMessage({ type: 'PAGE_DATA', data });
      });
    }
  });

  let lastUrl = location.href;
  setTimeout(async () => {
    const data = await extractWeiboData();
    data.pageType = detectPageType();
    chrome.runtime.sendMessage({ type: 'PAGE_DATA', data });
  }, 1500);

  const observer = new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      setTimeout(async () => {
        const data = await extractWeiboData();
        data.pageType = detectPageType();
        chrome.runtime.sendMessage({ type: 'PAGE_DATA', data });
      }, 1500);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
