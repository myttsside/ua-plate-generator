# Генератор номерних знаків України

Безкоштовний сайт, який робить текстури українських номерів для 3D-моделей та ігор, зокрема Assetto Corsa.

**[Відкрити генератор](https://myttsside.github.io/ua-plate-generator/)** · [English](#english)

![Генератор номерних знаків України](preview.png)

## Що вміє

- **65 типів знаків** для авто, мотоциклів і мопедів: сучасні, іменні, 2004–2015 і 1992–2004 років, радянські з 1946 року, транзитні, дипломатичні, міліцейські, поліцейські, військові та вигадані з євросмугою.
- **Карти:** diffuse, normal і height.
- **Формати:** DDS без стиснення з mip-рівнями або PNG.
- **Normal map** для Assetto Corsa, OpenGL або DirectX, з регульованою висотою рельєфу.
- **Деталі:** отвори під кріплення, винти, бруд, а на старих сталевих знаках ще й іржа.
- Німецький шрифт FE-Schrift для частини сучасних та іменних знаків.
- Українська й англійська мови, світла й темна теми.

Усе працює у браузері: встановлювати нічого не треба, а номери нікуди не надсилаються.

## Як користуватися

1. Виберіть транспорт і тип знака.
2. Вкажіть регіон, цифри та серію або натисніть «Випадковий номер».
3. За потреби додайте отвори, винти, бруд чи іржу.
4. Поставте галочку, що текстура не для справжнього авто, і завантажте ZIP.

| Файл | Що це |
|---|---|
| `Plate_D` | кольорова текстура |
| `Plate_NM` | normal map |
| `Plate_H` | карта висот, за бажанням |
| `Plate_D1`, `Plate_NM1` | копії для моделей із двома парами текстур, за бажанням |

Для Assetto Corsa розпакуйте файли в `content/cars/назва_авто/skins/назва_скіна`. Назви мають збігатися з назвами текстур у моделі. Докладніше є в інструкції на самому сайті.

## Запуск на своєму комп'ютері

Сайт написано на звичайному JavaScript, збирати його не треба. Подвійним кліком по `index.html` він не запуститься, потрібен будь-який локальний сервер, наприклад:

```
python -m http.server
```

Потім відкрийте http://localhost:8000.

## Де що лежить

| Папка | Вміст |
|---|---|
| `js/data` | типи знаків, регіони, серії, шрифти, переклад |
| `js/render` | малювання номера, рельєф, винти, бруд та іржа |
| `js/export` | DDS, ZIP і завантаження |
| `js/ui` | форма, списки, перегляд, інструкція |
| `css` | стилі |
| `assets` | логотип, герби, емблеми, іконки |

Новий тип знака додають у [`js/data/plate-types.js`](js/data/plate-types.js), там угорі пояснено кожне поле.

## Наскільки це точно

Сучасні знаки відтворено за зразками [наказу МВС № 166](https://zakon.rada.gov.ua/laws/show/z0353-21). Знаки до 2004 року відтворено за фото і схемами, тому їхні розміри наближені. Знаків з євросмугою і жовтих знаків 1992–1995 років в Україні немає, їх придумано для ігор.

Текстури призначені лише для 3D, ігор і масштабних моделей, а не для справжніх авто. Збіг із реальним номером випадковий.

## English

A free website that makes Ukrainian licence plate textures for 3D models and games, including Assetto Corsa. **[Open the generator](https://myttsside.github.io/ua-plate-generator/)** and press **ENG** at the top.

- 65 plate types: current, vanity, old, Soviet, transit, diplomatic, militia, police and military.
- Diffuse, normal and height maps as uncompressed DDS with mip levels or PNG.
- Normal maps for Assetto Corsa, OpenGL or DirectX.
- Mounting holes, screws, dirt and rust.

Everything runs in your browser. The textures are for 3D, games and scale models only, not for real vehicles.

## Контакти / Contacts

Автор / Author: **myttsside**

[Telegram](https://t.me/myttsside) · [Discord](https://discord.gg/vFwbM6y33n) · [Patreon](https://www.patreon.com/cw/myttsskwshop) · [Instagram](https://www.instagram.com/myttsskwshop)
