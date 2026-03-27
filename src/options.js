document.addEventListener('DOMContentLoaded', () => {
  const hourlyRateInput = document.getElementById('hourlyRate');
  const trackedDomainsInput = document.getElementById('trackedDomains');
  const saveButton = document.getElementById('save');
  const statusDiv = document.getElementById('status');

  // Load saved settings
  chrome.storage.sync.get(['hourlyRate', 'trackedDomains'], (result) => {
    if (result.hourlyRate !== undefined) {
      hourlyRateInput.value = result.hourlyRate;
    }
    if (result.trackedDomains !== undefined) {
      trackedDomainsInput.value = result.trackedDomains.join('\n');
    }
  });

  // Save settings
  saveButton.addEventListener('click', () => {
    const hourlyRate = parseFloat(hourlyRateInput.value) || 0;
    const trackedDomains = trackedDomainsInput.value
      .split('\n')
      .map(domain => domain.trim())
      .filter(domain => domain.length > 0);

    chrome.storage.sync.set({ hourlyRate, trackedDomains }, () => {
      statusDiv.textContent = 'Settings saved!';
      setTimeout(() => {
        statusDiv.textContent = '';
      }, 2000);
    });
  });
});