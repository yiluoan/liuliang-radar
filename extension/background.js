var API_BASE = 'https://liuliang-radar.vercel.app';

chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
  if (message.type === 'PAGE_DATA') {
    chrome.storage.local.set({ currentPageData: message.data });
    chrome.runtime.sendMessage({ type: 'PAGE_DATA_UPDATED', data: message.data }).catch(function() {});
  }

  if (message.type === 'GET_USER_STATUS') {
    getUserStatus(sendResponse);
    return true;
  }

  if (message.type === 'ANALYZE') {
    requestAnalysis(message.data, sendResponse);
    return true;
  }

  if (message.type === 'GET_COMPETITORS') {
    getCompetitors(message.data, sendResponse);
    return true;
  }

  if (message.type === 'CREATE_PAYMENT') {
    createPayment(message.data, sendResponse);
    return true;
  }
});

chrome.tabs.onUpdated.addListener(function(tabId, changeInfo, tab) {
  if (changeInfo.status === 'complete' && tab.url) {
    var platform = detectPlatform(tab.url);
    if (platform) {
      chrome.runtime.sendMessage({
        type: 'PAGE_CHANGED',
        data: { platform: platform, url: tab.url }
      }).catch(function() {});
    }
  }
});

function detectPlatform(url) {
  if (url.indexOf('xiaohongshu.com') > -1) return 'xiaohongshu';
  if (url.indexOf('bilibili.com') > -1) return 'bilibili';
  if (url.indexOf('douyin.com') > -1) return 'douyin';
  if (url.indexOf('weibo.com') > -1) return 'weibo';
  return null;
}

function getUserStatus(sendResponse) {
  chrome.storage.local.get('chromeId', function(result) {
    var chromeId = result.chromeId || '';
    fetch(API_BASE + '/api/user/status', {
      headers: { 'X-Chrome-Id': chromeId }
    }).then(function(res) { return res.json(); })
    .then(function(data) { sendResponse(data); })
    .catch(function(e) { sendResponse({ error: e.message }); });
  });
}

function requestAnalysis(payload, sendResponse) {
  chrome.storage.local.get('chromeId', function(result) {
    var chromeId = result.chromeId || '';
    fetch(API_BASE + '/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Chrome-Id': chromeId
      },
      body: JSON.stringify(payload)
    }).then(function(res) { return res.json(); })
    .then(function(data) { sendResponse(data); })
    .catch(function(e) { sendResponse({ error: e.message }); });
  });
}

function getCompetitors(payload, sendResponse) {
  chrome.storage.local.get('chromeId', function(result) {
    var chromeId = result.chromeId || '';
    fetch(API_BASE + '/api/competitors?platform=' + payload.platform + '&limit=' + (payload.limit || 10), {
      headers: { 'X-Chrome-Id': chromeId }
    }).then(function(res) { return res.json(); })
    .then(function(data) { sendResponse(data); })
    .catch(function(e) { sendResponse({ error: e.message }); });
  });
}

function createPayment(payload, sendResponse) {
  chrome.storage.local.get('chromeId', function(result) {
    var chromeId = result.chromeId || '';
    fetch(API_BASE + '/api/payment/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Chrome-Id': chromeId
      },
      body: JSON.stringify(payload)
    }).then(function(res) { return res.json(); })
    .then(function(data) { sendResponse(data); })
    .catch(function(e) { sendResponse({ error: e.message }); });
  });
}

chrome.runtime.onInstalled.addListener(function() {
  chrome.storage.local.get('chromeId', function(result) {
    if (!result.chromeId) {
      chrome.storage.local.set({ chromeId: 'chrome_' + self.crypto.randomUUID() });
    }
  });
});
