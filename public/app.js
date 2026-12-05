const state = {
  urls: [],
  filter: 'all',
  search: '',
  latestResult: null,
  modalRecord: null,
};

const elements = {
  healthBadge: document.getElementById('healthBadge'),
  healthText: document.getElementById('healthText'),
  refreshBtn: document.getElementById('refreshBtn'),
  totalLinksStat: document.getElementById('totalLinksStat'),
  totalClicksStat: document.getElementById('totalClicksStat'),
  customLinksStat: document.getElementById('customLinksStat'),
  shortenForm: document.getElementById('shortenForm'),
  originalUrlInput: document.getElementById('originalUrl'),
  customAliasInput: document.getElementById('customAlias'),
  hostPrefix: document.getElementById('hostPrefix'),
  submitBtn: document.getElementById('submitBtn'),
  clearFormBtn: document.getElementById('clearFormBtn'),
  resultPanel: document.getElementById('resultPanel'),
  resultBadge: document.getElementById('resultBadge'),
  resultOriginal: document.getElementById('resultOriginal'),
  resultShortLink: document.getElementById('resultShortLink'),
  copyResultBtn: document.getElementById('copyResultBtn'),
  visitResultBtn: document.getElementById('visitResultBtn'),
  filterTabs: document.querySelectorAll('.filter-tab'),
  searchInput: document.getElementById('searchInput'),
  emptyState: document.getElementById('emptyState'),
  emptyTitle: document.getElementById('emptyTitle'),
  emptyDesc: document.getElementById('emptyDesc'),
  tableWrap: document.getElementById('tableWrap'),
  linksTableBody: document.getElementById('linksTableBody'),
  detailsModal: document.getElementById('detailsModal'),
  modalBody: document.getElementById('modalBody'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  modalCopyBtn: document.getElementById('modalCopyBtn'),
  modalOpenBtn: document.getElementById('modalOpenBtn'),
  toastContainer: document.getElementById('toastContainer'),
};

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const text = document.createElement('span');
  text.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'toast-close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', () => toast.remove());

  toast.append(text, closeBtn);
  elements.toastContainer.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 4000);
}

async function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function formatDate(isoString) {
  if (!isoString) return 'Never';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

async function checkHealth() {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    if (!response.ok || data.status !== 'ok') {
      throw new Error('Health check failed');
    }
    elements.healthBadge.className = 'status-pill status-online';
    elements.healthText.textContent = 'API & SQLite Online';
  } catch {
    elements.healthBadge.className = 'status-pill status-offline';
    elements.healthText.textContent = 'API Offline';
  }
}

async function loadUrls({ silent = false } = {}) {
  try {
    const response = await fetch('/api/urls');
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to load URLs.');
    }

    state.urls = data.urls || [];
    updateStats(data.summary);
    renderTable();
  } catch (err) {
    if (!silent) {
      showToast(err.message || 'Unable to load URL history.', 'error');
    }
  }
}

function updateStats(summary = {}) {
  elements.totalLinksStat.textContent = String(summary.totalLinks ?? state.urls.length);
  elements.totalClicksStat.textContent = String(summary.totalClicks ?? 0);
  elements.customLinksStat.textContent = String(summary.customLinks ?? 0);
}

function getFilteredUrls() {
  const query = state.search.trim().toLowerCase();
  return state.urls.filter((item) => {
    if (state.filter === 'custom' && !item.isCustom) return false;
    if (state.filter === 'auto' && item.isCustom) return false;
    if (!query) return true;
    return (
      item.shortCode.toLowerCase().includes(query) ||
      item.originalUrl.toLowerCase().includes(query) ||
      item.shortUrl.toLowerCase().includes(query)
    );
  });
}

function renderTable() {
  const rows = getFilteredUrls();
  elements.linksTableBody.innerHTML = '';

  if (rows.length === 0) {
    elements.tableWrap.classList.add('hidden');
    elements.emptyState.classList.remove('hidden');
    if (state.urls.length > 0) {
      elements.emptyTitle.textContent = 'No matching links found';
      elements.emptyDesc.textContent = 'Try clearing your search query or switching the filter tab.';
    } else {
      elements.emptyTitle.textContent = 'No shortened URLs yet';
      elements.emptyDesc.textContent = 'Paste a long URL above to create your first short link.';
    }
    return;
  }

  elements.emptyState.classList.add('hidden');
  elements.tableWrap.classList.remove('hidden');

  for (const item of rows) {
    const tr = document.createElement('tr');

    // Short Link Cell
    const shortTd = document.createElement('td');
    const shortCell = document.createElement('div');
    shortCell.className = 'short-cell';

    const linkAnchor = document.createElement('a');
    linkAnchor.className = 'short-link-anchor';
    linkAnchor.href = item.shortUrl;
    linkAnchor.target = '_blank';
    linkAnchor.rel = 'noopener noreferrer';
    linkAnchor.textContent = `/${item.shortCode}`;
    linkAnchor.addEventListener('click', () => {
      window.setTimeout(() => loadUrls({ silent: true }), 700);
    });

    const typeBadge = document.createElement('span');
    typeBadge.className = `badge ${item.isCustom ? 'badge-info' : 'badge-neutral'}`;
    typeBadge.textContent = item.isCustom ? 'Custom alias' : 'Auto code';
    typeBadge.style.width = 'fit-content';

    shortCell.append(linkAnchor, typeBadge);
    shortTd.appendChild(shortCell);

    // Destination URL Cell
    const destTd = document.createElement('td');
    destTd.className = 'destination-cell';
    const destText = document.createElement('span');
    destText.className = 'destination-text';
    destText.title = item.originalUrl;
    destText.textContent = item.originalUrl;
    destTd.appendChild(destText);

    // Clicks Cell
    const clicksTd = document.createElement('td');
    const clickPill = document.createElement('span');
    clickPill.className = 'click-pill';
    clickPill.textContent = `${item.clicks} ${item.clicks === 1 ? 'click' : 'clicks'}`;
    clicksTd.appendChild(clickPill);

    // Created Cell
    const dateTd = document.createElement('td');
    const dateSpan = document.createElement('span');
    dateSpan.className = 'date-text';
    dateSpan.textContent = formatDate(item.createdAt);
    dateTd.appendChild(dateSpan);

    // Actions Cell
    const actionsTd = document.createElement('td');
    actionsTd.className = 'col-actions';
    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'row-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-secondary btn-sm';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', async () => {
      try {
        await copyText(item.shortUrl);
        showToast(`Copied ${item.shortUrl}`, 'success');
      } catch {
        showToast('Unable to copy to clipboard.', 'error');
      }
    });

    const statsBtn = document.createElement('button');
    statsBtn.type = 'button';
    statsBtn.className = 'btn btn-ghost btn-sm';
    statsBtn.textContent = 'Stats';
    statsBtn.addEventListener('click', () => openDetailsModal(item.shortCode));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger-ghost btn-sm';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => handleDelete(item.shortCode));

    actionsWrap.append(copyBtn, statsBtn, deleteBtn);
    actionsTd.appendChild(actionsWrap);

    tr.append(shortTd, destTd, clicksTd, dateTd, actionsTd);
    elements.linksTableBody.appendChild(tr);
  }
}

function renderResultPanel(data) {
  state.latestResult = data;
  elements.resultPanel.classList.remove('hidden');

  if (data.reused) {
    elements.resultBadge.className = 'badge badge-info';
    elements.resultBadge.textContent = 'Duplicate URL reused';
  } else {
    elements.resultBadge.className = 'badge badge-success';
    elements.resultBadge.textContent = data.isCustom ? 'Custom alias created' : 'New link created';
  }

  elements.resultOriginal.textContent = data.originalUrl;
  elements.resultOriginal.title = data.originalUrl;
  elements.resultShortLink.href = data.shortUrl;
  elements.resultShortLink.textContent = data.shortUrl;
  elements.visitResultBtn.href = data.shortUrl;
}

async function handleFormSubmit(event) {
  event.preventDefault();

  const originalUrl = elements.originalUrlInput.value.trim();
  const customAlias = elements.customAliasInput.value.trim();

  if (!originalUrl) {
    showToast('Please enter a destination URL.', 'error');
    elements.originalUrlInput.focus();
    return;
  }

  elements.submitBtn.disabled = true;
  elements.submitBtn.querySelector('.btn-label').textContent = 'Shortening...';

  try {
    const response = await fetch('/api/urls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originalUrl,
        customAlias: customAlias || undefined,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Could not shorten URL.');
    }

    renderResultPanel(data);
    await loadUrls({ silent: true });

    if (data.reused) {
      showToast('Existing short URL reused for this destination.', 'info');
    } else {
      showToast('Short URL created successfully!', 'success');
    }
  } catch (err) {
    showToast(err.message || 'Failed to shorten URL.', 'error');
  } finally {
    elements.submitBtn.disabled = false;
    elements.submitBtn.querySelector('.btn-label').textContent = 'Shorten URL';
  }
}

async function handleDelete(shortCode) {
  try {
    const response = await fetch(`/api/urls/${encodeURIComponent(shortCode)}`, {
      method: 'DELETE',
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete short URL.');
    }

    if (state.latestResult?.shortCode === shortCode) {
      elements.resultPanel.classList.add('hidden');
      state.latestResult = null;
    }

    showToast(`Deleted /${shortCode}`, 'success');
    await loadUrls({ silent: true });
  } catch (err) {
    showToast(err.message || 'Delete failed.', 'error');
  }
}

async function openDetailsModal(shortCode) {
  try {
    const response = await fetch(`/api/urls/${encodeURIComponent(shortCode)}`);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to load link analytics.');
    }

    state.modalRecord = data;
    elements.modalBody.innerHTML = '';

    const fields = [
      { label: 'Short URL', value: data.shortUrl, isLink: true },
      { label: 'Destination URL', value: data.originalUrl, isLink: true },
      { label: 'Alias Type', value: data.isCustom ? 'Custom Alias' : 'Auto-Generated Short Code' },
      { label: 'Total Clicks', value: String(data.clicks) },
      { label: 'Created At', value: formatDate(data.createdAt) },
      { label: 'Last Accessed', value: formatDate(data.lastAccessedAt) },
    ];

    for (const field of fields) {
      const box = document.createElement('div');
      box.className = 'detail-item';

      const label = document.createElement('span');
      label.textContent = field.label;

      let content;
      if (field.isLink) {
        content = document.createElement('a');
        content.href = field.value;
        content.target = '_blank';
        content.rel = 'noopener noreferrer';
        content.textContent = field.value;
      } else {
        content = document.createElement('strong');
        content.textContent = field.value;
      }

      box.append(label, content);
      elements.modalBody.appendChild(box);
    }

    elements.modalOpenBtn.href = data.shortUrl;
    elements.detailsModal.classList.remove('hidden');
  } catch (err) {
    showToast(err.message || 'Unable to fetch link details.', 'error');
  }
}

function closeDetailsModal() {
  elements.detailsModal.classList.add('hidden');
  state.modalRecord = null;
}

function initEventListeners() {
  elements.hostPrefix.textContent = `${window.location.host}/`;
  elements.hostPrefix.title = `${window.location.origin}/`;

  elements.shortenForm.addEventListener('submit', handleFormSubmit);

  elements.clearFormBtn.addEventListener('click', () => {
    elements.shortenForm.reset();
    elements.originalUrlInput.focus();
  });

  elements.copyResultBtn.addEventListener('click', async () => {
    if (!state.latestResult) return;
    try {
      await copyText(state.latestResult.shortUrl);
      showToast(`Copied ${state.latestResult.shortUrl}`, 'success');
    } catch {
      showToast('Unable to copy to clipboard.', 'error');
    }
  });

  elements.visitResultBtn.addEventListener('click', () => {
    window.setTimeout(() => loadUrls({ silent: true }), 700);
  });

  elements.resultShortLink.addEventListener('click', () => {
    window.setTimeout(() => loadUrls({ silent: true }), 700);
  });

  elements.refreshBtn.addEventListener('click', async () => {
    await Promise.all([checkHealth(), loadUrls()]);
    showToast('Dashboard refreshed.', 'info');
  });

  elements.filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      elements.filterTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      state.filter = tab.dataset.filter || 'all';
      renderTable();
    });
  });

  elements.searchInput.addEventListener('input', (event) => {
    state.search = event.target.value;
    renderTable();
  });

  elements.closeModalBtn.addEventListener('click', closeDetailsModal);
  elements.detailsModal.addEventListener('click', (event) => {
    if (event.target === elements.detailsModal) {
      closeDetailsModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !elements.detailsModal.classList.contains('hidden')) {
      closeDetailsModal();
    }
  });

  elements.modalCopyBtn.addEventListener('click', async () => {
    if (!state.modalRecord) return;
    try {
      await copyText(state.modalRecord.shortUrl);
      showToast(`Copied ${state.modalRecord.shortUrl}`, 'success');
    } catch {
      showToast('Unable to copy to clipboard.', 'error');
    }
  });

  elements.modalOpenBtn.addEventListener('click', () => {
    window.setTimeout(() => {
      loadUrls({ silent: true });
      if (state.modalRecord) {
        openDetailsModal(state.modalRecord.shortCode);
      }
    }, 700);
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  initEventListeners();
  await Promise.all([checkHealth(), loadUrls({ silent: true })]);
});
