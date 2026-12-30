// GitHub Pages дозволяє браузеру тримати сторінку в кеші. Якщо на сервері вже є новіша версія,
// один раз перечитуємо всі файли й перезавантажуємо сторінку.

const STORAGE_KEY = 'uaPlateFresh';
const CLOCK_TOLERANCE = 1500;

const ownFiles = () =>
  performance
    .getEntriesByType('resource')
    .map((entry) => entry.name)
    .filter((url) => new URL(url).origin === location.origin);

export async function refreshIfOutdated() {
  if (location.protocol !== 'https:') return;
  try {
    const response = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
    const modified = response.headers.get('last-modified');
    if (!response.ok || !modified) return;

    const isCurrent = Date.parse(modified) <= Date.parse(document.lastModified) + CLOCK_TOLERANCE;
    if (isCurrent || sessionStorage.getItem(STORAGE_KEY) === modified) return;

    sessionStorage.setItem(STORAGE_KEY, modified);
    await Promise.all([location.href, ...ownFiles()].map((url) => fetch(url, { cache: 'reload' })));
    location.reload();
  } catch {
    // без мережі лишаємось на поточній версії
  }
}
