// ZIP без стиснення: цього досить, щоб віддати кілька файлів одним архівом.

const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END_OF_DIRECTORY = 0x06054b50;
const VERSION = 20;

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

function crc32(bytes) {
  let crc = ~0;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return ~crc >>> 0;
}

/** Записує поля підряд; [розмір у байтах, значення]. */
function packFields(fields) {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0)));
  let position = 0;
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(position, value, true);
    else view.setUint32(position, value, true);
    position += size;
  }
  return view.buffer;
}

function dosDateTime(date) {
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
    day: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

/** files — список { name, bytes }. */
export function createZip(files) {
  const { time, day } = dosDateTime(new Date());
  const contents = [];
  const directory = [];
  let offset = 0;

  for (const { name, bytes } of files) {
    const encodedName = new TextEncoder().encode(name);
    const common = [
      [2, VERSION],
      [2, 0], // прапорці
      [2, 0], // без стиснення
      [2, time],
      [2, day],
      [4, crc32(bytes)],
      [4, bytes.length],
      [4, bytes.length],
      [2, encodedName.length],
      [2, 0], // додаткові поля
    ];
    const localHeader = packFields([[4, LOCAL_HEADER], ...common]);
    const centralHeader = packFields([
      [4, CENTRAL_HEADER],
      [2, VERSION],
      ...common,
      [2, 0], // коментар
      [2, 0], // номер диска
      [2, 0], // внутрішні атрибути
      [4, 0], // зовнішні атрибути
      [4, offset],
    ]);

    contents.push(localHeader, encodedName, bytes);
    directory.push(centralHeader, encodedName);
    offset += localHeader.byteLength + encodedName.length + bytes.length;
  }

  const directorySize = directory.reduce((sum, part) => sum + part.byteLength, 0);
  const end = packFields([
    [4, END_OF_DIRECTORY],
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, directorySize],
    [4, offset],
    [2, 0],
  ]);
  return new Blob([...contents, ...directory, end], { type: 'application/zip' });
}
