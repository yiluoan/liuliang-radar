(function() {
  'use strict';

  function parseCount(text) {
    if (!text) return 0;
    text = text.trim().replace(/,/g, '');
    if (text.includes('万') || text.includes('w')) return Math.round(parseFloat(text) * 10000);
    if (text.includes('亿')) return Math.round(parseFloat(text) * 100000000);
    var num = parseInt(text, 10);
    return isNaN(num) ? 0 : num;
  }

  function findMetric(keywords) {
    for (var i = 0; i < keywords.length; i++) {
      var el = document.querySelector('[class*="' + keywords[i] + '"]');
      if (el) {
        var numEl = el.querySelector('[class*="count"], [class*="num"], span');
        var text = (numEl || el).textContent.trim();
        var match = text.match(/(\d[\d,.万w]*)/);
        if (match) return parseCount(match[1]);
      }
    }
    return 0;
  }

  function getData() {
    var url = location.href;
    var isVideo = url.indexOf('/video/') > -1 || url.indexOf('/note/') > -1;
    var isProfile = url.indexOf('/user/') > -1;
    var data = { platform: 'douyin', url: url, type: isVideo ? 'video' : (isProfile ? 'profile' : 'unknown') };

    if (data.type === 'video') {
      data.likes = findMetric(['like', 'digg', 'heart', 'like-count']);
      data.comments = findMetric(['comment', 'comment-count']);
      data.shares = findMetric(['share', 'share-count', 'repost']);
      data.favorites = findMetric(['collect', 'favorite', 'star', 'bookmark']);
    }

    if (data.type === 'profile') {
      data.followers = findMetric(['follower', 'fans', 'follower-count', 'fans-count']);
      data.totalLikes = findMetric(['like-count', 'total-like', 'digg-count']);
    }

    return data;
  }

  function sendData() {
    var data = getData();
    chrome.runtime.sendMessage({ type: 'PAGE_DATA', data: data });
  }

  chrome.runtime.onMessage.addListener(function(msg) {
    if (msg.type === 'SIDEBAR_OPENED' || msg.type === 'GET_PAGE_DATA') { sendData(); }
  });

  var lastUrl = location.href;
  setTimeout(sendData, 2000);

  var observer = new MutationObserver(function() {
    if (location.href !== lastUrl) { lastUrl = location.href; setTimeout(sendData, 2000); }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
