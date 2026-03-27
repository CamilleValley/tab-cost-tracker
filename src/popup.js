document.addEventListener('DOMContentLoaded', async () => {
  const currentDomainElement = document.getElementById('currentDomain');
  const currentCostElement = document.getElementById('currentCost');
  const todayCostElement = document.getElementById('todayCost');
  const resetButton = document.getElementById('reset');

  async function updateCosts() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const { currentTabCost = 0, currentTabDomain = null, dailyTotals = {} } = await chrome.storage.local.get([
      'currentTabCost',
      'currentTabDomain',
      'dailyTotals'
    ]);

    const activeDomain = (() => {
      if (!tab?.url) return null;
      try {
        return new URL(tab.url).hostname.replace(/^www\./, '').toLowerCase();
      } catch {
        return null;
      }
    })();

    currentDomainElement.textContent = activeDomain || '-';
    currentCostElement.textContent =
      currentTabDomain && activeDomain === currentTabDomain ? `$${currentTabCost.toFixed(2)}` : '$0.00';

    const today = new Date().toISOString().split('T')[0];
    const todayTotal = dailyTotals[today]?.cost || 0;
    todayCostElement.textContent = `$${todayTotal.toFixed(2)}`;
  }

  resetButton.addEventListener('click', async () => {
    const today = new Date().toISOString().split('T')[0];
    const { dailyTotals = {} } = await chrome.storage.local.get('dailyTotals');
    dailyTotals[today] = { time: 0, cost: 0 };
    await chrome.storage.local.set({ dailyTotals });
    await updateCosts();
  });

  chrome.storage.onChanged.addListener(() => {
    updateCosts().catch((error) => console.error('Popup refresh failed', error));
  });

  await updateCosts();
  setInterval(() => {
    updateCosts().catch((error) => console.error('Popup interval refresh failed', error));
  }, 1000);
});
