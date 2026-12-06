// تأكد من وجود: const express = require('express'); و const app = express(); و app.use(express.json()); أعلى الملف

const fsPromises = typeof fsp !== 'undefined' ? fsp : require('node:fs/promises');
const publishedRootDir = typeof PUBLISHED_DIR !== 'undefined'
  ? PUBLISHED_DIR
  : path.join(__dirname, 'published');

function safeSlugAndPath(slugInput, fileInput = '') {
  const rawSlug = typeof sanitizeRelativePath === 'function'
    ? sanitizeRelativePath(String(slugInput || ''))
    : String(slugInput || '');

  const cleanSlug = rawSlug.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanSlug) return null;

  const projectRoot = path.resolve(publishedRootDir);
  const projectDir = path.resolve(projectRoot, cleanSlug);
  if (!projectDir.startsWith(projectRoot + path.sep)) {
    return null;
  }

  if (!fileInput) {
    return { slug: cleanSlug, projectDir, fullPath: null, relPath: '' };
  }

  const rawFile = typeof sanitizeRelativePath === 'function'
    ? sanitizeRelativePath(String(fileInput || ''))
    : String(fileInput || '');

  const cleanRelPath = rawFile
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..')
    .join('/');

  if (!cleanRelPath) return null;

  const fullPath = path.resolve(projectDir, cleanRelPath);
  if (!fullPath.startsWith(projectDir + path.sep)) {
    return null;
  }

  return { slug: cleanSlug, projectDir, fullPath, relPath: cleanRelPath };
}

async function calcFolderStats(dirPath) {
  if (typeof countFilesAndSize === 'function') {
    return countFilesAndSize(dirPath);
  }

  let filesCount = 0;
  let totalBytes = 0;

  async function scan(curr) {
    const entries = await fsPromises.readdir(curr, { withFileTypes: true });
    for (const entry of entries) {
      const p = path.join(curr, entry.name);
      if (entry.isDirectory()) {
        await scan(p);
      } else if (entry.isFile()) {
        filesCount += 1;
        const st = await fsPromises.stat(p);
        totalBytes += st.size;
      }
    }
  }

  await scan(dirPath);
  const sizeLabel = totalBytes < 1024
    ? `${totalBytes} B`
    : totalBytes < 1024 * 1024
      ? `${(totalBytes / 1024).toFixed(1)} KB`
      : `${(totalBytes / (1024 * 1024)).toFixed(2)} MB`;

  return { filesCount, sizeLabel };
}

async function updateDeploymentRecord(slug, projectDir) {
  const { filesCount, sizeLabel } = await calcFolderStats(projectDir);

  if (typeof readDeployments === 'function' && typeof writeDeployments === 'function') {
    const list = await readDeployments();
    if (Array.isArray(list)) {
      const item = list.find((d) => d && d.slug === slug);
      if (item) {
        item.files = filesCount;
        item.size = sizeLabel;
        item.updatedAt = new Date().toISOString();
        await writeDeployments(list);
      }
    }
  }

  return { filesCount, sizeLabel };
}

// 1. جلب قائمة ملفات المشروع المنشور
app.get('/api/deployments/:slug/files', async (req, res) => {
  try {
    const target = safeSlugAndPath(req.params.slug);
    if (!target) {
      return res.status(400).json({ error: 'معرف المشروع غير صالح' });
    }

    await fsPromises.access(target.projectDir);

    const files = [];
    async function walk(currentDir, relBase = '') {
      const entries = await fsPromises.readdir(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
        const fullPath = path.join(currentDir, entry.name);
        if (entry.isDirectory()) {
          await walk(fullPath, relPath);
        } else if (entry.isFile()) {
          const stat = await fsPromises.stat(fullPath);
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

    const target = safeSlugAndPath(req.params.slug, filePathParam);
    if (!target || !target.fullPath) {
      return res.status(400).json({ error: 'مسار غير صالح' });
    }

    const content = await fsPromises.readFile(target.fullPath, 'utf8');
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

    const target = safeSlugAndPath(req.params.slug, filePathParam);
    if (!target || !target.fullPath) {
      return res.status(400).json({ error: 'مسار غير صالح' });
    }

    const content = String(req.body?.content ?? '');
    await fsPromises.mkdir(path.dirname(target.fullPath), { recursive: true });
    await fsPromises.writeFile(target.fullPath, content, 'utf8');

    const stats = await updateDeploymentRecord(target.slug, target.projectDir);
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

    const target = safeSlugAndPath(req.params.slug, filePathParam);
    if (!target || !target.fullPath) {
      return res.status(400).json({ error: 'مسار غير صالح' });
    }

    await fsPromises.rm(target.fullPath, { force: true });
    const stats = await updateDeploymentRecord(target.slug, target.projectDir);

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
