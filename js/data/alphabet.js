/** Літери, які є і в українській, і в латинській абетці. Лише вони стоять у кодах і серіях. */
export const SHARED_LETTERS = 'ABCEHIKMOPTX';

/** Літери серій на знаках СРСР. */
export const OLD_SERIES_LETTERS = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ';

const CYRILLIC_TWINS = {
  А: 'A', В: 'B', С: 'C', Е: 'E', Н: 'H', І: 'I', К: 'K', М: 'M', О: 'O', Р: 'P', Т: 'T', Х: 'X',
};

const TRANSLITERATION = {
  Б: 'B', Г: 'H', Ґ: 'G', Д: 'D', Є: 'YE', Ж: 'ZH', З: 'Z', И: 'Y', Й: 'Y', Ї: 'YI', Л: 'L',
  П: 'P', У: 'U', Ф: 'F', Ц: 'TS', Ч: 'CH', Ш: 'SH', Щ: 'SHCH', Ь: '', Э: 'E', Ю: 'YU', Я: 'YA',
  '|': '', ' ': '_',
};

/** Великі літери, а кириличні двійники замінено латинськими: «ак» → «AK». */
export const normalize = (text) =>
  [...text.toUpperCase()].map((char) => CYRILLIC_TWINS[char] || char).join('');

/** Текст, придатний для назви файлу. */
export const transliterate = (text) =>
  [...text].map((char) => TRANSLITERATION[char] ?? char).join('');
