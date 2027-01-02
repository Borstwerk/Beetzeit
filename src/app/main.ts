import '@fontsource/figtree/latin-400.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/gabarito/latin-700.css';
import './styles/index.css';
import { photoIdsIn } from '../domain/journal';
import { createToast } from '../ui/toast';
import { connectBackupReminder } from './backupReminder';
import { createBedsView } from './bedsView';
import { createFlows } from './flows';
import { GardenEditor } from './gardenEditor';
import { createNavigation } from './navigating';
import { openingState } from './openingState';
import { PhotoStore } from './photoStore';
import type { TakePicture } from './pictureSaving';
import { connectPlayback } from './playback';
import { connectSaving, loadGarden } from './saving';
import { startScene } from './sceneHost';
import { Store, type AppState } from './state';
import { connectNewDay, connectTodayAddress } from './todayAddress';
import { createTodayView } from './todayView';
import { connectUndoKeys } from './undoKeys';
import { createViews } from './views';
import { connectWeather } from './weatherReporting';

const loaded = loadGarden();
const store = new Store(openingState(loaded));
const photos = new PhotoStore();
const toast = createToast(() => {
  editor.undo();
});
const editor = new GardenEditor(store, toast.show);
const navigation = createNavigation(store, editor);
// Die 3D-Ansicht lädt erst nach der Oberfläche.
let takePicture: TakePicture = () => undefined;
const flows = createFlows(store, editor, {
  navigation,
  photos,
  announce: toast.show,
  takePicture: () => takePicture(),
});
const viewBeds = createBedsView();
const views = createViews(editor, navigation, flows);
const todayView = createTodayView(flows.panelActions, navigation, views.elements);
document.querySelector('#app')?.append(...views.elements, todayView.element, toast.element);

const render = (state: AppState): void => {
  views.render(state, viewBeds(state));
  todayView.render(state);
};
store.subscribe(render);
connectPlayback(store);
connectSaving(store);
connectBackupReminder(store);
connectUndoKeys(editor);
connectWeather(store);
connectTodayAddress(store);
connectNewDay(store);
// Beim Start gibt es nichts mehr rückgängig zu machen. Fotos gelöschter Einträge können jetzt weg.
if (loaded.garden) {
  photos.keepOnly(photoIdsIn(loaded.garden)).catch((error: unknown) => {
    console.error('Fotos nicht aufgeräumt', error);
  });
}
render(store.state);
flows.welcome();
takePicture = (await startScene({ store, container: views.canvasHost, viewBeds, navigation })) ?? takePicture;
