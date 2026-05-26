(function() {
  'use strict';

  const supportedDomains = ['xiaohongshu.com', 'bilibili.com', 'douyin.com', 'weibo.com'];

  async function init() {
    await checkCurrentTab();
    await loadUserStatus();
  }

  async function checkCurrentTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');

    if (tab && tab.url) {
      const matched = supportedDomains.find(d => tab.url.includes(d));
      if (matched) {
        statusDot.className = 'status-dot online';
        const names = { 'xiaohongshu.com': '小红书', 'bilibili.com': 'B站', 'douyin.com': '抖音', 'weibo.com': '微博' };
        statusText.textContent = `已连接 · ${names[matched]}`;
      } else {
        statusDot.className = 'status-dot offline';
        statusText.textContent = '请打开支持的平台页面';
      }
    }
  }

  async function loadUserStatus() {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'GET_USER_STATUS' });
      if (res && res.is_paid) {
        const badge = document.getElementById('popupBadge');
        badge.textContent = res.paid_type === 'monthly' ? 'PRO' : 'PAID';
        badge.className = 'popup-badge pro';
      }
    } catch (e) { /* ignore */ }
  }

  document.getElementById('openSidebarBtn').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.runtime.sendMessage({ type: 'OPEN_SIDE_PANEL' });
      window.close();
    }
  });

  document.getElementById('upgradeBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://liuliang-radar.vercel.app/pricing' });
    window.close();
  });

  init();
})();
