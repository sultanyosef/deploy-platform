const express = require('express');
const path = require('node:path');
const fsp = require('node:fs/promises');

const app = express();
const PORT = Number(process.env.PORT || 3000);

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const PUBLISHED_DIR = path.join(ROOT_DIR, 'published');
const DEPLOYMENTS_FILE = path.join(DATA_DIR, 'deployments.json');

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

async function ensureStorageDirs() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  await fsp.mkdir(PUBLISHED_DIR, { recursive: true });
  try {
    await fsp.access(DEPLOYMENTS_FILE);
  } catch {
    await fsp.writeFile(DEPLOYMENTS_FILE, '[]', 'utf8');
  }
}

function sanitizeSlug(rawSlug) {
  return String(rawSlug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
}

function sanitizeRelativePath(rawPath) {
  return String(rawPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .split('/')
    .filter((segment) => segment && segment !== '.' && segment !== '..')
    .join('/');
}

function resolveSafeProjectFile(slugInput, fileInput = '') {
  const cleanSlug = sanitizeSlug(slugInput);
  if (!cleanSlug) return null;

  const projectRoot = path.resolve(PUBLISHED_DIR);
  const projectDir = path.resolve(projectRoot, cleanSlug);
  if (!projectDir.startsWith(projectRoot + path.sep)) {
    return null;
  }

  if (!fileInput) {
    return { slug: cleanSlug, projectDir, fullPath: null, relPath: '' };
  }

  const cleanRelPath = sanitizeRelativePath(fileInput);
  if (!cleanRelPath) return null;

  const fullPath = path.resolve(projectDir, cleanRelPath);
  if (!fullPath.startsWith(projectDir + path.sep)) {
    return null;
  }

  return { slug: cleanSlug, projectDir, fullPath, relPath: cleanRelPath };
}

function formatBytes(bytes) {
  const num = Number(bytes || 0);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

async function countFilesAndSize(dirPath) {
  let filesCount = 0;
  let totalBytes = 0;

  async function walk(curr) {
    let entries = [];
    try {
      entries = await fsp.readdir(curr, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(curr, entry.name);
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
  return {
    filesCount,
    sizeBytes: totalBytes,
    sizeLabel: formatBytes(totalBytes)
  };
}

async function readDeployments() {
  await ensureStorageDirs();
  try {
    const raw = await fsp.readFile(DEPLOYMENTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeDeployments(list) {
  await ensureStorageDirs();
  const safeList = Array.isArray(list) ? list : [];
  await fsp.writeFile(DEPLOYMENTS_FILE, JSON.stringify(safeList, null, 2), 'utf8');
}

function getBaseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function refreshDeploymentStats(slug, projectDir) {
  const { filesCount, sizeLabel } = await countFilesAndSize(projectDir);
  const list = await readDeployments();
  const target = list.find((item) => item && item.slug === slug);
  if (target) {
    target.files = filesCount;
    target.size = sizeLabel;
    target.updatedAt = new Date().toISOString();
    await writeDeployments(list);
  }
  return { filesCount, sizeLabel };
}

// ---------------------------------------------------------------------------
// مسارات API الخاصة بالنشر وإدارة الملفات
// ---------------------------------------------------------------------------

app.get('/api/health', async (_req, res) => {
  await ensureStorageDirs();
  res.json({ ok: true, status: 'online' });
});

app.get('/api/deployments', async (req, res) => {
  try {
    const list = await readDeployments();
    const baseUrl = getBaseUrl(req);
    const enriched = list.map((item) => ({
      ...item,
      url: item.url || `${baseUrl}/s/${item.slug}/`
    }));
    res.json({ deployments: enriched });
  } catch (error) {
    res.status(500).json({ error: error.message || 'تعذر جلب عمليات النشر' });
  }
});

app.post('/api/deployments', async (req, res) => {
  try {
    const rawName = String(req.body?.name || '').trim();
    if (!rawName) {
      return res.status(400).json({ error: 'اسم المشروع مطلوب' });
    }

    const requestedSlug = sanitizeSlug(req.body?.slug || rawName);
    const slug = requestedSlug || `project-${Date.now()}`;
    const target = resolveSafeProjectFile(slug);
    if (!target) {
      return res.status(400).json({ error: 'اسم المسار غير صالح' });
    }

    await fsp.mkdir(target.projectDir, { recursive: true });

    const filesPayload = Array.isArray(req.body?.files) ? req.body.files : [];
    for (const fileItem of filesPayload) {
      const rel = sanitizeRelativePath(fileItem?.path);
      if (!rel) continue;
      const destFile = resolveSafeProjectFile(slug, rel);
      if (!destFile || !destFile.fullPath) continue;
      await fsp.mkdir(path.dirname(destFile.fullPath), { recursive: true });
      await fsp.writeFile(destFile.fullPath, String(fileItem?.content ?? ''), 'utf8');
    }

    // إنشاء ملف index.html افتراضي إذا لم يتم إرسال أي ملفات
    const existingStats = await countFilesAndSize(target.projectDir);
    if (existingStats.filesCount === 0) {
      const defaultHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${rawName}</title>
</head>
<body>
  <main style="font-family:sans-serif;max-width:720px;margin:48px auto;padding:24px;">
    <h1>${rawName}</h1>
    <p>تم نشر المشروع بنجاح على الرابط المباشر.</p>
  </main>
</body>
</html>
`;
      await fsp.writeFile(path.join(target.projectDir, 'index.html'), defaultHtml, 'utf8');
    }

    const stats = await countFilesAndSize(target.projectDir);
    const list = await readDeployments();
    const now = new Date().toISOString();
    const baseUrl = getBaseUrl(req);
    const liveUrl = `${baseUrl}/s/${slug}/`;

    const existingIndex = list.findIndex((item) => item && item.slug === slug);
    const record = {
      id: existingIndex >= 0 ? list[existingIndex].id : `${Date.now()}`,
      slug,
      name: rawName,
      framework: String(req.body?.framework || 'Static HTML'),
      branch: String(req.body?.branch || 'main'),
      outputDir: String(req.body?.outputDir || 'dist'),
      buildCommand: String(req.body?.buildCommand || 'npm run build'),
      repoUrl: String(req.body?.repoUrl || ''),
      files: stats.filesCount,
      size: stats.sizeLabel,
      buildTime: Number(req.body?.buildTime || 32),
      status: 'live',
      url: liveUrl,
      createdAt: existingIndex >= 0 ? list[existingIndex].createdAt : now,
      updatedAt: now
    };

    if (existingIndex >= 0) {
      list[existingIndex] = record;
    } else {
      list.unshift(record);
    }

    await writeDeployments(list);
    res.status(201).json({ ok: true, deployment: record });
  } catch (error) {
    res.status(500).json({ error: error.message || 'فشل إنشاء عملية النشر' });
  }
});

// 1. جلب قائمة ملفات المشروع المنشور
app.get('/api/deployments/:slug/files', async (req, res) => {
  try {
    const target = resolveSafeProjectFile(req.params.slug);
    if (!target) {
      return res.status(400).json({ error: 'معرف المشروع غير صالح' });
    }

    await fsp.access(target.projectDir);

    const files = [];
    async function walk(currentDir, relBase = '') {
      const entries = await fsp.readdir(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
        const fullPath = path.join(currentDir, entry.name);
        if (entry.isDirectory()) {
          await walk(fullPath, relPath);
        } else if (entry.isFile()) {
          const stat = await fsp.stat(fullPath);
          files.push({
            path: relPath,
            size: stat.size,
            updatedAt: stat.mtime.toISOString()
          });
        }
      }
    }

    await walk(target.projectDir);
    files.sort((a, b) => a.path.localeCompare(b.path));
    return res.json({ slug: target.slug, files });
  } catch {
    return res.status(404).json({ error: 'المشروع غير موجود' });
  }
});

// 2. قراءة محتوى ملف معين
app.get('/api/deployments/:slug/file', async (req, res) => {
  try {
    const filePathParam = String(req.query.path || '').trim();
    if (!filePathParam) {
      return res.status(400).json({ error: 'مسار الملف مطلوب' });
    }

    const target = resolveSafeProjectFile(req.params.slug, filePathParam);
    if (!target || !target.fullPath) {
      return res.status(400).json({ error: 'مسار غير صالح' });
    }

    const content = await fsp.readFile(target.fullPath, 'utf8');
    return res.json({ path: target.relPath, content });
  } catch {
    return res.status(404).json({ error: 'تعذر قراءة الملف' });
  }
});

// 3. حفظ تعديل على ملف أو إضافة ملف جديد
app.post('/api/deployments/:slug/file', async (req, res) => {
  try {
    const filePathParam = String(req.body?.path || '').trim();
    if (!filePathParam) {
      return res.status(400).json({ error: 'اسم ومسار الملف مطلوبان' });
    }

    const target = resolveSafeProjectFile(req.params.slug, filePathParam);
    if (!target || !target.fullPath) {
      return res.status(400).json({ error: 'مسار غير صالح' });
    }

    const content = String(req.body?.content ?? '');
    await fsp.mkdir(path.dirname(target.fullPath), { recursive: true });
    await fsp.writeFile(target.fullPath, content, 'utf8');

    const stats = await refreshDeploymentStats(target.slug, target.projectDir);
    return res.json({
      ok: true,
      path: target.relPath,
      files: stats.filesCount,
      size: stats.sizeLabel
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'تعذر حفظ الملف' });
  }
});

// 4. حذف ملف من المشروع
app.delete('/api/deployments/:slug/file', async (req, res) => {
  try {
    const filePathParam = String(req.query.path || '').trim();
    if (!filePathParam) {
      return res.status(400).json({ error: 'مسار الملف مطلوب' });
    }

    const target = resolveSafeProjectFile(req.params.slug, filePathParam);
    if (!target || !target.fullPath) {
      return res.status(400).json({ error: 'مسار غير صالح' });
    }

    await fsp.rm(target.fullPath, { force: true });
    const stats = await refreshDeploymentStats(target.slug, target.projectDir);

    return res.json({
      ok: true,
      path: target.relPath,
      files: stats.filesCount,
      size: stats.sizeLabel
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'تعذر حذف الملف' });
  }
});

// ---------------------------------------------------------------------------
// خدمة المشاريع المنشورة على /s/:slug/ والملفات الثابتة للوحة التحكم
// ---------------------------------------------------------------------------

app.use('/s/:slug', (req, res, next) => {
  const target = resolveSafeProjectFile(req.params.slug);
  if (!target) {
    return res.status(404).send('المشروع غير موجود');
  }
  return express.static(target.projectDir, { index: ['index.html'] })(req, res, next);
});

app.use(express.static(ROOT_DIR));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'المسار غير موجود' });
  }
  return res.sendFile(path.join(ROOT_DIR, 'index.html'));
});

ensureStorageDirs()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
