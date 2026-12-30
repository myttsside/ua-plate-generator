import { downloadArchive, downloadMap } from './export/download.js';
import { EMBLEMS } from './render/emblems.js';
import { byId, pause } from './ui/dom.js';
import { initForm, readOptions, readPlate, restoreForm, updateForm } from './ui/form.js';
import { initGuide } from './ui/guide.js';
import { getVisibleMap, initPreview, schedulePreview, updateDownloadButtons } from './ui/preview.js';
import { refreshIfOutdated } from './ui/refresh.js';
import { initRegionPicker } from './ui/region-picker.js';
import { initSettings, translate } from './ui/settings.js';
import { initTypePicker } from './ui/type-picker.js';

const showMessage = (text) => {
  byId('message').textContent = text;
};

function handleChange() {
  showMessage('');
  schedulePreview();
}

async function download(createFile) {
  const plate = readPlate();
  if (!plate.isValid) return;

  byId('downloadAll').disabled = true;
  byId('downloadMap').disabled = true;
  showMessage(translate('Рендерю…'));
  await pause(30);

  try {
    const { file, width, height } = await createFile(plate, readOptions());
    showMessage(`${translate('Готово:')} ${file}, ${width} × ${height} px.`);
  } catch (error) {
    console.error(error);
    showMessage(translate('Не вдалося створити файл. Спробуйте менший масштаб.'));
  }
  updateDownloadButtons(readPlate().isValid);
}

initSettings({
  onLanguageChange: () => {
    updateForm();
    handleChange();
  },
});
initTypePicker();
initRegionPicker();
initForm({ onChange: handleChange });
initPreview();
initGuide();

byId('downloadAll').addEventListener('click', () => download(downloadArchive));
byId('downloadMap').addEventListener('click', () =>
  download((plate, options) => downloadMap(plate, getVisibleMap(), options)),
);
for (const image of Object.values(EMBLEMS)) image.addEventListener('load', schedulePreview);

restoreForm();
schedulePreview();
refreshIfOutdated();
