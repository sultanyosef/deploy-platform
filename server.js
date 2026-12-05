function slugifyProjectName(name) {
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

  const baseSlug = dedupedWords.join('-').slice(0, 24).replace(/-+$/g, '');
  const suffix = crypto.randomBytes(3).toString('hex');

  return `${baseSlug || 'site'}-${suffix}`;
}
