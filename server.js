const express = require('express');
const cors = require('cors');
const multer = require('multer');
const unzipper = require('unzipper');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

const ROOT_DIR = __dirname;
const FRONTEND_DIR = ROOT_DIR;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const SITES_DIR = path.join(ROOT_DIR, 'sites');
const DB_FILE = path.join(DATA_DIR, 'deployments.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(SITES_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, '[]', 'utf8');
}

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
      const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      cb(null, `${unique}-${path.basename(file.originalname)}`);
    }
  }),
  limits: {
    fileSize: 200 * 1024 * 1024,
    files: 500
  }
});

async function readDeployments() {
  try {
    const raw = await fsp.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeDeployments(items) {
  await fsp.writeFile(DB_FILE, JSON.stringify(items, null, 2), 'utf8');
}

function slugify(input) {
  const cleaned = String(input || 'project')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'project';
}

function sanitizeRelativePath(relPath) {
  const normalized = String(relPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  const parts = normalized.split('/').filter((p) => p && p !== '.' && p !== '..');
  return parts.join('/');
}

async function countFilesRecursively(dir) {
  let count = 0;
  let totalBytes = 0;
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = await countFilesRecursively(fullPath);
      count += sub.count;
      totalBytes += sub.totalBytes;
    } else if (entry.isFile()) {
      count += 1;
      const stat = await fsp.stat(fullPath);
      totalBytes += stat.size;
    }
  }
  return { count, totalBytes };
}

async function extractZipToDir(zipPath, targetDir) {
  await new Promise((resolve, reject) => {
    fs.createReadStream(zipPath)
      .pipe(unzipper.Extract({ path: targetDir }))
      .on('close', resolve)
      .on('error', reject);
  });
}

async function findIndexRoot(siteDir) {
  const directIndex = path.join(siteDir, 'index.html');
  if (fs.existsSync(directIndex)) return siteDir;

  const entries = await fsp.readdir(siteDir, { withFileTypes: true });
  const dirs = entries.filter((e) => e.isDirectory());
  if (dirs.length === 1) {
    const nestedDir = path.join(siteDir, dirs[0].name);
    if (fs.existsSync(path.join(nestedDir, 'index.html'))) {
      return nestedDir;
    }
  }
  return siteDir;
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return '1 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'deploy-server' });
});

app.get('/api/deployments', async (req, res) => {
  const items = await readDeployments();
  res.json({ deployments: items });
});

app.delete('/api/deployments', async (req, res) => {
  await writeDeployments([]);
  const entries = await fsp.readdir(SITES_DIR, { withFileTypes: true });
  for (const entry of entries) {
    await fsp.rm(path.join(SITES_DIR, entry.name), { recursive: true, force: true });
  }
  res.json({ ok: true });
});

app.post('/api/deploy', upload.array('files'), async (req, res) => {
  const startedAt = Date.now();
  const uploadedFiles = Array.isArray(req.files) ? req.files : [];
  const rawPaths = Array.isArray(req.body.paths)
    ? req.body.paths
    : req.body.paths
      ? [req.body.paths]
      : [];

  try {
    const projectName = String(req.body.projectName || '').trim() || 'مشروع جديد';
    const framework = String(req.body.framework || 'Static HTML').trim();
    const branch = String(req.body.branch || 'main').trim() || 'main';
    const outputDir = String(req.body.outputDir || 'dist').trim() || 'dist';
    const buildCommand = String(req.body.buildCommand || 'npm run build').trim() || 'npm run build';

    if (!uploadedFiles.length) {
      return res.status(400).json({ error: 'لم يتم استلام أي ملفات للمشروع.' });
    }

    const id = `${slugify(projectName)}-${crypto.randomBytes(3).toString('hex')}`;
    const siteDir = path.join(SITES_DIR, id);
    await fsp.mkdir(siteDir, { recursive: true });

    for (let i = 0; i < uploadedFiles.length; i += 1) {
      const file = uploadedFiles[i];
      const rel = sanitizeRelativePath(rawPaths[i] || file.originalname) || path.basename(file.originalname);
      const isZip = /\.zip$/i.test(file.originalname) || /\.zip$/i.test(rel);

      if (isZip) {
        await extractZipToDir(file.path, siteDir);
      } else {
        const destPath = path.join(siteDir, rel);
        await fsp.mkdir(path.dirname(destPath), { recursive: true });
        await fsp.copyFile(file.path, destPath);
      }

      await fsp.unlink(file.path).catch(() => {});
    }

    const rootToServe = await findIndexRoot(siteDir);
    const stats = await countFilesRecursively(rootToServe);

    const hasIndex = fs.existsSync(path.join(rootToServe, 'index.html'));
    if (!hasIndex) {
      const list = await fsp.readdir(rootToServe);
      const links = list
        .map((name) => `<li><a href="./${encodeURIComponent(name)}">${name}</a></li>`)
        .join('');
      const fallbackHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head><meta charset="UTF-8"><title>${projectName}</title></head>
<body style="font-family:sans-serif;padding:2rem;">
  <h1>${projectName}</h1>
  <p>تم رفع الملفات بنجاح، لكن لم يُعثر على ملف <code>index.html</code> في الجذر.</p>
  <ul>${links}</ul>
</body>
</html>`;
      await fsp.writeFile(path.join(rootToServe, 'index.html'), fallbackHtml, 'utf8');
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const url = `${baseUrl}/p/${id}/`;
    const buildTime = Math.max(1, Math.round((Date.now() - startedAt) / 1000) || 2);

    const deployment = {
      id,
      name: projectName,
      framework,
      branch,
      outputDir,
      buildCommand,
      files: stats.count || uploadedFiles.length,
      size: formatSize(stats.totalBytes),
      url,
      createdAt: new Date().toISOString(),
      buildTime,
      status: 'success'
    };

    const current = await readDeployments();
    current.unshift(deployment);
    await writeDeployments(current);

    return res.status(201).json({ deployment });
  } catch (err) {
    for (const file of uploadedFiles) {
      await fsp.unlink(file.path).catch(() => {});
    }
    return res.status(500).json({ error: err.message || 'حدث خطأ أثناء تجهيز المشروع.' });
  }
});

app.use('/p/:id', async (req, res, next) => {
  const id = String(req.params.id || '').replace(/[^a-zA-Z0-9\u0600-\u06FF-_]/g, '');
  const baseSiteDir = path.join(SITES_DIR, id);
  if (!fs.existsSync(baseSiteDir)) {
    return res.status(404).send('المشروع غير موجود');
  }
  const serveRoot = await findIndexRoot(baseSiteDir);
  return express.static(serveRoot, { index: ['index.html'] })(req, res, next);
});

app.use(express.static(FRONTEND_DIR));

app.get('/', (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Deploy server running on http://127.0.0.1:${PORT}`);
});
