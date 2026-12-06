// تأكد من وجود: app.use(express.json()); أعلى الملف

function resolveSafeProjectFile(slugInput, fileInput = '') {
  const cleanSlug = sanitizeRelativePath(String(slugInput || '')).replace(/^\/+|\/+$/g, '');
  if (!cleanSlug || cleanSlug.includes('/') || cleanSlug.includes('\\')) {
    return null;
  }

  const projectRoot = path.resolve(PUBLISHED_DIR);
  const projectDir = path.resolve(projectRoot, cleanSlug);
  if (!projectDir.startsWith(projectRoot + path.sep)) {
    return null;
  }

  if (!fileInput) {
    return { slug: cleanSlug, projectDir, fullPath: null, relPath: '' };
  }

  const cleanRelPath = sanitizeRelativePath(String(fileInput || '')).replace(/^\/+/, '');
  if (!cleanRelPath) {
    return null;
  }

  const fullPath = path.resolve(projectDir, cleanRelPath);
  if (!fullPath.startsWith(projectDir + path.sep)) {
    return null;
  }

  return { slug: cleanSlug, projectDir, fullPath, relPath: cleanRelPath };
}

async function refreshDeploymentStats(slug, projectDir) {
  if (typeof countFilesAndSize === 'function') {
    const { filesCount, sizeLabel } = await countFilesAndSize(projectDir);
    if (typeof readDeployments === 'function' && typeof writeDeployments === 'function') {
      const list = await readDeployments();
      const target = Array.isArray(list) ? list.find((item) => item.slug === slug) : null;
      if (target) {
        target.files = filesCount;
        target.size = sizeLabel;
        target.updatedAt = new Date().toISOString();
        await writeDeployments(list);
      }
    }
    return { filesCount, sizeLabel };
  }
  return { filesCount: undefined, sizeLabel: undefined };
}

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
