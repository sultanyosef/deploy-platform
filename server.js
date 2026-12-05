// 1. جلب قائمة ملفات المشروع المنشور (نفس عرض مستودع GitHub)
app.get('/api/deployments/:slug/files', async (req, res) => {
  try {
    const slug = sanitizeRelativePath(req.params.slug);
    const projectDir = path.join(PUBLISHED_DIR, slug);
    await fsp.access(projectDir);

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

    await walk(projectDir);
    files.sort((a, b) => a.path.localeCompare(b.path));
    res.json({ slug, files });
  } catch {
    res.status(404).json({ error: 'المشروع غير موجود' });
  }
});

// 2. قراءة محتوى ملف معين للتعديل عليه
app.get('/api/deployments/:slug/file', async (req, res) => {
  try {
    const slug = sanitizeRelativePath(req.params.slug);
    const filePath = sanitizeRelativePath(req.query.path);
    if (!filePath) return res.status(400).json({ error: 'مسار الملف مطلوب' });

    const projectDir = path.resolve(PUBLISHED_DIR, slug);
    const fullPath = path.resolve(projectDir, filePath);
    if (!fullPath.startsWith(projectDir + path.sep)) {
      return res.status(400).json({ error: 'مسار غير صالح' });
    }

    const content = await fsp.readFile(fullPath, 'utf8');
    res.json({ path: filePath, content });
  } catch {
    res.status(404).json({ error: 'تعذر قراءة الملف' });
  }
});

// 3. حفظ تعديل على ملف أو إضافة ملف جديد + إعادة حساب حجم وملفات المشروع
app.post('/api/deployments/:slug/file', async (req, res) => {
  try {
    const slug = sanitizeRelativePath(req.params.slug);
    const filePath = sanitizeRelativePath(req.body.path);
    const content = String(req.body.content ?? '');
    if (!filePath) return res.status(400).json({ error: 'اسم ومسار الملف مطلوبان' });

    const projectDir = path.resolve(PUBLISHED_DIR, slug);
    const fullPath = path.resolve(projectDir, filePath);
    if (!fullPath.startsWith(projectDir + path.sep)) {
      return res.status(400).json({ error: 'مسار غير صالح' });
    }

    await fsp.mkdir(path.dirname(fullPath), { recursive: true });
    await fsp.writeFile(fullPath, content, 'utf8');

    const { filesCount, sizeLabel } = await countFilesAndSize(projectDir);
    const list = await readDeployments();
    const target = list.find((item) => item.slug === slug);
    if (target) {
      target.files = filesCount;
      target.size = sizeLabel;
      target.updatedAt = new Date().toISOString();
      await writeDeployments(list);
    }

    res.json({ ok: true, path: filePath, files: filesCount, size: sizeLabel });
  } catch (error) {
    res.status(500).json({ error: error.message || 'تعذر حفظ الملف' });
  }
});

// 4. حذف ملف من المشروع
app.delete('/api/deployments/:slug/file', async (req, res) => {
  try {
    const slug = sanitizeRelativePath(req.params.slug);
    const filePath = sanitizeRelativePath(req.query.path);
    if (!filePath) return res.status(400).json({ error: 'مسار الملف مطلوب' });

    const projectDir = path.resolve(PUBLISHED_DIR, slug);
    const fullPath = path.resolve(projectDir, filePath);
    if (!fullPath.startsWith(projectDir + path.sep)) {
      return res.status(400).json({ error: 'مسار غير صالح' });
    }

    await fsp.rm(fullPath, { force: true });

    const { filesCount, sizeLabel } = await countFilesAndSize(projectDir);
    const list = await readDeployments();
    const target = list.find((item) => item.slug === slug);
    if (target) {
      target.files = filesCount;
      target.size = sizeLabel;
      target.updatedAt = new Date().toISOString();
      await writeDeployments(list);
    }

    res.json({ ok: true, files: filesCount, size: sizeLabel });
  } catch (error) {
    res.status(500).json({ error: error.message || 'تعذر حذف الملف' });
  }
});
