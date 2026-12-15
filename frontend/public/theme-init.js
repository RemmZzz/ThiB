/* Resolve the same storage key as the application before the first paint. */
(() => {
  let choice = 'system';
  try {
    const saved = JSON.parse(localStorage.getItem('thib.learning') ?? 'null');
    const theme = saved?.data?.settings?.theme;
    if (saved?.schemaVersion === 1 && ['light', 'dark', 'system'].includes(theme)) choice = theme;
  } catch {
    // The app reports storage errors after mount.
  }
  const dark =
    choice === 'dark' ||
    (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
