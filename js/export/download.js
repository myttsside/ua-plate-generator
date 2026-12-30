import { transliterate } from '../data/alphabet.js';
import { EMBLEMS } from '../render/emblems.js';
import { createMap } from '../render/maps.js';
import { renderPlate } from '../render/plate.js';
import { encodeDds } from './dds.js';
import { createZip } from './zip.js';

/** Назви файлів, як у стокових машинах Assetto Corsa. */
const FILE_NAMES = { diffuse: 'Plate_D', normal: 'Plate_NM', height: 'Plate_H' };
const PREVIEW_NAME = 'Plate_preview.png';

const canvasToPng = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG'))), 'image/png');
  });

function saveBlob(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 20000);
}

function archiveName({ typeKey, type, data }) {
  const text = type.layout(data).map((row) => row.text).join('');
  return `UA_${typeKey}_${transliterate(text)}${data.feFont ? '_FE' : ''}.zip`;
}

async function renderWhenReady(plate, options) {
  if (plate.type.emblem) await EMBLEMS[plate.type.emblem(plate.data).name].decode();
  return renderPlate(plate, options);
}

async function encodeMap(rendered, kind, plate, options) {
  const canvas = createMap(rendered, kind, options);
  if (options.format === 'dds') return encodeDds(canvas, kind, plate.type.background);
  const png = await canvasToPng(canvas);
  return new Uint8Array(await png.arrayBuffer());
}

/** Зберігає всі карти архівом. Повертає опис для повідомлення. */
export async function downloadArchive(plate, options) {
  const rendered = await renderWhenReady(plate, options);
  const kinds = options.includeHeight ? ['diffuse', 'normal', 'height'] : ['diffuse', 'normal'];
  const files = [];
  for (const kind of kinds) {
    const bytes = await encodeMap(rendered, kind, plate, options);
    files.push({ name: `${FILE_NAMES[kind]}.${options.format}`, bytes });
    if (options.includeCopies && kind !== 'height') {
      files.push({ name: `${FILE_NAMES[kind]}1.${options.format}`, bytes });
    }
  }

  const name = archiveName(plate);
  saveBlob(createZip(files), name);
  return { file: `${name} (${files.map((file) => file.name).join(', ')})`, ...rendered };
}

/** Зберігає лише ту карту, яку видно в перегляді. */
export async function downloadMap(plate, kind, options) {
  const rendered = await renderWhenReady(plate, options);
  if (kind === 'lit') {
    saveBlob(await canvasToPng(createMap(rendered, kind, options)), PREVIEW_NAME);
    return { file: PREVIEW_NAME, ...rendered };
  }
  const name = `${FILE_NAMES[kind]}.${options.format}`;
  saveBlob(new Blob([await encodeMap(rendered, kind, plate, options)]), name);
  return { file: name, ...rendered };
}
