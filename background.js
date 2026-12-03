const FB_URL = /^https:\/\/([a-z0-9-]+\.)?facebook\.com\//i;

chrome.action.onClicked.addListener(tab => {
  if (!tab || !tab.id || !tab.url || !FB_URL.test(tab.url)) {
    chrome.tabs.create({ url: 'https://www.facebook.com/friends/requests' });
    return;
  }
  chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
});

chrome.runtime.onMessage.addListener(msg => {
  if (msg && msg.type === 'open-credits') {
    chrome.tabs.create({ url: chrome.runtime.getURL('credits.html') });
  }
});
