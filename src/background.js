let currentTabId = null;
let currentTabDomain = null;
let currentTabStartTime = null;
let updateInterval = null;

let hourlyRate = 0;
let trackedDomains = [];

async function loadSettings() {
  const { hourlyRate: rate = 0, trackedDomains: domains = [] } = await chrome.storage.sync.get([
    'hourlyRate',
    'trackedDomains'
  ]);
  hourlyRate = Number(rate) || 0;
  trackedDomains = Array.isArray(domains) ? domains : [];
}

function normalizeHostname(hostname) {
  return hostname.replace(/^www\./, '').toLowerCase();
}

function domainIsTracked(hostname) {
  const normalized = normalizeHostname(hostname);
  return trackedDomains.some((domain) => normalizeHostname(domain) === normalized);
}

async function persistCurrentState() {
  let currentTabCost = 0;

  if (currentTabStartTime && currentTabDomain) {
    const elapsedSeconds = (Date.now() - currentTabStartTime) / 1000;
    currentTabCost = (elapsedSeconds / 3600) * hourlyRate;
  }

  await chrome.storage.local.set({
    currentTabCost,
    currentTabDomain,
    currentTabId,
    isTracking: Boolean(currentTabStartTime)
  });

  if (currentTabStartTime) {
    const text = currentTabCost >= 100 ? Math.round(currentTabCost).toString() : currentTabCost.toFixed(2);
    await chrome.action.setBadgeText({ text: `$${text}`.slice(0, 4) });
    await chrome.action.setBadgeBackgroundColor({ color: '#B91C1C' });
  } else {
    await chrome.action.setBadgeText({ text: '' });
  }
}

async function finalizeCurrentTracking() {
  if (!currentTabStartTime || !currentTabDomain) {
    return;
  }

  const elapsedSeconds = Math.max(0, (Date.now() - currentTabStartTime) / 1000);
  const cost = (elapsedSeconds / 3600) * hourlyRate;
  const today = new Date().toISOString().split('T')[0];
  const { dailyTotals = {} } = await chrome.storage.local.get('dailyTotals');
  const existing = dailyTotals[today] || { time: 0, cost: 0 };

  dailyTotals[today] = {
    time: existing.time + elapsedSeconds,
    cost: existing.cost + cost
  };

  await chrome.storage.local.set({ dailyTotals });
}

async function stopTracking() {
  if (updateInterval) {
    clearInterval(updateInterval);
    updateInterval = null;
  }

  await finalizeCurrentTracking();

  currentTabId = null;
  currentTabDomain = null;
  currentTabStartTime = null;

  await persistCurrentState();
}

async function startTracking(tab) {
  if (!tab?.id || !tab.url) {
    await stopTracking();
    return;
  }

  let hostname;
  try {
    hostname = new URL(tab.url).hostname;
  } catch {
    await stopTracking();
    return;
  }

  if (!domainIsTracked(hostname)) {
    await stopTracking();
    return;
  }

  if (currentTabId === tab.id && currentTabDomain === normalizeHostname(hostname) && currentTabStartTime) {
    return;
  }

  await stopTracking();

  currentTabId = tab.id;
  currentTabDomain = normalizeHostname(hostname);
  currentTabStartTime = Date.now();

  await persistCurrentState();

  updateInterval = setInterval(() => {
    persistCurrentState().catch((error) => console.error('Failed to persist current state', error));
  }, 1000);
}

async function refreshTrackingForActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  await startTracking(tab);
}

chrome.runtime.onInstalled.addListener(async () => {
  await loadSettings();
  await chrome.storage.local.set({ currentTabCost: 0, currentTabDomain: null, currentTabId: null, isTracking: false });
});

chrome.runtime.onStartup.addListener(async () => {
  await loadSettings();
  await refreshTrackingForActiveTab();
});

chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName === 'sync' && (changes.hourlyRate || changes.trackedDomains)) {
    await loadSettings();
    await refreshTrackingForActiveTab();
  }
});

chrome.tabs.onActivated.addListener(() => {
  refreshTrackingForActiveTab().catch((error) => console.error('Tab activate tracking failed', error));
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    refreshTrackingForActiveTab().catch((error) => console.error('Tab update tracking failed', error));
  }
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    stopTracking().catch((error) => console.error('Stop tracking failed', error));
  } else {
    refreshTrackingForActiveTab().catch((error) => console.error('Window focus tracking failed', error));
  }
});
