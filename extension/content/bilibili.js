(function() {
  'use strict';

  async function extractBilibiliData() {
    const url = window.location.href;
    const isVideo = url.includes('/video/') || url.includes('/bangumi/play/');
    const isSpace = url.includes('/space.bilibili.com/');

    const data = { platform: 'bilibili', url, type: isVideo ? 'video' : (isSpace ? 'profile' : 'unknown') };

    function parseCount(text) {
      if (!text) return 0;
      text = text.trim().replace(/,/g, '');
      if (text.includes('万')) return Math.round(parseFloat(text) * 10000);
      if (text.includes('亿')) return Math.round(parseFloat(text) * 100000000);
      const num = parseInt(text, 10);
      return isNaN(num) ? 0 : num;
    }

    if (data.type === 'video') {
      // 播放量
      const viewEl = document.querySelector('.view-text, .video-info-detail .view, [class*="video-data"] [class*="view"], .video-data .play-count');
      data.views = viewEl ? parseCount(viewEl.textContent) : 0;

      // 弹幕数
      const danmakuEl = document.querySelector('.dm-text, .video-info-detail .dm, [class*="video-data"] [class*="dm"], .video-data .dm-count');
      data.danmaku = danmakuEl ? parseCount(danmakuEl.textContent) : 0;

      // 投币数
      const coinEl = document.querySelector('.coin-text, .video-info-detail .coin, .video-data .coin-count, [class*="video-data"] [class*="coin"]');
      data.coins = coinEl ? parseCount(coinEl.textContent) : 0;

      // 收藏数
      const favEl = document.querySelector('.collect-text, .video-info-detail .collect, .video-data .collect-count, [class*="video-data"] [class*="collect"]');
      data.favorites = favEl ? parseCount(favEl.textContent) : 0;

      // 分享数
      const shareEl = document.querySelector('.share-text, .video-info-detail .share, .video-data .share-count');
      data.shares = shareEl ? parseCount(shareEl.textContent) : 0;

      // 点赞数
      const likeEl = document.querySelector('.like-text, .video-info-detail .like, .video-data .like-count');
      data.likes = likeEl ? parseCount(likeEl.textContent) : 0;

      // 如果上面都没取到，尝试从video-info容器提取
      if (!data.views && !data.danmaku && !data.coins) {
        const infoContainer = document.querySelector('.video-info-detail, .video-data, [class*="video-toolbar"]');
        if (infoContainer) {
          const spans = infoContainer.querySelectorAll('span');
          spans.forEach(span => {
            const title = span.getAttribute('title') || '';
            const text = span.textContent.trim();
            if (title.includes('播放') || text.includes('播放')) data.views = data.views || parseCount(text);
            if (title.includes('弹幕') || text.includes('弹幕')) data.danmaku = data.danmaku || parseCount(text);
            if (title.includes('硬币') || text.includes('硬币')) data.coins = data.coins || parseCount(text);
          });
        }
      }
    }

    if (data.type === 'profile') {
      // UP主粉丝数
      const fansEl = document.querySelector('.h-fans, #n-fs, .fans-count, [class*="fans"], [class*="follower"]');
      if (fansEl) data.followers = parseCount(fansEl.textContent);
      else {
        // 尝试从统计区域提取
        const statItems = document.querySelectorAll('.n-statistics .n-b, .n-btn .n-b');
        statItems.forEach(el => {
          const parent = el.closest('[class*="item"]');
          if (parent && parent.textContent.includes('粉丝')) {
            data.followers = parseCount(el.textContent);
          }
        });
      }
    }

    return data;
  }

  function detectPageType() {
    if (document.querySelector('#bilibiliPlayer, .bpx-player-video-wrap, video')) return 'video';
    if (document.querySelector('.h-fans, #n-fs, .up-info')) return 'profile';
    return 'unknown';
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SIDEBAR_OPENED' || message.type === 'GET_PAGE_DATA') {
      extractBilibiliData().then(data => {
        data.pageType = detectPageType();
        chrome.runtime.sendMessage({ type: 'PAGE_DATA', data });
      });
    }
  });

  let lastUrl = location.href;
  setTimeout(async () => {
    const data = await extractBilibiliData();
    data.pageType = detectPageType();
    chrome.runtime.sendMessage({ type: 'PAGE_DATA', data });
  }, 2000);

  const observer = new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      setTimeout(async () => {
        const data = await extractBilibiliData();
        data.pageType = detectPageType();
        chrome.runtime.sendMessage({ type: 'PAGE_DATA', data });
      }, 2000);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
