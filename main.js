const STORAGE_KEY = 'deployments';
const API_BASE_URL = window.DEPLOY_API_URL || (
  window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
    ? 'http://127.0.0.1:3000'
    : window.location.origin
);

const SEED_DEPLOYMENT = {
  id: 'seed-madar',
  name: 'موقع مدار',
  framework: 'Vite',
  branch: 'main',
  outputDir: 'dist',
  buildCommand: 'npm run build',
  files: 18,
  size: '1.4 MB',
  url: 'https://preview.deploykit.app/madar-site',
  createdAt: '2025-01-18T10:30:00.000Z',
  buildTime: 32,
  status: 'success'
};

const t = (key, values) => window.miniappI18n?.t(key, values) ?? key;
const $ = (selector) => document.querySelector(selector);
let deployments = [];
let selectedFolderFiles = [];
let selectedUploadedFiles = [];
let toastTimer;

function getAllSelectedFiles() {
  return [...selectedFolderFiles, ...selectedUploadedFiles];
}

function getGithubRepoValue() {
  return ($('#githubRepo')?.value || '').trim();
}

function getDeploymentUrl(item) {
  if (item && item.url) return item.url;
  try {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('preview', item.id);
    return url.toString();
  } catch (error) {
    return '';
  }
}

function getPreviewId() {
  try {
    return new URLSearchParams(window.location.search).get('preview');
  } catch (error) {
    return null;
  }
}

function showToast(message) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}

async function loadDeployments() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/deployments`);
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.deployments)) {
        deployments = data.deployments.filter((item) => item && item.name && item.url);
        await saveDeployments();
        return;
      }
    }
  } catch (error) {
    // Fallback to local storage if backend is unreachable
  }

  try {
    const raw = await window.miniappsAI?.storage?.getItem(STORAGE_KEY);
    if (raw === null || raw === undefined) {
      deployments = [SEED_DEPLOYMENT];
      await saveDeployments();
      return;
    }
    const parsed = JSON.parse(raw);
    deployments = Array.isArray(parsed) ? parsed.filter((item) => item && item.name && item.url) : [];
  } catch (error) {
    deployments = [SEED_DEPLOYMENT];
    showToast(t('messages.loadError'));
  }
}

async function saveDeployments() {
  try {
    await window.miniappsAI?.storage?.setItem(STORAGE_KEY, JSON.stringify(deployments));
  } catch (error) {
    showToast(t('messages.saveError'));
  }
}

function formatDate(dateValue) {
  try {
    return new Intl.DateTimeFormat('ar', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit'
    }).format(new Date(dateValue));
  } catch (error) {
    return t('history.justNow');
  }
}

function makeIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M4 5h16v14H4zM8 9h8M8 13h5');
  svg.appendChild(path);
  return svg;
}

function renderDeployments() {
  const list = $('#deploymentsList');
  const empty = $('#emptyState');
  if (!list || !empty) return;
  list.replaceChildren();
  const ordered = [...deployments].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  empty.hidden = ordered.length > 0;
  $('#historyLabel').textContent = ordered.length ? t('history.count', { count: ordered.length }) : '';

  ordered.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'deployment-card';

    const main = document.createElement('div');
    main.className = 'deployment-main';
    const icon = document.createElement('span');
    icon.className = 'project-icon';
    icon.appendChild(makeIcon());
    const text = document.createElement('div');
    text.className = 'project-text';
    const name = document.createElement('h3');
    name.className = 'deployment-name';
    name.textContent = item.name;
    const meta = document.createElement('p');
    meta.className = 'deployment-meta';
    meta.textContent = `${item.framework} · ${item.branch || 'main'} · ${item.files || 0} ${t('history.files')} · ${formatDate(item.createdAt)}`;
    text.append(name, meta);
    main.append(icon, text);

    const side = document.createElement('div');
    side.className = 'deployment-side';
    const state = document.createElement('span');
    state.className = 'deploy-state';
    state.textContent = t('history.live');
    const time = document.createElement('span');
    time.className = 'time-label';
    time.textContent = `${item.buildTime || 32}s`;
    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'link-button preview-button';
    openButton.setAttribute('aria-label', t('history.openAria', { name: item.name }));
    openButton.appendChild(document.createTextNode(t('history.open')));
    openButton.addEventListener('click', () => openPreview(item));

    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'link-button';
    copyButton.setAttribute('aria-label', t('history.copyAria', { name: item.name }));
    copyButton.appendChild(document.createTextNode(t('history.copy')));
    const copyIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    copyIcon.setAttribute('viewBox', '0 0 24 24');
    copyIcon.setAttribute('aria-hidden', 'true');
    const copyPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    copyPath.setAttribute('d', 'M9 9h10v10H9zM5 15H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v1');
    copyIcon.appendChild(copyPath);
    copyButton.appendChild(copyIcon);
    copyButton.addEventListener('click', () => copyLink(getDeploymentUrl(item)));
    side.append(state, time, openButton, copyButton);
    card.append(main, side);
    list.appendChild(card);
  });

  $('#projectCount').textContent = deployments.length;
  $('#liveCount').textContent = deployments.filter((item) => item.status === 'success').length;
  $('#buildTime').textContent = deployments.length
    ? `${Math.round(deployments.reduce((sum, item) => sum + (Number(item.buildTime) || 32), 0) / deployments.length)}s`
    : '—';
}

async function copyLink(url) {
  try {
    await navigator.clipboard.writeText(url);
    showToast(t('messages.copied'));
  } catch (error) {
    showToast(t('messages.copyFallback', { url }));
  }
}

function openPreview(item) {
  const targetUrl = getDeploymentUrl(item);
  if (!targetUrl) return;
  if (/^https?:\/\//i.test(targetUrl)) {
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  window.location.href = targetUrl;
}

function renderPreview() {
  const previewView = $('#previewView');
  if (!previewView) return;
  const previewId = getPreviewId();
  const item = deployments.find((deployment) => deployment.id === previewId);
  const workspaceSections = ['.hero-block', '.stats-grid', '.workspace-grid', '.deployments-section'];
  const isPreview = Boolean(previewId);
  workspaceSections.forEach((selector) => {
    const section = $(selector);
    if (section) section.hidden = isPreview;
  });
  previewView.hidden = !isPreview;
  if (!isPreview) return;

  const title = $('#previewTitle');
  const description = $('#previewDescription');
  const framework = $('#previewFramework');
  const files = $('#previewFiles');
  const command = $('#previewCommand');
  const frameWrap = $('#previewFrameWrap');
  const frame = $('#previewFrame');
  const fallback = $('#previewFallback');
  const openLink = $('#previewOpenLink');
  const copyBtn = $('#previewCopyButton');

  if (!item) {
    title.textContent = t('preview.title');
    description.textContent = t('preview.notFound');
    framework.textContent = '—';
    files.textContent = '—';
    command.textContent = '—';
    frameWrap.hidden = true;
    fallback.hidden = false;
    return;
  }
  const targetUrl = getDeploymentUrl(item);
  title.textContent = item.name;
  description.textContent = targetUrl;
  framework.textContent = item.framework || 'Static HTML';
  files.textContent = String(item.files || 0);
  command.textContent = item.buildCommand || '—';
  if (openLink) openLink.href = targetUrl;
  if (copyBtn) copyBtn.onclick = () => copyLink(targetUrl);

  if (item.url && /^https?:\/\//i.test(item.url)) {
    frame.src = item.url;
    frameWrap.hidden = false;
    fallback.hidden = true;
  } else if (item.previewHtml) {
    frame.srcdoc = item.previewHtml;
    frameWrap.hidden = false;
    fallback.hidden = true;
  } else {
    frame.removeAttribute('src');
    frame.removeAttribute('srcdoc');
    frameWrap.hidden = true;
    fallback.hidden = false;
  }
}

function renderSectionFiles(files, summarySelector, listSelector, hintSelector, defaultHint) {
  const summary = $(summarySelector);
  const fileList = $(listSelector);
  const hint = $(hintSelector);
  if (!summary || !fileList || !hint) return;

  if (!files.length) {
    summary.hidden = true;
    fileList.hidden = true;
    fileList.replaceChildren();
    hint.textContent = defaultHint;
    return;
  }

  const size = files.reduce((total, file) => total + (file.size || 0), 0);
  const sizeLabel = size > 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;
  summary.textContent = t('form.fileSelected', { count: files.length, size: sizeLabel });
  summary.hidden = false;
  hint.textContent = t('form.uploadMore');

  fileList.replaceChildren();
  files.slice(0, 6).forEach((file) => {
    const item = document.createElement('li');
    item.textContent = file.webkitRelativePath || file.name;
    fileList.appendChild(item);
  });
  if (files.length > 6) {
    const more = document.createElement('li');
    more.className = 'file-list-more';
    more.textContent = t('form.moreFiles', { count: files.length - 6 });
    fileList.appendChild(more);
  }
  fileList.hidden = false;
}

function setFolderFiles(files) {
  selectedFolderFiles = Array.from(files || []);
  renderSectionFiles(
    selectedFolderFiles,
    '#folderSummary',
    '#folderFileList',
    '#folderHint',
    'سيتم رفع الملفات الموجودة داخل المجلد'
  );
  if ($('#formError')) $('#formError').hidden = true;
}

function setUploadedFiles(files) {
  selectedUploadedFiles = Array.from(files || []);
  renderSectionFiles(
    selectedUploadedFiles,
    '#fileSummary',
    '#fileList',
    '#fileHint',
    'يدعم ZIP وRAR و7Z وملفات الكود والصور'
  );
  if ($('#formError')) $('#formError').hidden = true;
}

function validateForm() {
  const name = $('#projectName').value.trim();
  const error = $('#formError');
  const allFiles = getAllSelectedFiles();
  const githubRepo = getGithubRepoValue();

  if (!name) {
    error.textContent = t('messages.nameRequired');
    error.hidden = false;
    $('#projectName').focus();
    return false;
  }
  if (!allFiles.length && !githubRepo) {
    error.textContent = t('messages.filesRequired') || 'اختر ملفات المشروع أو أدخل رابط مستودع GitHub';
    error.hidden = false;
    return false;
  }
  error.hidden = true;
  return true;
}

function setProgress(percent, status, step) {
  $('#progressBar').style.width = `${percent}%`;
  $('#modalStatus').textContent = status;
  ['progressStep1', 'progressStep2', 'progressStep3'].forEach((id, index) => {
    $(`#${id}`).classList.toggle('current', index === step);
  });
}

function openDeployModal() {
  $('#deployModal').hidden = false;
  $('#deployButton').disabled = true;
  setProgress(8, t('modal.start'), 0);
}

function closeDeployModal() {
  $('#deployModal').hidden = true;
  $('#deployButton').disabled = false;
}

function resetUploadSections() {
  selectedFolderFiles = [];
  selectedUploadedFiles = [];
  if ($('#projectFiles')) $('#projectFiles').value = '';
  if ($('#projectFilePicker')) $('#projectFilePicker').value = '';
  if ($('#githubRepo')) $('#githubRepo').value = '';
  renderSectionFiles([], '#folderSummary', '#folderFileList', '#folderHint', 'سيتم رفع الملفات الموجودة داخل المجلد');
  renderSectionFiles([], '#fileSummary', '#fileList', '#fileHint', 'يدعم ZIP وRAR و7Z وملفات الكود والصور');
}

async function runDeploy(event) {
  event.preventDefault();
  if (!validateForm()) return;

  const form = event.currentTarget;
  const formData = new FormData(form);
  const name = String(formData.get('projectName')).trim();
  const githubRepo = getGithubRepoValue();
  const allFiles = getAllSelectedFiles();

  openDeployModal();
  setProgress(43, t('modal.building'), 1);

  try {
    let response;
    if (githubRepo) {
      response = await fetch(`${API_BASE_URL}/api/deploy-github`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName: name,
          githubRepo,
          framework: String(formData.get('framework') || 'Static HTML'),
          branch: String(formData.get('branch') || 'main'),
          outputDir: String(formData.get('outputDir') || 'dist'),
          buildCommand: String(formData.get('buildCommand') || 'npm run build')
        })
      });
    } else {
      const payload = new FormData();
      payload.append('projectName', name);
      payload.append('framework', String(formData.get('framework') || 'Static HTML'));
      payload.append('branch', String(formData.get('branch') || 'main'));
      payload.append('outputDir', String(formData.get('outputDir') || 'dist'));
      payload.append('buildCommand', String(formData.get('buildCommand') || 'npm run build'));

      allFiles.forEach((file) => {
        const relativePath = file.webkitRelativePath || file.name;
        payload.append('paths', relativePath);
        payload.append('files', file, file.name);
      });

      response = await fetch(`${API_BASE_URL}/api/deploy`, {
        method: 'POST',
        body: payload
      });
    }

    setProgress(78, t('modal.publishing'), 2);
    const result = await response.json();

    if (!response.ok || !result.deployment || !result.deployment.url) {
      throw new Error(result.error || 'فشل إنشاء رابط المشروع');
    }

    setProgress(100, t('modal.publishing'), 2);
    deployments.unshift(result.deployment);
    await saveDeployments();
    closeDeployModal();
    renderDeployments();

    form.reset();
    $('#branch').value = 'main';
    $('#outputDir').value = 'dist';
    $('#buildCommand').value = 'npm run build';
    resetUploadSections();
    showToast(t('messages.success'));
    document.querySelector('.deployments-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    closeDeployModal();
    const errorEl = $('#formError');
    if (errorEl) {
      errorEl.textContent = error.message || 'تعذر الاتصال بخادم النشر';
      errorEl.hidden = false;
    }
    showToast(error.message || 'تعذر إنشاء رابط المشروع');
  }
}

function bindDropZone({ zoneSelector, inputSelector, buttonSelector, onSelect }) {
  const zone = $(zoneSelector);
  const input = $(inputSelector);
  const button = $(buttonSelector);
  if (!zone || !input) return;

  const openPicker = () => {
    input.value = '';
    input.click();
  };

  if (button) {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openPicker();
    });
  }

  zone.addEventListener('click', (event) => {
    if (!event.target.closest('button')) openPicker();
  });

  zone.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && !event.target.closest('button')) {
      event.preventDefault();
      openPicker();
    }
  });

  input.addEventListener('change', () => onSelect(input.files));

  ['dragenter', 'dragover'].forEach((eventName) => {
    zone.addEventListener(eventName, (event) => {
      event.preventDefault();
      zone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    zone.addEventListener(eventName, (event) => {
      event.preventDefault();
      zone.classList.remove('dragover');
    });
  });

  zone.addEventListener('drop', (event) => {
    onSelect(event.dataTransfer?.files);
  });
}

function setupUpload() {
  bindDropZone({
    zoneSelector: '#folderDropZone',
    inputSelector: '#projectFiles',
    buttonSelector: '#browseFolderButton',
    onSelect: setFolderFiles
  });

  bindDropZone({
    zoneSelector: '#fileDropZone',
    inputSelector: '#projectFilePicker',
    buttonSelector: '#browseFilesButton',
    onSelect: setUploadedFiles
  });
}

async function resetWorkspace() {
  if (!window.confirm(t('messages.resetConfirm'))) return;
  try {
    await fetch(`${API_BASE_URL}/api/deployments`, { method: 'DELETE' });
  } catch (error) {
    // Ignore network error during local reset
  }
  deployments = [];
  try {
    await window.miniappsAI?.storage?.setItem(STORAGE_KEY, JSON.stringify(deployments));
    renderDeployments();
    showToast(t('messages.resetDone'));
  } catch (error) {
    showToast(t('messages.saveError'));
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  $('#deployForm').addEventListener('submit', runDeploy);
  setupUpload();
  $('#resetButton').addEventListener('click', resetWorkspace);
  $('#projectName').addEventListener('input', () => { $('#formError').hidden = true; });
  $('#githubRepo')?.addEventListener('input', () => { $('#formError').hidden = true; });
  await loadDeployments();
  renderDeployments();
  renderPreview();
});
