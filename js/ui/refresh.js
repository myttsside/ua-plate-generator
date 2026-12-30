// GitHub Pages дозволяє браузеру тримати кожен файл у кеші 10 хвилин. Тому після оновлення сайту
// нова сторінка може отримати старі скрипти чи іконки. Коли на сервері з'явилася новіша версія,
// один раз перечитуємо всі файли й перезавантажуємо сторінку.

const STORAGE_KEY = 'uaPlateFresh'; // дата версії, усі файли якої вже перечитано
const FORM_KEY = 'uaPlate'; // є лише в тих, хто вже бував на сайті

function ownFiles() {
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  // файл з іконками не всі браузери показують серед завантажених
  const icons = [...document.querySelectorAll('use')].map((use) => use.getAttribute('href').split('#')[0]);
  const urls = [location.href, ...loaded, ...icons].map((url) => new URL(url, document.baseURI));
  return new Set(urls.filter((url) => url.origin === location.origin).map((url) => url.href.split('#')[0]));
}

export async function refreshIfOutdated() {
  if (location.protocol !== 'https:') return;
  try {
    const known = localStorage.getItem(STORAGE_KEY);
    const isNewVisitor = !known && !localStorage.getItem(FORM_KEY);

    const response = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
    const modified = response.headers.get('last-modified');
    if (!response.ok || !modified) return;
    if (known && Date.parse(modified) <= Date.parse(known)) return;

    if (!isNewVisitor) {
      await Promise.all([...ownFiles()].map((url) => fetch(url, { cache: 'reload' })));
    }
    localStorage.setItem(STORAGE_KEY, modified);
    if (!isNewVisitor) location.reload();
  } catch {
    // без мережі або сховища лишаємось на поточній версії
  }
}
