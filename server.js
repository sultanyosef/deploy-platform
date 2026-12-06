const express = require('express');
const multer = require('multer');
const cors = require('cors');
const AdmZip = require('adm-zip');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DEPLOYMENTS_FILE = path.join(DATA_DIR, 'deployments.json');
const PUBLISHED_DIR = path.join(ROOT_DIR, 'published');
const TMP_DIR = path.join(ROOT_DIR, 'tmp');

const PLATFORM_HOSTS = new Set([
  'deploy-platform.gleeze.com',
  'www.deploy-platform.gleeze.com',
  'deploy-platform-1.onrender.com',
  'localhost',
  '127.0.0.1'
]);

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(express.static(ROOT_DIR, {
  index: 'index.html',
  extensions: ['html']
}));

app.use('/p', express.static(PUBLISHED_DIR, {
  index: 'index.html'
}));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 500
  }
});

async function ensureDirs() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  await fsp.mkdir(PUBLISHED_DIR, { recursive: true });
  await fsp.mkdir(TMP_DIR, { recursive: true });
  try {
    await fsp.access(DEPLOYMENTS_FILE);
  } catch {
    await fsp.writeFile(DEPLOYMENTS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

async function readDeployments() {
  await ensureDirs();
  try {
    const raw = await fsp.readFile(DEPLOYMENTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeDeployments(list) {
  await ensureDirs();
  await fsp.writeFile(DEPLOYMENTS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

function buildBaseSlug(name) {
  const words = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const dedupedWords = [];
  for (const word of words) {
    if (dedupedWords[dedupedWords.length - 1] !== word) {
      dedupedWords.push(word);
    }
  }

  return dedupedWords.join('-').slice(0, 32).replace(/-+$/g, '') || 'site';
}

async function slugifyProjectName(name) {
  const baseSlug = buildBaseSlug(name);
  let candidate = baseSlug;
  let counter = 2;

  while (true) {
    const targetDir = path.join(PUBLISHED_DIR, candidate);
    try {
      await fsp.access(targetDir);
      candidate = `${baseSlug}-${counter}`;
      counter += 1;
    } catch {
      return candidate;
    }
  }
}

function sanitizeRelativePath(relPath) {
  const normalized = String(relPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  const parts = normalized.split('/').filter((part) => part && part !== '.' && part !== '..');
  return parts.join('/');
}

async function countFilesAndSize(dirPath) {
  let filesCount = 0;
  let totalBytes = 0;

  async function walk(current) {
    const entries = await fsp.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        filesCount += 1;
        const stat = await fsp.stat(fullPath);
        totalBytes += stat.size;
      }
    }
  }

  await walk(dirPath);
  const sizeLabel = totalBytes > 1024 * 1024
    ? `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(totalBytes / 1024))} KB`;

  return { filesCount, sizeLabel };
}

function parseGithubRepo(repoInput) {
  const raw = String(repoInput || '').trim();
  if (!raw) return null;

  const clean = raw
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');

  const treeMatch = clean.match(/^([^/]+)\/([^/]+)\/tree\/(.+)$/);
  if (treeMatch) {
    return {
      owner: treeMatch[1],
      repo: treeMatch[2],
      branch: treeMatch[3]
    };
  }

  const parts = clean.split('/').filter(Boolean);
  if (parts.length < 2) return null;

  return {
    owner: parts[0],
    repo: parts[1],
    branch: null
  };
}

async function copyDirRecursive(src, dest) {
  await fsp.mkdir(dest, { recursive: true });
  const entries = await fsp.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      await fsp.copyFile(srcPath, destPath);
    }
  }
}

function getBaseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.get('host');
  return `${proto}://${host}`;
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'deploy-server' });
});

app.get('/api/deployments', async (req, res) => {
  try {
    const list = await readDeployments();
    res.json({ deployments: list });
  } catch (error) {
    res.status(500).json({ error: 'تعذر قراءة سجل عمليات النشر' });
  }
});

app.delete('/api/deployments', async (req, res) => {
  try {
    await writeDeployments([]);
    await fsp.rm(PUBLISHED_DIR, { recursive: true, force: true });
    await fsp.mkdir(PUBLISHED_DIR, { recursive: true });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'تعذر مسح سجل النشر' });
  }
});

app.post('/api/deploy', upload.array('files'), async (req, res) => {
  const startTime = Date.now();
  try {
    await ensureDirs();

    const projectName = String(req.body.projectName || '').trim();
    if (!projectName) {
      return res.status(400).json({ error: 'اسم المشروع مطلوب' });
    }

    const uploadedFiles = req.files || [];
    if (!uploadedFiles.length) {
      return res.status(400).json({ error: 'لم يتم استلام أي ملفات للنشر' });
    }

    const rawPaths = Array.isArray(req.body.paths)
      ? req.body.paths
      : req.body.paths
        ? [req.body.paths]
        : [];

    const slug = await slugifyProjectName(projectName);
    const targetDir = path.join(PUBLISHED_DIR, slug);
    await fsp.mkdir(targetDir, { recursive: true });

    const cleanPaths = uploadedFiles.map((file, idx) => {
      const candidate = sanitizeRelativePath(rawPaths[idx] || file.originalname || `file-${idx}`);
      return candidate || `file-${idx}`;
    });

    const firstSegments = cleanPaths
      .map((p) => p.split('/')[0])
      .filter(Boolean);
    const uniqueFirstSegments = new Set(firstSegments);
    const stripRootFolder =
      cleanPaths.some((p) => p.includes('/')) && uniqueFirstSegments.size === 1;

    for (let i = 0; i < uploadedFiles.length; i += 1) {
      const file = uploadedFiles[i];
      let rel = cleanPaths[i];
      if (stripRootFolder) {
        const parts = rel.split('/');
        parts.shift();
        rel = parts.join('/') || file.originalname;
      }

      const safeRel = sanitizeRelativePath(rel);
      if (!safeRel) continue;

      const destFile = path.join(targetDir, safeRel);
      const resolvedTarget = path.resolve(targetDir);
      const resolvedDest = path.resolve(destFile);
      if (!resolvedDest.startsWith(resolvedTarget + path.sep)) continue;

      await fsp.mkdir(path.dirname(resolvedDest), { recursive: true });
      await fsp.writeFile(resolvedDest, file.buffer);
    }

    const { filesCount, sizeLabel } = await countFilesAndSize(targetDir);
    const buildTime = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const url = `${getBaseUrl(req)}/p/${slug}/`;

    const deployment = {
      id: `dep-${crypto.randomUUID()}`,
      name: projectName,
      slug,
      customDomain: null,
      framework: String(req.body.framework || 'Static HTML'),
      branch: String(req.body.branch || 'main'),
      outputDir: String(req.body.outputDir || 'dist'),
      buildCommand: String(req.body.buildCommand || 'npm run build'),
      sourceType: 'upload',
      files: filesCount,
      size: sizeLabel,
      url,
      createdAt: new Date().toISOString(),
      buildTime,
      status: 'success'
    };

    const list = await readDeployments();
    list.unshift(deployment);
    await writeDeployments(list);

    return res.status(201).json({ deployment });
  } catch (error) {
    console.error('Deploy error:', error);
    return res.status(500).json({ error: error.message || 'حدث خطأ أثناء نشر المشروع' });
  }
});

app.post('/api/deploy-github', async (req, res) => {
  const startTime = Date.now();
  const tempWorkDir = path.join(TMP_DIR, `gh-${crypto.randomUUID()}`);

  try {
    await ensureDirs();

    const parsedRepo = parseGithubRepo(req.body.githubRepo);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'أدخل رابط مستودع GitHub صحيحاً مثل https://github.com/user/repo' });
    }

    const projectName = String(req.body.projectName || '').trim() || parsedRepo.repo;
    const requestedBranch = String(req.body.branch || '').trim();
    const branchesToTry = Array.from(
      new Set([
        parsedRepo.branch,
        requestedBranch,
        'main',
        'master'
      ].filter(Boolean))
    );

    let zipBuffer = null;
    let usedBranch = null;
    let lastStatus = 404;

    for (const branchName of branchesToTry) {
      const archiveUrl = `https://codeload.github.com/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}/zip/refs/heads/${encodeURIComponent(branchName)}`;
      const response = await fetch(archiveUrl);
      lastStatus = response.status;
      if (response.ok) {
        const arrayBuffer = await response.arrayBuffer();
        zipBuffer = Buffer.from(arrayBuffer);
        usedBranch = branchName;
        break;
      }
    }

    if (!zipBuffer) {
      const reason = lastStatus === 404
        ? 'تعذر العثور على المستودع أو الفرع، تأكد أن المستودع عام (Public) وأن الرابط والفرع صحيحان.'
        : `تعذر تحميل المستودع من GitHub (رمز الحالة ${lastStatus}).`;
      return res.status(400).json({ error: reason });
    }

    await fsp.mkdir(tempWorkDir, { recursive: true });
    const zip = new AdmZip(zipBuffer);
    zip.extractAllTo(tempWorkDir, true);

    const extractedEntries = await fsp.readdir(tempWorkDir, { withFileTypes: true });
    const rootFolderEntry = extractedEntries.find((e) => e.isDirectory());
    const extractedRoot = rootFolderEntry
      ? path.join(tempWorkDir, rootFolderEntry.name)
      : tempWorkDir;

    const preferredOutDir = sanitizeRelativePath(req.body.outputDir || '');
    let sourceDir = extractedRoot;
    if (preferredOutDir && preferredOutDir !== '.' && preferredOutDir !== './') {
      const candidateOut = path.join(extractedRoot, preferredOutDir);
      try {
        const stat = await fsp.stat(candidateOut);
        if (stat.isDirectory()) {
          sourceDir = candidateOut;
        }
      } catch {
        // Use repository root when output directory does not exist
      }
    }

    const slug = await slugifyProjectName(projectName);
    const targetDir = path.join(PUBLISHED_DIR, slug);
    await copyDirRecursive(sourceDir, targetDir);

    const { filesCount, sizeLabel } = await countFilesAndSize(targetDir);
    const buildTime = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const url = `${getBaseUrl(req)}/p/${slug}/`;

    const deployment = {
      id: `dep-${crypto.randomUUID()}`,
      name: projectName,
      slug,
      customDomain: null,
      framework: String(req.body.framework || 'Static HTML'),
      branch: usedBranch || 'main',
      outputDir: String(req.body.outputDir || 'dist'),
      buildCommand: String(req.body.buildCommand || 'npm run build'),
      sourceType: 'github',
      repoUrl: `https://github.com/${parsedRepo.owner}/${parsedRepo.repo}`,
      files: filesCount,
      size: sizeLabel,
      url,
      createdAt: new Date().toISOString(),
      buildTime,
      status: 'success'
    };

    const list = await readDeployments();
    list.unshift(deployment);
    await writeDeployments(list);

    return res.status(201).json({ deployment });
  } catch (error) {
    console.error('GitHub deploy error:', error);
    return res.status(500).json({ error: error.message || 'تعذر سحب مستودع GitHub ونشره' });
  } finally {
    await fsp.rm(tempWorkDir, { recursive: true, force: true }).catch(() => {});
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Deploy server running on http://127.0.0.1:${PORT}`);
});
