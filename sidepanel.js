document.addEventListener('DOMContentLoaded', async () => {
  console.log('Sidepanel loaded');
  
  // 1. DOM Elements
  const elements = {
    toggle: document.getElementById('inspectorToggle'),
    statusBadge: document.getElementById('statusBadge'),
    totalAds: document.getElementById('totalAds'),
    googleAds: document.getElementById('googleAds'),
    kakaoAds: document.getElementById('kakaoAds'),
    way2gAds: document.getElementById('way2gAds'),
    naverAds: document.getElementById('naverAds'),
    otherAds: document.getElementById('otherAds'),
    adTagList: document.getElementById('adTagList')
  };

  // Connect to background
  const port = chrome.runtime.connect({ name: 'sidepanel' });

  // --- Utility Functions ---
  async function getActiveTab() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      return tab;
    } catch (e) {
      console.error('Failed to get active tab:', e);
      return null;
    }
  }

  async function sendMessageToActiveTab(message) {
    const tab = await getActiveTab();
    if (tab && tab.id) {
      return chrome.tabs.sendMessage(tab.id, message).catch(err => {
        console.warn('Message failed or content script not ready:', err);
      });
    }
  }

  function updateStatusUI(isActive, isPpomppu = true) {
    if (!elements.statusBadge) return;
    
    if (!isPpomppu) {
      elements.statusBadge.textContent = 'N/A';
      elements.statusBadge.classList.remove('active');
      return;
    }

    if (isActive) {
      elements.statusBadge.textContent = 'ON';
      elements.statusBadge.classList.add('active');
    } else {
      elements.statusBadge.textContent = 'OFF';
      elements.statusBadge.classList.remove('active');
    }
  }

  function setInspectorActive(active) {
    console.log('Setting inspector active:', active);
    chrome.storage.local.set({ inspectorActive: active }, () => {
      if (elements.toggle) elements.toggle.checked = active;
      updateStatusUI(active);
      sendMessageToActiveTab({ type: 'TOGGLE_INSPECTOR', active: active });
    });
  }

  // --- Sync Logic ---
  let isSyncing = false;
  async function sync() {
    if (isSyncing) return;
    isSyncing = true;
    
    try {
      console.log('Syncing sidepanel with active tab...');
      const tab = await getActiveTab();
      const isPpom = tab && tab.url && tab.url.includes('ppomppu.co.kr');
      
      if (!isPpom) {
        console.log('Not a Ppomppu page');
        if (elements.toggle) elements.toggle.disabled = true;
        updateStatusUI(false, false);
        return;
      }

      console.log('Ppomppu page detected');
      if (elements.toggle) elements.toggle.disabled = false;

      chrome.storage.local.get(['inspectorActive'], (res) => {
        if (!window.hasInitialized) {
          window.hasInitialized = true;
          setInspectorActive(true);
        } else {
          setInspectorActive(true);
        }
        
        sendMessageToActiveTab({ type: 'REQUEST_STATS' });
      });
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      isSyncing = false;
    }
  }

  // Listeners
  chrome.tabs.onActivated.addListener(() => sync());
  chrome.tabs.onUpdated.addListener((id, change, tab) => {
    if (change.status === 'complete' && tab.active) sync();
  });

  // --- Event Bindings ---
  if (elements.toggle) {
    elements.toggle.addEventListener('change', () => setInspectorActive(elements.toggle.checked));
  }

  // --- Message Listener ---
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'AD_STATS') {
      if (elements.totalAds) elements.totalAds.textContent = msg.total || 0;
      if (elements.googleAds) elements.googleAds.textContent = msg.google || 0;
      if (elements.kakaoAds) elements.kakaoAds.textContent = msg.kakao || 0;
      if (elements.way2gAds) elements.way2gAds.textContent = msg.way2g || 0;
      if (elements.naverAds) elements.naverAds.textContent = msg.naver || 0;
      if (elements.otherAds) elements.otherAds.textContent = msg.other || 0;
      renderTagList(msg.ads || []);
    }
  });

  function renderTagList(ads) {
    if (!elements.adTagList) return;
    elements.adTagList.innerHTML = ads.length ? '' : '<div style="font-size:11px;color:#adb5bd;padding:10px;text-align:center;">감지된 태그가 없습니다.</div>';
    ads.forEach(ad => {
      const li = document.createElement('li');
      li.className = 'tag-item';
      
      // Split label if it contains fallback info for better styling
      let labelHtml = `<span class="tag-label" title="${ad.label}">${ad.label}</span>`;
      if (ad.label.includes('[대체:')) {
        const parts = ad.label.split(' [대체:');
        const mainPart = parts[0];
        const fallbackPart = parts[1].replace(']', '');
        labelHtml = `
          <div class="tag-label-container">
            <span class="tag-label" title="${mainPart}">${mainPart}</span>
            <span class="fallback-badge">대체: ${fallbackPart}</span>
          </div>
        `;
      }

      li.innerHTML = `<span class="tag-type-icon tag-type-${ad.type}"></span>${labelHtml}`;
      li.onclick = () => sendMessageToActiveTab({ type: 'SCROLL_TO_AD', adId: ad.id });
      elements.adTagList.appendChild(li);
    });
  }

  // Initial Sync
  sync();
  
  // Periodic Stats
  setInterval(() => {
    if (elements.toggle && elements.toggle.checked) {
      sendMessageToActiveTab({ type: 'REQUEST_STATS' });
    }
  }, 2000);
});

  // Initial Sync
  sync();
  
  // Periodic Stats
  setInterval(() => {
    if (elements.toggle && elements.toggle.checked) {
      sendMessageToActiveTab({ type: 'REQUEST_STATS' });
    }
  }, 2000);
});
