// 我的网站导航 —— 后台脚本
// 书签同步由导航页直接读取浏览器真实书签完成（见 app.js 的 syncNow），
// 这里只负责点击工具栏图标时打开导航页。

// 点击扩展图标时打开导航页（新标签页）
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('nav.html') });
});
