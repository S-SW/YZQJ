import { S } from '../store.js';
import SceneView from './SceneView.js';
import { DialogueBox, Choices, ItemCard, Notebook, HintBar, GateButton, HoldLayer, Corner } from './ui.js';
import { BootScreen, TitleScreen, EndScreen } from './screens.js';
import { advance, openNotes } from '../store.js';

export default {
  name: 'App',
  components: {
    SceneView, DialogueBox, Choices, ItemCard, Notebook, HintBar,
    GateButton, HoldLayer, Corner, BootScreen, TitleScreen, EndScreen
  },
  data() { return { S }; },
  template: `
  <div class="game" :data-phase="S.phase">
    <SceneView />
    <Corner />
    <HintBar />
    <DialogueBox />
    <Choices />
    <GateButton />
    <ItemCard />
    <Notebook />
    <HoldLayer />
    <BootScreen />
    <TitleScreen />
    <EndScreen />
  </div>`,
  mounted() {
    this.onKey = e => {
      if (e.key === ' ' || e.key === 'Enter') {
        if (S.dlg) { e.preventDefault(); advance(); }
      }
      if (e.key === 'Escape') { if (S.notesOpen) openNotes(); }
    };
    window.addEventListener('keydown', this.onKey);
  },
  unmounted() { window.removeEventListener('keydown', this.onKey); }
};
