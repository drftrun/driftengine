/**
 * The window a project is worked on in: the bar, the scene in the middle, and the panels round it.
 *
 * It holds no truth of its own. What is selected, what is open and what the files say is the session's, and how the
 * window is shared out is kept in the browser.
 */
import { saveFile } from './panels/fileMenus.ts';
import { storedPng } from './deliver/png.ts';
import { BEHAVIOUR, behaviourOf, behaviourText, animationOfClip } from '@driftengine/game';
import { askMotion } from './animating/animatorClient.ts';
import { startPainting } from './animating/painting.ts';
import { startRigging } from './animating/rigging.ts';
import { animationPanel } from './panels/animation.ts';
import { FRAMES, frameOf, sizeOf } from './viewport/frames.ts';
import type { Frame } from './viewport/frames.ts';
import {
  isShader,
  HUD,
  addEntity,
  addScene,
  copyBranches,
  createProject,
  duplicateEntities,
  groupEntities,
  idFrom,
  removeEntities,
  setField,
  ungroupEntities,
  mainOf,
} from '@driftengine/game';
import { onlineOf } from '@driftengine/game';
import type {
  CompiledShader,
  ComponentData,
  EntityData,
  SceneData,
  Triple,
} from '@driftengine/game';
import { codeEditor, isThere } from './panels/code.ts';
import type { CodeEditor } from './panels/code.ts';
import { flowEditor } from './graphing/panel.ts';
import { shaderEditor } from './shading/editor.ts';
import { newShader } from './shading/new.ts';
import { ShaderPreview } from './shading/preview.ts';
import type { ModelBench } from './modelling/bench.ts';
import type { ModelStage } from './modelling/stage.ts';
import { fileTree } from './panels/fileTree.ts';
import type { FileTree } from './panels/fileTree.ts';
import type { FileCalls } from './panels/fileMenus.ts';
import { hasRun, makeEditable, makeProgram } from './custom/asProgram.ts';
import { openLibraries } from './panels/libraries.ts';
import { LIB } from './code/library.ts';
import type { ControlContext } from './panels/fieldControl.ts';
import { broughtIn } from './panels/broughtIn.ts';
import { FILE_DRAG, bringIn, chooseFiles, filesPanel, newCode, newScript } from './panels/files.ts';
import { inspector } from './panels/inspector.ts';
import { lookAt } from './panels/look.ts';
import { MAKERS, faceOf } from './panels/kinds.ts';
import type { Maker } from './panels/kinds.ts';
import { consolePanel, problemsPanel } from './panels/lists.ts';
import { sceneTree } from './panels/sceneTree.ts';
import { screenPanel } from './panels/screenPanel.ts';
import { openSettings } from './panels/settings.ts';
import { Workshop, openMaking } from './making/window.ts';
import { materialsPanel } from './panels/materials.ts';
import { movesPanel } from './panels/moves.ts';
import { screensPanel } from './panels/screens.ts';
import { timelinePanel } from './panels/timeline.ts';
import { worldPanel } from './panels/worldPanel.ts';
import { entryOf, keysSaid, menuOf, openPalette } from './commands.ts';
import type { Command } from './commands.ts';
import type { Session } from './session.ts';
import { canOpenFolders, pickFolder } from './store/folder.ts';
import { giveMenu } from './ui/context.ts';
import { fill, h, seen } from './ui/dom.ts';
import type { Child } from './ui/dom.ts';
import { sensibleSize } from './viewport/size.ts';
import { icon, mark } from './ui/icons.ts';
import { makeTabs, sash } from './ui/tabs.ts';
import type { Tab, Tabs } from './ui/tabs.ts';
import { askName, chooseOne, openDialog, openMenu, tell, under } from './ui/popover.ts';
import type { MenuEntry, MenuItem, PlaceAt, Popover } from './ui/popover.ts';
import { LightCard } from './lighting/card.ts';
import { SIDES } from './viewport/compass.ts';
import type { Tool } from './viewport/handles.ts';
import { Viewport } from './viewport/viewport.ts';

/** What another part of the studio adds to the window without this file knowing what it is. */
export interface WorkbenchParts {
  /** More tabs on the right: the agent. */
  readonly side: readonly Tab[];
  readonly deliver: () => void;
  readonly commands: () => readonly Command[];
  readonly home: () => void;
  /** More of the project's own menu. */
  readonly entries: () => readonly MenuEntry[];
  /** Buttons for the end of the bar: who is signed in, publish. */
  readonly bar: Child;
}

interface Kept {
  left: number;
  right: number;
  bottom: number;
  low: boolean;
}

type Place = 'view' | 'things' | 'details' | 'agent' | 'files';

/** Commands that menus ask for by name. */
/** More letters than this is something a tool made, which nobody writes in and an editor takes seconds to lay out. */
const MOST_WRITTEN = 1_000_000;
const PLAY = 'Play or stop';
const FIND = 'Find a command';
const KEYS = 'Keys and what they do';
const GRID = 'Show or hide grid, marks and links';
const LOOKING = [
  'Look from the front',
  'Look from the right',
  'Look from above',
  'Look from the game’s camera',
];

/** How the view is moved, with a mouse and with fingers. */
const HANDS: readonly (readonly [string, string])[] = [
  ['Go round', 'drag'],
  ['Slide', 'space bar and drag'],
  ['Nearer', 'wheel'],
  ['Look', 'right mouse, with W A S D to fly'],
  ['Go to it', 'F'],
];
const FINGERS: readonly (readonly [string, string])[] = [
  ['Go round', 'one finger'],
  ['Slide', 'two fingers'],
  ['Nearer', 'pinch'],
];

export class Workbench {
  readonly element: HTMLElement;
  readonly viewport: Viewport;
  /** The light of the scene: see `lighting/card.ts`. */
  readonly light: LightCard;
  readonly side: Tabs;
  readonly bottom: Tabs;
  private readonly middle: Tabs;
  private readonly codes = new Map<string, CodeEditor>();
  /** What is only looked at, and how to let go of it. */
  private readonly looks = new Map<string, () => void>();
  private readonly tree;
  private readonly context: ControlContext;
  private readonly files: FileTree;
  private readonly left: Tabs;
  /** The tabs of each side as they are for a game the editor can show. */
  private readonly whole: { readonly [side in 'left' | 'side' | 'bottom']: readonly Tab[] };
  private readonly drops: (() => void)[] = [];
  private readonly timeline;
  private readonly materials;
  private readonly moves;
  private readonly screens;
  private readonly animation;
  readonly shop: Workshop;
  private readonly middleElement: HTMLElement;
  private readonly undoButtons: {
    readonly undo: HTMLButtonElement;
    readonly redo: HTMLButtonElement;
  };
  private copied: {
    readonly entities: Record<string, EntityData>;
    readonly roots: string[];
  } | null = null;

  constructor(
    readonly session: Session,
    private readonly parts: WorkbenchParts,
    private readonly kept: Kept,
  ) {
    this.light = new LightCard(session, () =>
      this.viewport?.view === undefined || this.viewport.scene === undefined
        ? null
        : { view: this.viewport.view, play: this.viewport.scene.play },
    );
    const context: ControlContext = (this.context = {
      session,
      light: this.light.element,
      importFile: async (kind) =>
        (await bringIn(session, await chooseFiles(kind, kind === 'model')))[0] ?? null,
      takePicture: async () => {
        const picture = await this.viewport.picture(960, 540).catch(() => null);
        if (picture === null) return null;
        const [, place] = session.place;
        const name = session.project.scenes[place]?.name ?? 'picture';
        return session.addAsset(`${idFrom(name, {})}.webp`, picture, 'image');
      },
      partNames: async (file) => {
        const about = await this.viewport.aboutModel(file);
        return typeof about === 'string' ? [] : about.names;
      },
      openMaterial: (id) => {
        this.bottom.show('materials');
        this.materials.choose(id);
      },
    });
    this.viewport = new Viewport(session, {
      menu: (x, y, at) => this.sceneMenu({ x, y }, at),
      dropped: (data, at) => this.dropped(data, at),
      handed: () => this.redrawTools(),
    });
    this.tree = sceneTree(session, {
      add: (from) => this.addMenu(under(from)),
      focus: (ids) => this.viewport.focusOn(ids),
      scenes: (from) => openMenu(under(from), this.sceneEntries()),
      sceneEntries: () => this.sceneEntries(),
      clipboard: () => this.entries('Cut', 'Copy', 'Paste'),
      group: () => this.group(),
      ungroup: () => this.ungroup(),
    });
    this.side = makeTabs('Details', [
      {
        id: 'object',
        label: 'Object',
        icon: 'shape',
        body: inspector(session, context, (path, line) => this.openScript(path, line)),
      },
      { id: 'world', label: 'World', icon: 'globe', body: worldPanel(session, context) },
      { id: 'screen', label: 'Screen', icon: 'monitor', body: screenPanel(session, context) },
      ...parts.side,
    ]);
    const fileCalls: FileCalls = {
      text: (path) => this.openScript(path),
      look: (path) => this.openLook(path),
      place: (place) => {
        session.open(place);
        this.middle.show('scene');
      },
      put: (entity) => void this.viewport.add(entity),
      panel: (part, id) => {
        this.bottom.show(
          {
            timelines: 'timeline',
            moves: 'moves',
            screens: 'screens',
            materials: 'materials',
            animations: 'animation',
          }[part],
        );
        if (part === 'materials') this.materials.choose(id);
        if (part === 'animations') this.animation.choose(id);
        if (part === 'screens') this.screens.choose(id);
      },
      custom: (why) => void makeProgram(session, why),
      export: (path, as) => void this.exportModel(path, as),
      model: (path) => void this.openModel(path),
      newModel: () => void this.openModel(null),
    };
    const files = filesPanel(session, fileCalls, () => openMaking(this.shop));
    this.files = fileTree(session, {
      ...fileCalls,
      entries: files.entries,
      add: (from) => openMenu(under(from), files.entries()),
      current: () => {
        const current = this.middle?.current ?? 'scene';
        return current === 'scene' ? null : current;
      },
    });
    const said = consolePanel(
      session,
      () => this.viewport.player?.play?.variables ?? null,
      (name, value) => this.viewport.player?.play?.setVariable(name, value),
    );
    this.timeline = timelinePanel(session, context, {
      show: (id, at) => this.viewport.showMoment(id, at),
    });
    this.shop = new Workshop(session, (path) => this.putFile(path));
    this.materials = materialsPanel(session, context);
    this.moves = movesPanel(session, context, { show: (shown) => this.viewport.showMove(shown) });
    this.screens = screensPanel(session, context, {
      show: (id, picked) => this.viewport.showScreen(id, picked),
      seeAt: (size) => {
        this.viewport.seenAs = size === null ? null : frameOf(size);
        this.redrawTools();
      },
      seenAt: () => sizeOf(this.viewport.seenAs),
    });
    this.viewport.screens.calls = { pick: (at) => this.screens.pick(at) };
    this.animation = animationPanel(session, {
      show: (pose) => this.viewport.showPose(pose),
      bones: (picked, calls) => {
        const { bones } = this.viewport;
        bones.picked = picked;
        bones.calls = calls ?? {
          seen: () => null,
          pick: () => undefined,
          drag: () => undefined,
          drags: () => false,
        };
      },
      focus: (id) => this.viewport.focusOn([id]),
      rig: (id, path) => this.rig(id, path),
      paint: (id, path) => this.paint(id, path),
      shapes: (id) => {
        const file = session.entities[id]?.components?.['model']?.['file'];
        return typeof file === 'string' ? this.viewport.view.models.morphNamesOf(file) : [];
      },
      clips: () => {
        const { models } = this.viewport.view;
        return Object.entries(session.project.assets)
          .filter(([path, one]) => {
            const human = models.humanOf(path);
            return one.kind === 'model' && human !== null && 'rig' in human;
          })
          .flatMap(([path]) => models.clipsOf(path).map((clip) => ({ path, clip })));
      },
      animate: askMotion,
      fromClip: (path, clip, name) => {
        const { models } = this.viewport.view;
        const human = models.humanOf(path);
        const found = models.clipOf(path, clip);
        return human === null || !('rig' in human) || found === null
          ? null
          : animationOfClip(human, found, name);
      },
      joints: (id) => {
        const thing = this.viewport.scene?.play.find(id);
        return thing === undefined ? null : this.viewport.view.people.jointsOf(thing);
      },
      human: (path) => {
        const one = this.viewport.view.models.humanOf(path);
        return one === null ? null : 'rig' in one;
      },
    });
    const collapse = h(
      'button',
      {
        class: 'tool fold',
        title: 'Fold this panel away',
        on: { click: () => this.setLow(!kept.low) },
      },
      icon('down', 14),
    );
    this.bottom = makeTabs(
      'Files and more',
      [
        { id: 'files', label: 'Assets', icon: 'boxes', body: files.element, tools: files.tools },
        {
          id: 'materials',
          label: 'Materials',
          icon: 'palette',
          body: this.materials.element,
          tools: this.materials.tools,
        },
        {
          id: 'timeline',
          label: 'Timeline',
          icon: 'animation',
          body: this.timeline.element,
          tools: this.timeline.tools,
        },
        {
          id: 'moves',
          label: 'Moves',
          icon: 'zap',
          body: this.moves.element,
          tools: this.moves.tools,
        },
        {
          id: 'screens',
          label: 'Screens',
          icon: 'monitor',
          body: this.screens.element,
          tools: this.screens.tools,
        },
        {
          id: 'animation',
          label: 'Animation',
          icon: 'body',
          body: this.animation.element,
          tools: this.animation.tools,
        },
        {
          id: 'console',
          label: 'Console',
          icon: 'terminal',
          body: said.element,
          tools: said.tools,
        },
        {
          id: 'problems',
          label: 'Problems',
          icon: 'warning',
          body: problemsPanel(session, (path, line) => this.openScript(path, line)),
        },
      ],
      collapse,
      (id) => {
        this.setLow(false);
        if (id !== 'timeline') this.timeline.leave();
        this.moves.leave();
        if (id !== 'moves') this.moves.leave();
        if (id === 'screens') this.screens.enter();
        else this.screens.leave();
        if (id === 'animation') this.animation.enter();
        else this.animation.leave();
        if (id === 'console') this.bottom.count('console', 0);
      },
    );
    const stage = h(
      'div',
      { class: 'stage-frame' },
      this.viewport.element,
      this.overScene(),
      this.overProgram(),
    );
    this.middle = makeTabs(
      'Open files',
      [
        {
          id: 'scene',
          label: 'Scene',
          icon: 'layers',
          body: stage,
          menu: () => this.sceneEntries(),
        },
      ],
      null,
      () => {
        this.viewport.element.dispatchEvent(new Event('shown'));
        this.files.redraw();
      },
    );
    this.middle.body.classList.add('is-still');

    const undo = h(
      'button',
      { class: 'tool', title: 'Undo', on: { click: () => session.undo() } },
      icon('undo'),
    );
    const redo = h(
      'button',
      { class: 'tool', title: 'Redo', on: { click: () => session.redo() } },
      icon('redo'),
    );
    this.undoButtons = { undo, redo };

    const bottom = h(
      'section',
      { class: 'bottom', attrs: { 'aria-label': 'Files and more' } },
      this.bottom.element,
      this.bottom.body,
    );
    this.middleElement = h(
      'main',
      { class: 'middle' },
      this.middle.element,
      this.middle.body,
      bottom,
    );
    /* A press on a file opens it in the middle, where the scene may be in front of it. */
    this.left = makeTabs('Project', [
      { id: 'scene', label: 'Scene', icon: 'layers', body: this.tree.element },
      { id: 'files', label: 'Files', icon: 'folder', body: this.files.element },
    ]);
    const left = h(
      'aside',
      { class: 'side is-left', attrs: { 'aria-label': 'Project' } },
      this.left.element,
      this.left.body,
    );
    const right = h(
      'aside',
      { class: 'side is-right', attrs: { 'aria-label': 'Details' } },
      this.side.element,
      this.side.body,
    );
    const work = h('div', { class: 'work' }, left, this.middleElement, right);
    const keep = (name: 'left' | 'right' | 'bottom') => (size: number) => {
      kept[name] = size;
      void session.library.keep('window', kept);
    };
    left.append(sash('left', work, 180, 460, kept.left, keep('left')));
    right.append(sash('right', work, 270, 560, kept.right, keep('right')));
    bottom.append(sash('bottom', this.middleElement, 120, 560, kept.bottom, keep('bottom')));
    this.element = h('div', { class: 'studio' }, this.bar(), work, this.places());
    this.whole = { left: this.left.tabs, side: this.side.tabs, bottom: this.bottom.tabs };
    this.suit();
    this.goTo('view');
    this.setLow(kept.low);
    this.follow();
  }

  /**
   * On a narrow window there is room for the view and one thing more, and this row says which. The same panels are
   * there as on a wide one, where the row is hidden.
   */
  private places(): HTMLElement {
    const go = (place: Place, face: Parameters<typeof icon>[0], label: string): HTMLElement =>
      h(
        'button',
        { class: 'place', data: { place }, on: { click: () => this.goTo(place) } },
        icon(face, 17),
        label,
      );
    return h(
      'nav',
      { class: 'places', attrs: { 'aria-label': 'Panels' } },
      go('view', 'eye', 'View'),
      go('things', 'layers', 'Things'),
      go('details', 'shape', 'Details'),
      go('agent', 'agent', 'Agent'),
      go('files', 'folder', 'Files'),
    );
  }

  private goTo(place: Place): void {
    if (place === 'agent') this.side.show('agent');
    else if (place === 'details' && this.side.current === 'agent') this.side.show('object');
    if (place === 'files') this.setLow(false);
    this.element.dataset['place'] = place;
    for (const one of this.element.querySelectorAll<HTMLElement>('.place'))
      one.setAttribute('aria-pressed', String(one.dataset['place'] === place));
  }

  static async keptWindow(session: Session): Promise<Kept> {
    return {
      left: 248,
      right: 322,
      bottom: 236,
      low: innerHeight < 700,
      ...(await session.library.recall<Partial<Kept>>('window')),
    };
  }

  // ---------------------------------------------------------------- the bar

  private bar(): HTMLElement {
    const { session } = this;
    const name = h('span', null, session.project.game.name);
    const project: HTMLButtonElement = h(
      'button',
      {
        class: 'project-name',
        title: 'The project',
        on: { click: () => openMenu(under(project), this.projectEntries()) },
      },
      name,
      icon('down', 14),
    );
    giveMenu(project, () => this.projectEntries());
    const saved = h(
      'button',
      {
        class: 'saved',
        title: `Everything is kept as you work. Press to save now (${keysSaid('Mod S')})`,
        attrs: { 'aria-live': 'polite' },
        on: { click: () => this.saveNow() },
      },
      'Saved',
    );
    this.drops.push(
      session.on('change', () => {
        name.textContent = session.project.game.name;
        this.drawUndo();
      }),
      session.on('saved', (state) => {
        saved.classList.toggle('is-failed', state === 'failed');
        saved.textContent =
          state === 'saving'
            ? 'Saving'
            : state === 'failed'
              ? 'Not saved'
              : session.folder === null
                ? 'Saved'
                : `Saved to ${session.folder.folder.name}`;
      }),
    );
    const play = h('button', { class: 'button is-main play' });
    const two = h(
      'button',
      {
        class: 'button',
        title: 'Two of you on this computer, side by side, as if over a network',
        on: { click: () => void this.togglePlay(true) },
      },
      icon('people', 15),
      'Play as two',
    );
    const LINES = [
      { label: 'A line that is perfect', line: { delay: 0, jitter: 0, loss: 0 } },
      { label: 'The same country: 25 ms', line: { delay: 25, jitter: 8, loss: 0.01 } },
      { label: 'Another continent: 90 ms', line: { delay: 90, jitter: 25, loss: 0.03 } },
      { label: 'A bad one: 140 ms, losing a tenth', line: { delay: 140, jitter: 60, loss: 0.1 } },
    ];
    const wire: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        title: 'How far apart the two are',
        on: {
          click: () =>
            openMenu(
              under(wire),
              LINES.map(({ label, line }) => ({
                label,
                checked: this.viewport.rooms.line.delay === line.delay,
                act: () => {
                  this.viewport.rooms.line = line;
                  drawPlay();
                },
              })),
            ),
        },
      },
      '',
    );
    const pause = h('button', {
      class: 'tool',
      on: { click: () => this.viewport.pause(session.playing === 'playing') },
    });
    const step = h(
      'button',
      {
        class: 'tool',
        title: 'One step, a sixtieth of a second',
        on: { click: () => this.viewport.player?.stepOnce() },
      },
      icon('step'),
    );
    const again = h(
      'button',
      {
        class: 'tool',
        title: 'From the start',
        on: { click: () => this.viewport.player?.restart() },
      },
      icon('refresh', 15),
    );
    const shoot = h(
      'button',
      {
        class: 'tool',
        title: 'Keep a picture of this moment, for a store or a page',
        on: { click: () => void this.keepShot() },
      },
      icon('camera', 15),
    );
    const recording = h(
      'button',
      {
        class: 'tool',
        title: 'Record a clip of it as it plays, sound and all',
        attrs: { 'aria-pressed': 'false' },
        on: { click: () => void this.toggleRecording(recording) },
      },
      icon('record', 15),
    );
    this.stopRecording = () => void this.toggleRecording(recording, true);
    const drawPlay = (): void => {
      const { playing } = session;
      fill(
        play,
        icon(playing === 'stopped' ? 'play' : 'stop', 14),
        playing === 'stopped' ? 'Play' : 'Stop',
      );
      play.title =
        playing === 'stopped'
          ? `Play this scene (${keysSaid('Mod P')})`
          : `Back to the editor (${keysSaid('Mod P')})`;
      fill(pause, icon(playing === 'paused' ? 'play' : 'pause', 15));
      pause.title = playing === 'paused' ? 'Go on' : 'Hold it still';
      pause.hidden = playing === 'stopped';
      step.hidden = playing !== 'paused';
      const asTwo = this.viewport.second !== null;
      two.hidden = playing !== 'stopped' || onlineOf(session.project.game) === null;
      wire.hidden = playing === 'stopped' || !asTwo;
      wire.textContent = `Line: ${this.viewport.rooms.line.delay} ms`;
      /* Two games that keep each other's time are not held still, and neither is stepped. */
      if (asTwo) pause.hidden = step.hidden = true;
      again.hidden = playing === 'stopped';
      shoot.hidden = playing === 'stopped';
      recording.hidden = playing === 'stopped';
      /* A recording ends with the game it is of. */
      if (playing === 'stopped') this.stopRecording();
      this.element?.classList.toggle('is-playing', playing !== 'stopped');
    };
    play.addEventListener('click', () => void this.togglePlay());
    this.starts = (starting) => {
      play.disabled = starting;
      if (starting) fill(play, h('span', { class: 'busy' }), 'Starting');
      else drawPlay();
    };
    this.drops.push(session.on('play', drawPlay), session.on('change', drawPlay));
    drawPlay();
    return h(
      'header',
      { class: 'bar' },
      h(
        'div',
        null,
        h(
          'button',
          { class: 'mark-button', title: 'All projects', on: { click: () => this.parts.home() } },
          mark(),
        ),
        project,
        this.menuBar(),
        this.undoButtons.undo,
        this.undoButtons.redo,
        saved,
      ),
      h('div', null, again, play, two, pause, step, shoot, recording, wire),
      h(
        'div',
        null,
        this.parts.bar,
        h(
          'button',
          { class: 'button', title: 'Deliver', on: { click: () => this.parts.deliver() } },
          icon('rocket', 15),
          h('span', { class: 'label-long' }, 'Deliver'),
        ),
      ),
    );
  }

  /** What is done to the project, what is seen of it, and what helps: the commands, where they can be found. */
  private menuBar(): HTMLElement {
    let open: { readonly button: HTMLElement; readonly pop: Popover } | null = null;
    const buttons = (
      [
        ['edit', 'Edit'],
        ['view', 'View'],
        ['help', 'Help'],
      ] as const
    ).map(([menu, label]) => {
      const show = (): void => {
        if (open?.button === button && open.pop.element.isConnected) return;
        open?.pop.close();
        open = { button, pop: openMenu(under(button), menuOf(this.commands(), menu), false) };
      };
      const button: HTMLButtonElement = h(
        'button',
        {
          class: 'bar-menu',
          attrs: { 'aria-haspopup': 'menu' },
          on: {
            click: show,
            /* With one of them open, the next one opens by going to it. */
            pointerenter: () => open?.pop.element.isConnected === true && show(),
          },
        },
        label,
      );
      return button;
    });
    return h('div', { class: 'bar-menus', role: 'menubar' }, buttons);
  }

  /** Commands by name, as a menu says them. */
  private entries(...names: readonly string[]): MenuItem[] {
    const all = this.commands();
    return names.flatMap((name) => {
      const one = all.find((each) => each.name === name);
      return one === undefined ? [] : [entryOf(one)];
    });
  }

  /** What the right button offers where nothing nearer has a menu of its own. */
  anywhere(): MenuEntry[] {
    if (this.session.playing !== 'stopped') return this.entries(PLAY);
    return [
      ...this.entries('Undo', 'Redo'),
      'line',
      ...this.entries(PLAY, 'Save now'),
      'line',
      ...this.entries(FIND, KEYS),
    ];
  }

  /** Save at once, and say where: a person with an account may take it for granted that it is there. */
  private saveNow(): void {
    const { session } = this;
    void session.save().then((kept) => {
      if (!kept) {
        tell('It could not be saved. The console says why.', 'bad');
        return;
      }
      const folder = session.folder?.folder.name;
      const there = folder === undefined ? 'in this browser' : `in the folder ${folder}`;
      const follows = session.stored.cloud ? ', and on your account in a moment' : '';
      tell(`Saved ${there}${follows}.`, 'good');
    });
  }

  private drawUndo(): void {
    const { undo, redo } = this.undoButtons;
    const { doc } = this.session;
    undo.disabled = doc.undoLabel === null;
    redo.disabled = doc.redoLabel === null;
    undo.title =
      doc.undoLabel === null ? 'Nothing to undo' : `Undo: ${doc.undoLabel} (${keysSaid('Mod Z')})`;
    redo.title =
      doc.redoLabel === null
        ? 'Nothing to redo'
        : `Redo: ${doc.redoLabel} (${keysSaid('Mod Shift Z')})`;
  }

  private overScene(): HTMLElement {
    const { viewport } = this;
    const tools = h('div', {
      class: 'tool-set',
      role: 'toolbar',
      attrs: { 'aria-label': 'Tools' },
    });
    const more = h('div', {
      class: 'tool-set',
      role: 'toolbar',
      attrs: { 'aria-label': 'How it is shown' },
    });
    const draw = (): void => {
      const { handles } = viewport;
      if (handles === undefined) return;
      const tool = (id: Tool, face: Parameters<typeof icon>[0], title: string): HTMLElement =>
        h(
          'button',
          {
            class: 'tool',
            title,
            attrs: { 'aria-pressed': String(!viewport.hand && handles.tool === id) },
            on: { click: () => this.takeTool(id) },
          },
          icon(face),
        );
      const snap: HTMLButtonElement = h(
        'button',
        {
          class: 'tool',
          title: `Snap to steps (hold ${keysSaid('Mod')} for the other way). Right click to choose them`,
          attrs: { 'aria-pressed': String(handles.snap.on) },
          on: {
            click: () => ((handles.snap.on = !handles.snap.on), draw()),
          },
        },
        icon('grid'),
      );
      giveMenu(snap, () => snapEntries());
      const snapEntries = (): MenuEntry[] => [
        { heading: 'Move by' },
        ...[0.1, 0.25, 0.5, 1, 2].map((size): MenuEntry => ({
          label: `${size} m`,
          checked: handles.snap.move === size,
          act: () => ((handles.snap.move = size), (handles.snap.on = true), draw()),
        })),
        { heading: 'Turn by' },
        ...[5, 15, 45, 90].map((size): MenuEntry => ({
          label: `${size}°`,
          checked: handles.snap.turn === size,
          act: () => ((handles.snap.turn = size), (handles.snap.on = true), draw()),
        })),
      ];
      const add: HTMLButtonElement = h(
        'button',
        {
          class: 'tool text-tool',
          title: `Add something (${keysSaid('Shift A')})`,
          on: { click: () => this.addMenu(under(add)) },
        },
        icon('add'),
        'Add',
      );
      fill(
        tools,
        add,
        tool('select', 'select', 'Select (Q)'),
        tool('move', 'move', 'Move (W)'),
        tool('turn', 'rotate', 'Turn (E)'),
        tool('size', 'scale', 'Size (R)'),
        h(
          'button',
          {
            class: 'tool',
            title: 'Slide the view by dragging it (H, or hold the space bar)',
            attrs: { 'aria-pressed': String(viewport.hand) },
            on: { click: () => viewport.setHand(!viewport.hand) },
          },
          icon('hand'),
        ),
        h(
          'button',
          {
            class: 'tool',
            title:
              handles.space === 'world'
                ? 'Handles follow the world (X)'
                : 'Handles follow the thing itself (X)',
            attrs: { 'aria-pressed': String(handles.space === 'local') },
            on: {
              click: () => (
                (handles.space = handles.space === 'world' ? 'local' : 'world'),
                draw()
              ),
            },
          },
          icon('axis'),
        ),
        snap,
      );
      const look: HTMLButtonElement = h(
        'button',
        {
          class: 'tool',
          title: 'Look from',
          on: {
            click: () =>
              openMenu(under(look), [
                {
                  label: 'From the game’s camera',
                  icon: 'camera',
                  act: () => this.lookFromCamera(),
                },
                {
                  label: 'Put a camera here',
                  icon: 'add',
                  act: () =>
                    viewport.addExactly({
                      name: 'Camera',
                      rotation: viewport.eye.degrees,
                      position: viewport.eye.position.map(
                        (one) => Math.round(one * 100) / 100,
                      ) as Triple,
                      components: { camera: { kind: 'still', priority: 1 } },
                    }),
                },
                'line',
                ...this.entries(...LOOKING),
              ]),
          },
        },
        icon('camera'),
      );
      const framed = viewport.seenAs;
      const pick = (frame: Frame | null): MenuEntry => ({
        label: frame?.label ?? 'Fills the view',
        ...(frame === null || !frame.device ? {} : { hint: `${frame.width} × ${frame.height}` }),
        checked: framed?.id === frame?.id,
        act: () => {
          viewport.seenAs = frame;
          draw();
        },
      });
      const screens: HTMLButtonElement = h(
        'button',
        {
          class: 'tool',
          title:
            framed === null
              ? 'Seen as on a phone, a tablet or a shape'
              : `Seen as: ${framed.label}`,
          attrs: { 'aria-pressed': String(framed !== null), 'aria-haspopup': 'menu' },
          on: {
            click: () =>
              openMenu(under(screens), [
                pick(null),
                'line',
                { heading: 'A shape' },
                ...FRAMES.filter((one) => !one.device).map(pick),
                'line',
                { heading: 'A device, at its size' },
                ...FRAMES.filter((one) => one.device).map(pick),
              ]),
          },
        },
        icon('screens'),
      );
      fill(
        more,
        h(
          'button',
          {
            class: 'tool',
            title: 'Grid, marks and links (G)',
            attrs: { 'aria-pressed': String(viewport.helpers) },
            on: { click: () => ((viewport.helpers = !viewport.helpers), draw()) },
          },
          icon('eye'),
        ),
        look,
        screens,
        h(
          'button',
          {
            class: 'tool',
            title: 'Fill the screen',
            on: { click: () => void viewport.element.parentElement?.requestFullscreen() },
          },
          icon('whole'),
        ),
      );
    };
    this.redrawTools = draw;
    const moving = h(
      'div',
      { class: 'tool-set is-tall', role: 'toolbar', attrs: { 'aria-label': 'Moving the view' } },
      (
        [
          ['nearer', 'Nearer (or turn the wheel)', () => viewport.eye.zoom(-240)],
          ['further', 'Further (or turn the wheel)', () => viewport.eye.zoom(240)],
          ['frame', 'See everything (Home)', () => viewport.seeAll()],
          ['help', 'How to move around', () => this.sayMoving()],
        ] as const
      ).map(([face, title, act]) =>
        h('button', { class: 'tool', title, on: { click: act } }, icon(face)),
      ),
    );
    const over = h(
      'div',
      { class: 'over' },
      h('div', null, tools),
      h('div', { class: 'over-right' }, more, viewport.compass.element, moving),
      this.moving,
      this.asking,
    );
    this.session.on('code', () => this.askAboutCode());
    this.askAboutCode();
    return giveMenu(over, () => [...menuOf(this.commands(), 'view')]);
  }

  private takeTool(id: Tool): void {
    this.viewport.handles.tool = id;
    this.viewport.setHand(false);
  }

  /** How the view is moved, over the bottom of it: until somebody has read it, and when they ask again. */
  private readonly moving = h('div', { class: 'view-hint', role: 'note', hidden: true });

  private sayMoving(): void {
    const { moving } = this;
    if (!moving.hidden) return this.hideMoving();
    const touch = matchMedia('(pointer: coarse)').matches;
    fill(
      moving,
      (touch ? FINGERS : HANDS).map(([what, how]) => h('span', null, h('b', null, what), ' ', how)),
      h(
        'button',
        { class: 'tool', title: 'Got it', on: { click: () => this.hideMoving() } },
        icon('close', 14),
      ),
    );
    moving.hidden = false;
  }

  private hideMoving(): void {
    this.moving.hidden = true;
    void this.session.library.keep('knows-moving', true);
  }

  /** Over the scene while the game has code from somewhere else, which is a program and not a picture. */
  private readonly asking = h('div', { class: 'code-ask', role: 'alert', hidden: true });

  private askAboutCode(): void {
    const { asking, session } = this;
    const { waiting } = session.code;
    if (asking.hidden === !waiting) return;
    asking.hidden = !waiting;
    if (!waiting) return;
    const start = mainOf(session.project.code) ?? 'code/main.ts';
    fill(
      asking,
      h('strong', null, 'This game has code of its own'),
      h(
        'p',
        null,
        'It is a program, and can do here whatever you can: read your other projects and the keys you gave an agent. Run it if you trust whoever made it.',
      ),
      h(
        'div',
        { class: 'code-ask-ways' },
        h(
          'button',
          { class: 'button is-main', on: { click: () => void this.letRun() } },
          'Run its code',
        ),
        h(
          'button',
          { class: 'button', on: { click: () => this.openScript(start) } },
          'Read it first',
        ),
      ),
    );
  }

  private redrawTools: () => void = () => undefined;

  private lookFromCamera(): void {
    const { entities } = this.session;
    const camera = Object.entries(entities).find(
      ([, one]) => one.components?.['camera'] !== undefined,
    );
    const thing = camera === undefined ? undefined : this.viewport.scene.play.find(camera[0]);
    if (thing === undefined)
      return tell('This scene has no camera. Add one, or the game chooses a place by itself.');
    this.viewport.eye.standAt([thing.x, thing.y, thing.z], camera?.[1].rotation ?? [0, 0, 0]);
  }

  // ---------------------------------------------------------------- menus

  private projectEntries(): MenuEntry[] {
    const { session } = this;
    const { folder } = session;
    return [
      ...this.entries('Save now'),
      'line',
      {
        label: 'Game settings…',
        icon: 'settings',
        act: () =>
          openSettings(session, {
            session,
            importFile: async (kind) =>
              (await bringIn(session, await chooseFiles(kind)))[0] ?? null,
          }),
      },
      {
        label: 'Files as text…',
        icon: 'braces',
        hint: 'Open a scene or the game as the JSON it is',
        act: () => this.openTextMenu(),
      },
      'line',
      folder === null
        ? {
            label: 'Work in a folder…',
            icon: 'folderOpen',
            hint: canOpenFolders()
              ? 'The same files in your own editor, kept in step both ways'
              : 'This browser cannot open folders. Chrome and Edge can',
            disabled: !canOpenFolders(),
            act: () => void this.linkFolder(),
          }
        : {
            label: `Stop following ${folder.folder.name}`,
            icon: 'folder',
            act: () => session.unlink(),
          },
      { label: 'Deliver and download…', icon: 'rocket', act: () => this.parts.deliver() },
      ...this.parts.entries(),
      'line',
      { label: 'All projects…', icon: 'folderOpen', act: () => this.parts.home() },
    ];
  }

  private async linkFolder(): Promise<void> {
    const folder = await pickFolder();
    if (folder === null) return;
    let mine = true;
    try {
      await folder.getFileHandle('game.json');
      const way = await chooseOne(
        'There is a game in that folder',
        'Both cannot be kept. Take the one in the folder, which can be undone here, or write this one over it, which cannot be undone there.',
        [
          { id: 'theirs', label: 'Take the one in the folder' },
          { id: 'mine', label: 'Write this one over it', danger: true },
        ],
      );
      if (way === null) return;
      mine = way === 'mine';
    } catch {
      /* An empty folder: this project goes in it. */
    }
    await this.session.link(folder, mine);
    tell(`In step with ${folder.name}. Open that folder in your own editor.`, 'good');
  }

  private openTextMenu(): void {
    const { project } = this.session;
    const files = [
      'game.json',
      ...Object.keys(project.scenes).map((id) => `scenes/${id}.json`),
      ...Object.keys(project.prefabs).map((id) => `prefabs/${id}.json`),
      ...Object.keys(project.timelines).map((id) => `timelines/${id}.json`),
      ...Object.keys(project.moves).map((id) => `moves/${id}.json`),
      ...Object.keys(project.screens).map((id) => `screens/${id}.json`),
      ...Object.keys(project.materials).map((id) => `materials/${id}.json`),
    ];
    openMenu(
      { x: 46, y: 46 },
      files.map((path) => ({ label: path, icon: 'braces', act: () => this.openScript(path) })),
      true,
    );
  }

  private sceneEntries(): MenuEntry[] {
    const { session } = this;
    const { project, place } = session;
    const [kind, id] = place;
    const one = project[kind][id];
    return [
      { heading: 'Scenes' },
      ...Object.entries(project.scenes).map(([key, scene]): MenuEntry => ({
        label: scene.name,
        hint: key === project.game.start ? 'The game starts here' : undefined,
        checked: kind === 'scenes' && key === id,
        act: () => session.open(['scenes', key]),
      })),
      ...(Object.keys(project.prefabs).length === 0
        ? []
        : [
            { heading: 'Prefabs' },
            ...Object.entries(project.prefabs).map(([key, prefab]): MenuEntry => ({
              label: prefab.name,
              checked: kind === 'prefabs' && key === id,
              act: () => session.open(['prefabs', key]),
            })),
          ]),
      'line',
      {
        label: 'New scene…',
        icon: 'add',
        act: () =>
          void askName('New scene', 'Name', 'Level 2').then((name) => {
            if (name === null) return;
            const added = addScene(project, {
              ...(createProject(name).scenes['main'] as SceneData),
              name,
            });
            session.change(added);
            session.open(['scenes', added.id]);
          }),
      },
      ...(kind !== 'scenes' || one === undefined
        ? []
        : ([
            {
              label: 'Duplicate this one',
              icon: 'copy',
              act: () => {
                const made = idFrom(one.name, project.scenes);
                session.change({
                  label: `Duplicate ${one.name}`,
                  edits: [
                    {
                      set: ['scenes', made],
                      to: { ...structuredClone(project.scenes[id]), name: `${one.name} 2` },
                    },
                  ],
                });
                session.open(['scenes', made]);
              },
            },
            {
              label: 'Rename…',
              icon: 'text',
              act: () =>
                void askName('Rename the scene', 'Name', one.name, 'Rename').then(
                  (name) =>
                    name !== null &&
                    session.change({
                      label: `Rename ${one.name}`,
                      edits: [{ set: ['scenes', id, 'name'], to: name }],
                    }),
                ),
            },
            {
              label: 'Start the game here',
              icon: 'flag',
              disabled: project.game.start === id,
              act: () =>
                session.change({
                  label: `Start in ${one.name}`,
                  edits: [{ set: ['game', 'start'], to: id }],
                }),
            },
            {
              label: 'Delete',
              icon: 'delete',
              danger: true,
              disabled: Object.keys(project.scenes).length < 2 || project.game.start === id,
              hint:
                project.game.start === id
                  ? 'The game starts here, so start it elsewhere first'
                  : undefined,
              act: () =>
                session.change({
                  label: `Delete ${one.name}`,
                  edits: [{ remove: ['scenes', id] }],
                }),
            },
          ] satisfies MenuEntry[])),
    ];
  }

  /** Put something in the hand of whoever is picked, or of the player where nobody is. */
  private give(one: Maker): void {
    const { session } = this;
    const all = session.entities;
    const holds = (id: string | undefined): boolean =>
      all[id ?? '']?.components?.['person'] !== undefined ||
      all[id ?? '']?.components?.['model'] !== undefined;
    const bodies = Object.keys(all).filter(holds);
    const by =
      session.selection.find(holds) ??
      bodies.find((id) => all[id]?.tags?.includes('player')) ??
      (bodies.length === 1 ? bodies[0] : undefined);
    if (by === undefined)
      return tell(
        bodies.length === 0
          ? 'There is nobody to hold it. Add a person, or a character of your own, first.'
          : 'Pick who is to have it first.',
      );
    const added = addEntity(session.project, session.place, { ...one.entity(), parent: by });
    const parts = (one.parts?.() ?? []).map((part, i) => ({
      set: [...session.place, 'entities', `${added.id}-${i + 1}`],
      to: { ...part, parent: added.id },
    }));
    session.change({
      label: `Give ${all[by]?.name ?? 'them'} a ${one.label.toLowerCase()}`,
      edits: [...added.edits, ...parts],
    });
    session.select([added.id]);
  }

  addMenu(at: PlaceAt, place?: Triple): void {
    const { session, viewport } = this;
    const prefabs = Object.entries(session.project.prefabs);
    const inScene = session.place[0] === 'scenes';
    openMenu(
      at,
      [
        ...MAKERS.flatMap((group): MenuEntry[] => [
          { heading: group.group },
          ...group.items.map((one): MenuEntry => ({
            label: one.label,
            icon: one.icon,
            hint: one.hint,
            act: () => {
              if (one.worn === true) this.give(one);
              else void viewport.add(one.entity(), place);
            },
          })),
        ]),
        ...(prefabs.length === 0
          ? []
          : [
              { heading: 'Prefabs' },
              ...prefabs.map(([id, one]): MenuEntry => ({
                label: one.name,
                icon: 'boxes',
                act: () =>
                  void viewport.add(
                    { name: one.name, components: { prefab: { prefab: id } } },
                    place,
                  ),
              })),
            ]),
        ...(inScene
          ? [
              { heading: 'On the screen' },
              ...HUD.map((one): MenuEntry => ({
                label: one.label,
                icon: 'monitor',
                hint: one.help,
                act: () => this.addToScreen(one.type, one.label),
              })),
            ]
          : []),
        {
          label: 'Menu or screen…',
          icon: 'monitor',
          hint: 'Drawn by the engine: a menu, a shop, what lies over the game, a sign in it',
          act: () => {
            this.setLow(false);
            this.bottom.show('screens');
            this.screens.create();
          },
        },
        { heading: 'Files' },
        {
          label: 'Model, picture or sound…',
          icon: 'upload',
          act: () => void chooseFiles('any').then((files) => this.takeFiles(files, place)),
        },
        {
          label: 'Script…',
          icon: 'script',
          act: () => void newScript(session).then((path) => path !== null && this.openScript(path)),
        },
        {
          label: 'Code…',
          icon: 'braces',
          hint: 'TypeScript, with the whole engine',
          act: () => void newCode(session).then((path) => path !== null && this.openScript(path)),
        },
        {
          label: 'Shader…',
          icon: 'shader',
          hint: 'What something is made of, over the whole screen, or a sky',
          act: () => void newShader(session).then((path) => path !== null && this.openScript(path)),
        },
        {
          label: 'Model…',
          icon: 'model',
          hint: 'Made here, out of shapes, cuts and surfaces',
          act: () => void this.openModel(null),
        },
        {
          label: 'Library from npm…',
          icon: 'boxes',
          hint: 'Anything a browser can run, for your code',
          act: () => void openLibraries(session),
        },
      ],
      true,
    );
  }

  private addToScreen(type: string, label: string): void {
    const { session } = this;
    const id = session.place[1];
    const hud = session.project.scenes[id]?.hud ?? {};
    session.change({
      label: `Add ${label}`,
      edits: [{ set: ['scenes', id, 'hud', idFrom(label, hud)], to: { type } }],
    });
    this.side.show('screen');
  }

  private sceneMenu(at: PlaceAt, place: Triple): void {
    const { selection } = this.session;
    openMenu(at, [
      { label: 'Add here…', icon: 'add', act: () => this.addMenu(at, place) },
      ...(selection.length > 0
        ? (['line', ...this.tree.menuFor(selection)] as const)
        : ([
            ...this.entries('Paste', 'Select everything'),
            'line',
            ...this.entries('See everything', ...LOOKING),
            'line',
            ...this.entries(GRID),
          ] as const)),
    ]);
  }

  // ---------------------------------------------------------------- files

  private async takeFiles(files: readonly File[], at?: Triple): Promise<void> {
    if (files.length === 0) return;
    const paths = await this.viewport.doing.during(
      files.length === 1 ? `Taking in ${files[0]?.name}` : `Taking in ${files.length} files`,
      bringIn(this.session, files),
    );
    for (const path of paths) this.putFile(path, at);
  }

  private putFile(path: string, at?: Triple): void {
    const kind = this.session.project.assets[path]?.kind;
    const name = path.replace('assets/', '').replace(/\.[^.]+$/, '');
    if (kind === 'model') {
      const id = this.viewport.add(
        { name, components: { model: { file: path }, body: { shape: 'mesh' } } },
        at,
      );
      void this.fitModel(id, name, path);
    } else if (kind === 'image')
      this.viewport.add({ name, components: { picture: { file: path } } }, at);
    else if (kind === 'sound')
      this.viewport.add({ name, components: { sound: { file: path } } }, at);
    else if (kind === 'capture')
      this.viewport.add({ name, components: { capture: { file: path } } }, at);
  }

  private brought: HTMLElement | null = null;

  /**
   * A model whose numbers cannot be metres is made the size its unit gives it, one that looks the other way is turned, and
   * what it is is said beside it.
   */
  private async fitModel(id: string, name: string, path: string): Promise<void> {
    const about = await this.viewport.aboutModel(path);
    const { session } = this;
    if (session.entities[id]?.components?.['model']?.['file'] !== path) return;
    if (typeof about === 'string') {
      tell(`${name} cannot be shown: ${about}`, 'bad');
      return;
    }
    const facts = await this.viewport.factsOf(path);
    const sized = facts === undefined || !about.visible ? null : sensibleSize(facts.bounds);
    const said = (metres: number): string => `${Number(metres.toPrecision(3))} m`;
    const edits = [];
    if (sized !== null)
      edits.push(
        ...setField(session.place, id, 'model', 'height', Number(sized.height.toPrecision(4)), '')
          .edits,
      );
    if (Math.abs(about.faces) > 20)
      edits.push(
        ...setField(session.place, id, 'model', 'turn', -Math.round(about.faces / 15) * 15, '')
          .edits,
      );
    /* Somebody is walked round and not bumped into by every finger. */
    if (about.human === true)
      edits.push({ remove: [...session.place, 'entities', id, 'components', 'body'] });
    if (edits.length > 0) session.change({ label: `Fit ${name}`, edits });
    this.brought?.remove();
    this.brought = broughtIn(
      session,
      id,
      path,
      about,
      sized === null
        ? null
        : `It was ${said(sized.was)} across, so it ${sized.unit === null ? 'is' : `was taken to be in ${sized.unit} and is`} ${said(sized.now)} now.`,
      {
        focus: (one) => this.viewport.focusOn([one]),
        rig: (one, file) => this.rig(one, file),
        open: (file) => this.openScript(file),
      },
    );
    this.viewport.element.append(this.brought);
    this.viewport.focusOn([id]);
  }

  private dropped(data: DataTransfer, at: Triple): void {
    const ours = data.getData(FILE_DRAG);
    if (ours.startsWith('prefab:')) {
      const id = ours.slice(7);
      this.viewport.add(
        {
          name: this.session.project.prefabs[id]?.name ?? id,
          components: { prefab: { prefab: id } },
        },
        at,
      );
    } else if (ours !== '') this.putFile(ours, at);
    else if (data.files.length > 0) void this.takeFiles([...data.files], at);
  }

  /** A file that was brought in, or one that is more than anybody reads, in a tab of its own. */
  private openLook(path: string): void {
    if (!this.middle.tabs.some((tab) => tab.id === path)) {
      const { session } = this;
      const look = lookAt(path, () => {
        const code = session.project.code[path];
        return Promise.resolve(
          session.assets.get(path) ?? (code === undefined ? null : new Blob([code])),
        );
      });
      const replaced = session.on('replaced', (which) => which === path && void look.draw());
      this.looks.set(path, () => {
        replaced();
        look.dispose();
      });
      this.middle.set([
        ...this.middle.tabs,
        {
          id: path,
          label: path.slice(path.lastIndexOf('/') + 1),
          icon: 'eye',
          body: look.element,
          close: () => {
            this.looks.get(path)?.();
            this.looks.delete(path);
            this.middle.set(this.middle.tabs.filter((tab) => tab.id !== path));
          },
        },
      ]);
    }
    this.middle.show(path);
  }

  /** The models that are worked on, by what their tabs are called, and the one picture they share. */
  private readonly benches = new Map<string, ModelBench>();
  private stage: ModelStage | null = null;

  /** Work on a model by itself: one of the project's, or a new one where none is named. */
  async openModel(path: string | null): Promise<ModelBench | null> {
    let name = path?.replace(/^assets\//, '').replace(/\.[^.]+$/, '') ?? null;
    if (path !== null && this.benches.has(path)) {
      this.middle.show(path);
      return this.benches.get(path) ?? null;
    }
    name ??= await askName('A new model', 'Name', 'model', 'Begin');
    if (name === null) return null;
    const { session } = this;
    const id = path ?? `model:${name}`;
    try {
      const [{ openModel }, { ModelStage }] = await Promise.all([
        import('./modelling/open.ts'),
        import('./modelling/stage.ts'),
      ]);
      const { bench } = await openModel(
        session,
        path,
        name,
        () => (this.stage ??= new ModelStage((text) => tell(text, 'bad'))),
        () => {},
      );
      this.benches.set(id, bench);
      const close = (): void => {
        const shut = (): void => {
          this.benches.delete(id);
          bench.dispose();
          this.middle.set(this.middle.tabs.filter((tab) => tab.id !== id));
        };
        if (!bench.isChanged) return shut();
        void chooseOne(`Close ${name}?`, 'What was changed is not kept yet.', [
          { id: 'keep', label: 'Keep it' },
          { id: 'leave', label: 'Close without', danger: true },
        ]).then(async (way) => {
          if (way === null) return;
          if (way === 'keep') await bench.keep();
          shut();
        });
      };
      this.middle.set([
        ...this.middle.tabs,
        { id, label: name, icon: 'model', body: bench.element, close },
      ]);
      this.middle.show(id);
      return bench;
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
      return null;
    }
  }

  /** For whoever came for a model alone: one of their files, or one begun with nothing. */
  async modelWanted(): Promise<void> {
    const way = await chooseOne(
      'A model',
      'Bring one to change, or begin with nothing and build it.',
      [
        { id: 'file', label: 'Choose a file' },
        { id: 'new', label: 'Begin a new one' },
      ],
    );
    if (way === 'new') return void (await this.openModel(null));
    if (way === null) return;
    const files = await chooseFiles('model', true);
    const before = new Set(Object.keys(this.session.project.assets));
    await bringIn(this.session, files);
    const path = Object.entries(this.session.project.assets).find(
      ([one, { kind }]) => kind === 'model' && !before.has(one),
    )?.[0];
    if (path !== undefined) await this.openModel(path);
  }

  openScript(path: string, line?: number | { readonly from: number }): void {
    if ((this.session.project.code[path]?.length ?? 0) > MOST_WRITTEN) return this.openLook(path);
    let editor = this.codes.get(path);
    if (editor === undefined) {
      const words = codeEditor(this.session, path, {
        open: (file, at) => this.openScript(file, at),
      });
      const made = (editor = isShader(path)
        ? shaderEditor(
            this.session,
            flowEditor(this.session, words),
            () =>
              (this.shade ??= new ShaderPreview(this.session.source, (text) => tell(text, 'bad'))),
            this.context,
            (shader, settings) => this.wear(shader, settings),
          )
        : path.endsWith('.drs')
          ? flowEditor(this.session, words, () => this.viewport.element)
          : words);
      this.codes.set(path, made);
      giveMenu(made.element, () => made.menu());
      const close = (): void => {
        this.codes.get(path)?.dispose();
        this.codes.delete(path);
        this.middle.set(this.middle.tabs.filter((tab) => tab.id !== path));
      };
      this.middle.set([
        ...this.middle.tabs,
        {
          id: path,
          label: path.replace(/^(scripts|code|shaders)\//, ''),
          icon: path.endsWith('.drs') ? 'script' : isShader(path) ? 'shader' : 'braces',
          body: editor.element,
          close,
        },
      ]);
    }
    this.middle.show(path);
    if (line !== undefined) editor.goTo(line);
  }

  /** A model as GLB or `.drft`, with the animations made here that it can do as clips of its own. */
  private async exportModel(path: string, as: 'glb' | 'drft'): Promise<void> {
    const { session } = this;
    const blob = session.assets.get(path);
    if (blob === undefined) return;
    const base = path.replace(/^assets\//, '').replace(/\.[^.]+$/, '');
    tell(`Making ${base}.${as}…`);
    try {
      const { convertModel, siblingsOf } = await import('@driftengine/game/player');
      const beside: Record<string, ArrayBuffer> = {};
      for (const one of siblingsOf(session.project, path)) {
        const file = session.assets.get(one);
        if (file !== undefined) beside[one.split('/').at(-1) ?? one] = await file.arrayBuffer();
      }
      const clips = this.viewport.view.models.clipsMade(session.project, path);
      const [{ readDrft, sourceOf, writeDrft }, { drftToGlb }] = await Promise.all([
        import('@driftengine/drft'),
        import('@driftengine/assets'),
      ]);
      /* One of ours is read as it is, with the clips added to it; any other is converted with them. */
      const read = /\.drft$/i.test(path) ? readDrft(await blob.arrayBuffer()) : null;
      const drft =
        read === null
          ? await convertModel({ name: path, bytes: await blob.arrayBuffer(), beside, clips })
          : writeDrft(sourceOf(read, { clips: [...read.clips, ...clips] }));
      if (as === 'drft') {
        /* With what the thing in the scene does by its scripts, so that it does it in another game too. */
        const [id] = this.session.selection;
        const picked =
          this.pickedModel() === path
            ? session.entities[id ?? '']
            : Object.values(session.entities).find(
                (one) =>
                  one.components?.['model']?.['file'] === path &&
                  behaviourOf(session.project, one, session.scripts.components) !== null,
              );
        const does =
          picked === undefined
            ? null
            : behaviourOf(session.project, picked, session.scripts.components);
        if (does === null) return saveFile(new Blob([drft]), `${base}.drft`);
        const whole = readDrft(drft);
        const data = [
          ...whole.data.filter((one) => one.name !== BEHAVIOUR),
          { name: BEHAVIOUR, values: behaviourText(does) },
        ];
        tell(`With its script: ${Object.keys(does.wears).join(', ')}.`, 'good');
        return saveFile(new Blob([writeDrft(sourceOf(whole, { data }))]), `${base}.drft`);
      }
      const made = drftToGlb(readDrft(drft), { encodePng: storedPng });
      saveFile(new Blob([made.glb.slice()]), `${base}.glb`);
      for (const warning of made.warnings.slice(0, 2)) tell(warning);
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
    }
  }

  /** The file of the model that is picked in the scene, where there is one. */
  private pickedModel(): string | null {
    const [id] = this.session.selection;
    const file = this.session.entities[id ?? '']?.components?.['model']?.['file'];
    return typeof file === 'string' && this.session.project.assets[file] !== undefined
      ? file
      : null;
  }

  /** The rigging under way, where a model is being given a skeleton. */
  private rigging: (() => void) | null = null;

  /** Give a thing's model a skeleton: its marks over it, and a card that binds them. */
  rig(id: string, path: string): void {
    this.rigging?.();
    this.middle.show('scene');
    this.rigging = startRigging(this.session, this.viewport, id, path, () => (this.rigging = null));
  }

  /** Paint how much each bone moves a thing's model: its shares in colour over it, and a card with the brush. */
  paint(id: string, path: string): void {
    this.rigging?.();
    this.middle.show('scene');
    this.rigging = startPainting(
      this.session,
      this.viewport,
      id,
      path,
      () => (this.rigging = null),
    );
  }

  /** The one picture of shaders there is, made when the first of them is opened. */
  private shade: ShaderPreview | null = null;

  /** Put a shader on what is picked, or in the scene: a picture and a sky are a thing that is there and not seen. */
  private wear(shader: CompiledShader, settings: ComponentData): void {
    const { session } = this;
    if (shader.kind === 'surface' && session.selection.length > 0)
      session.change({
        label: `Put ${shader.name} on it`,
        edits: session.selection.map((id) => ({
          set: [...session.place, 'entities', id, 'components', shader.type],
          to: settings,
        })),
      });
    else
      this.viewport.add({
        name: shader.name,
        components: {
          ...(shader.kind === 'surface' ? { shape: { kind: 'sphere' } } : {}),
          [shader.type]: settings,
        },
      });
    this.middle.show('scene');
    this.side.show('object');
    /* It is the last of what the thing is made of, and its settings are what somebody wants next. */
    requestAnimationFrame(() =>
      this.element
        .querySelector(`.card[data-component="${CSS.escape(shader.type)}"]`)
        ?.scrollIntoView({ block: 'nearest' }),
    );
  }

  // ---------------------------------------------------------------- playing

  /** Somebody pressed Play before saying whether the code may run: as how many, or null where nobody did. */
  private playsThen: boolean | null = null;

  private async letRun(): Promise<void> {
    const two = this.playsThen;
    this.playsThen = null;
    await this.session.trust();
    if (two !== null) await this.togglePlay(two);
  }

  /** Whether there is a program to run, which is all there is to play in a custom game. Says what is in the way where not. */
  private async canRun(two: boolean): Promise<boolean> {
    this.starts(true);
    await seen();
    const { waiting, game } = await this.session.compileCode().finally(() => this.starts(false));
    if (waiting) {
      this.playsThen = two;
      this.askAboutCode();
      this.asking.querySelector('button')?.focus();
      return false;
    }
    if (game?.run !== undefined) return true;
    const wrong = this.session.codeProblems.some((one) => one.severity === 'error');
    tell(
      wrong
        ? 'Its code has something wrong with it, so there is nothing to play.'
        : 'Its code has no run, which is what a custom game is played by.',
      'bad',
      wrong
        ? { label: 'See', act: () => this.bottom.show('problems') }
        : {
            label: 'Open its code',
            act: () => this.openScript(mainOf(this.session.project.code) ?? 'code/main.ts'),
          },
    );
    return false;
  }

  /** The button says that a game is starting, from the press until it is seen. */
  private starts: (starting: boolean) => void = () => undefined;

  async togglePlay(two = false): Promise<void> {
    const { session, viewport } = this;
    if (session.playing !== 'stopped') {
      viewport.stop();
      return;
    }
    if (this.codes.get(this.middle.current ?? '')?.isDrawn?.() !== true) this.middle.show('scene');
    this.timeline.leave();
    const scene = session.place[0] === 'scenes' ? session.place[1] : session.project.game.start;
    if (this.custom && !hasRun(session.project)) {
      const main = mainOf(session.project.code) ?? 'code/main.ts';
      tell(`${main} has no run, which is what a custom game is played by.`, 'bad', {
        label: 'Open its code',
        act: () => this.openScript(main),
      });
      return;
    }
    if (this.custom && !(await this.canRun(two))) return;
    if (!this.custom && session.code.game?.run !== undefined)
      tell('Its code has run, which takes the whole page: that is what plays, and not this scene.');
    const wrong = session.problems.filter((one) => one.severity === 'error').length;
    if (wrong > 0)
      tell(
        `${wrong === 1 ? 'One problem' : `${wrong} problems`} in the project. It is played as far as it goes.`,
        'bad',
        { label: 'See', act: () => this.bottom.show('problems') },
      );
    this.starts(true);
    await seen();
    try {
      await (two ? viewport.playTwo(scene) : viewport.play(scene));
    } finally {
      this.starts(false);
    }
    /* Only now is it known whether there are two of them. */
    session.emit('play', session.playing);
  }

  /** The recording under way: how to end it, which answers the clip. */
  private recorded: (() => Promise<Blob | null>) | null = null;
  private stopRecording: () => void = () => undefined;

  /** Begin a clip of the game as it plays, or end the one under way and download it. */
  private async toggleRecording(button: HTMLElement, onlyStop = false): Promise<void> {
    const ending = this.recorded;
    if (ending !== null) {
      this.recorded = null;
      button.setAttribute('aria-pressed', 'false');
      button.classList.remove('is-recording');
      tell('Making the clip…');
      const clip = await ending();
      if (clip === null || clip.size === 0) return tell('The recording came back empty.', 'bad');
      const kind = clip.type.includes('mp4') ? 'mp4' : 'webm';
      saveFile(clip, `${this.session.project.game.name || 'game'} clip.${kind}`);
      return;
    }
    if (onlyStop) return;
    const started = this.viewport.record();
    if (typeof started === 'string') return tell(started, 'bad');
    this.recorded = started;
    button.setAttribute('aria-pressed', 'true');
    button.classList.add('is-recording');
    tell('Recording. Press the button again to stop, and the clip is downloaded.');
  }

  private async keepShot(): Promise<void> {
    const shot = await this.viewport.picture(1920, 1080, 'image/webp');
    if (shot === null) return;
    const { stored } = this.session;
    stored.shots = [...(stored.shots ?? []), shot].slice(-12);
    await this.session.save();
    tell(
      `Kept. ${stored.shots.length} ${stored.shots.length === 1 ? 'picture' : 'pictures'}, under Deliver.`,
      'good',
    );
  }

  // ---------------------------------------------------------------- everything it can do

  private remove(): void {
    const { session } = this;
    if (session.selection.length > 0)
      session.change(removeEntities(session.project, session.place, session.selection));
  }

  private duplicate(): void {
    const { session } = this;
    if (session.selection.length === 0) return;
    const made = duplicateEntities(session.project, session.place, session.selection);
    session.change(made);
    session.select(made.ids);
  }

  private copy(): void {
    if (this.session.selection.length > 0)
      this.copied = copyBranches(this.session.entities, this.session.selection, {});
  }

  private cut(): void {
    this.copy();
    this.remove();
  }

  /** Take apart what is picked of the groups: what hung in them stands by itself, where it stood. */
  private ungroup(): void {
    const { session } = this;
    const done = ungroupEntities(session.project, session.place, session.selection);
    if (done.ids.length === 0) return tell('Pick a group to take apart.');
    session.change(done);
    session.select(done.ids);
  }

  private paste(): void {
    if (this.copied === null) return;
    const { session } = this;
    const made = copyBranches(this.copied.entities, this.copied.roots, session.entities);
    session.change({
      label: 'Paste',
      edits: Object.entries(made.entities).map(([id, to]) => ({
        set: [...session.place, 'entities', id],
        to,
      })),
    });
    session.select(made.roots);
  }

  private group(): void {
    const { session } = this;
    if (session.selection.length === 0) return;
    const made = groupEntities(session.project, session.place, session.selection);
    if (typeof made === 'string') return tell(made, 'bad');
    session.change(made);
    session.select([made.id]);
    this.tree.fold([made.id]);
  }

  commands(): Command[] {
    const { session, viewport } = this;
    const { doc } = session;
    const picked = (): boolean => session.selection.length > 0;
    const settings = (tab?: Parameters<typeof openSettings>[2]) => (): void =>
      openSettings(session, { session, importFile: () => Promise.resolve(null) }, tab);
    return [
      {
        name: PLAY,
        icon: 'play',
        keys: 'Mod P',
        also: 'F5',
        inGame: true,
        act: () => void this.togglePlay(),
      },
      {
        name: 'Save now',
        icon: 'save',
        keys: 'Mod S',
        also: 'Mod Shift S',
        anywhere: true,
        act: () => this.saveNow(),
      },
      {
        name: 'Undo',
        icon: 'undo',
        keys: 'Mod Z',
        anywhere: true,
        menu: 'edit',
        can: () => doc.undoLabel !== null,
        act: () => session.undo(),
      },
      {
        name: 'Redo',
        icon: 'redo',
        keys: 'Mod Shift Z',
        also: 'Mod Y',
        anywhere: true,
        menu: 'edit',
        can: () => doc.redoLabel !== null,
        act: () => session.redo(),
      },
      {
        name: 'Cut',
        icon: 'cut',
        keys: 'Mod X',
        plain: true,
        menu: 'edit',
        line: true,
        can: picked,
        act: () => this.cut(),
      },
      {
        name: 'Copy',
        icon: 'copy',
        keys: 'Mod C',
        plain: true,
        menu: 'edit',
        can: picked,
        act: () => this.copy(),
      },
      {
        name: 'Paste',
        icon: 'paste',
        keys: 'Mod V',
        plain: true,
        menu: 'edit',
        can: () => this.copied !== null,
        act: () => this.paste(),
      },
      {
        name: 'Duplicate',
        icon: 'copy',
        keys: 'Mod D',
        plain: true,
        menu: 'edit',
        can: picked,
        act: () => this.duplicate(),
      },
      {
        name: 'Delete',
        icon: 'delete',
        keys: 'Delete',
        also: 'Backspace',
        plain: true,
        menu: 'edit',
        can: picked,
        act: () => this.remove(),
      },
      {
        name: 'Rename',
        icon: 'text',
        keys: 'F2',
        plain: true,
        menu: 'edit',
        line: true,
        can: () => session.selection.length === 1,
        act: () => (this.left.show('scene'), this.tree.rename(session.selection[0] as string)),
      },
      {
        name: 'Group',
        icon: 'layers',
        keys: 'Mod G',
        plain: true,
        menu: 'edit',
        can: picked,
        act: () => this.group(),
      },
      {
        name: 'Ungroup',
        icon: 'boxes',
        keys: 'Mod Shift G',
        plain: true,
        menu: 'edit',
        can: picked,
        act: () => this.ungroup(),
      },
      {
        name: 'Select everything',
        icon: 'select',
        keys: 'Mod A',
        plain: true,
        menu: 'edit',
        line: true,
        act: () => session.select(Object.keys(session.entities)),
      },
      {
        name: 'Select nothing',
        keys: 'Escape',
        plain: true,
        menu: 'edit',
        can: picked,
        act: () => session.select([]),
      },
      {
        name: 'Find in the scene',
        icon: 'search',
        keys: 'Mod F',
        plain: true,
        menu: 'edit',
        act: () => (this.left.show('scene'), this.tree.find()),
      },
      {
        name: 'Add something',
        icon: 'add',
        keys: 'Shift A',
        plain: true,
        menu: 'edit',
        act: () => this.addMenu({ x: innerWidth / 2 - 120, y: 90 }),
      },
      {
        name: 'Game settings',
        icon: 'settings',
        keys: 'Mod ,',
        menu: 'edit',
        line: true,
        act: settings(),
      },
      { name: 'Variables', icon: 'braces', menu: 'edit', act: settings('variables') },
      {
        name: 'Inputs: keys, pads and touch',
        icon: 'keyboard',
        menu: 'edit',
        act: settings('inputs'),
      },

      {
        name: 'Select tool',
        icon: 'select',
        keys: 'Q',
        plain: true,
        act: () => this.takeTool('select'),
      },
      {
        name: 'Move tool',
        icon: 'move',
        keys: 'W',
        plain: true,
        act: () => this.takeTool('move'),
      },
      {
        name: 'Turn tool',
        icon: 'rotate',
        keys: 'E',
        plain: true,
        act: () => this.takeTool('turn'),
      },
      {
        name: 'Size tool',
        icon: 'scale',
        keys: 'R',
        plain: true,
        act: () => this.takeTool('size'),
      },
      {
        name: 'Slide the view by dragging',
        icon: 'hand',
        keys: 'H',
        plain: true,
        menu: 'view',
        act: () => viewport.setHand(!viewport.hand),
      },
      {
        name: 'Look at what is selected',
        icon: 'search',
        keys: 'F',
        plain: true,
        menu: 'view',
        line: true,
        can: picked,
        act: () => viewport.focusOn(session.selection),
      },
      {
        name: 'See everything',
        icon: 'frame',
        keys: 'Home',
        plain: true,
        menu: 'view',
        act: () => viewport.seeAll(),
      },
      ...SIDES.filter((side) => side.letter !== '').map((side): Command => ({
        name: side.name === 'above' ? 'Look from above' : `Look from the ${side.name}`,
        menu: 'view',
        act: () => viewport.eye.swingTo(side.yaw ?? viewport.eye.yaw, side.pitch),
      })),
      {
        name: 'Look from the game’s camera',
        icon: 'camera',
        menu: 'view',
        act: () => this.lookFromCamera(),
      },
      {
        name: GRID,
        icon: 'eye',
        keys: 'G',
        plain: true,
        menu: 'view',
        line: true,
        act: () => ((viewport.helpers = !viewport.helpers), this.redrawTools()),
      },
      {
        name: 'Handles follow the thing or the world',
        icon: 'axis',
        keys: 'X',
        plain: true,
        menu: 'view',
        act: () => (
          (viewport.handles.space = viewport.handles.space === 'world' ? 'local' : 'world'),
          this.redrawTools()
        ),
      },
      {
        name: 'World: sky, light and weather',
        icon: 'globe',
        menu: 'view',
        line: true,
        act: () => this.side.show('world'),
      },
      {
        name: 'Screen: score, bars and buttons',
        icon: 'monitor',
        menu: 'view',
        act: () => this.side.show('screen'),
      },
      { name: 'Files', icon: 'folder', menu: 'view', act: () => this.left.show('files') },
      { name: 'Assets', icon: 'boxes', menu: 'view', act: () => this.bottom.show('files') },
      {
        name: 'Timelines',
        icon: 'animation',
        menu: 'view',
        act: () => this.bottom.show('timeline'),
      },
      {
        name: 'Moves of fighters',
        icon: 'zap',
        menu: 'view',
        act: () => this.bottom.show('moves'),
      },
      {
        name: 'Menus and screens',
        icon: 'monitor',
        menu: 'view',
        act: () => this.bottom.show('screens'),
      },
      { name: 'Console', icon: 'terminal', menu: 'view', act: () => this.bottom.show('console') },
      { name: 'Problems', icon: 'warning', menu: 'view', act: () => this.bottom.show('problems') },
      { name: 'Light or dark', icon: 'sun', menu: 'view', line: true, act: () => switchTheme() },
      { name: 'Make with words', icon: 'sparkles', act: () => openMaking(this.shop) },
      {
        name: 'New script',
        icon: 'script',
        act: () => void newScript(session).then((path) => path !== null && this.openScript(path)),
      },
      {
        name: 'New code',
        icon: 'braces',
        act: () => void newCode(session).then((path) => path !== null && this.openScript(path)),
      },
      {
        name: 'New shader',
        icon: 'shader',
        act: () => void newShader(session).then((path) => path !== null && this.openScript(path)),
      },
      { name: 'New model', icon: 'model', act: () => void this.openModel(null) },
      ...(this.pickedModel() === null
        ? []
        : [
            {
              name: 'Work on its model',
              icon: 'model',
              act: () => void this.openModel(this.pickedModel()),
            } satisfies Command,
          ]),
      { name: 'Libraries from npm', icon: 'boxes', act: () => void openLibraries(session) },
      { name: 'Deliver and download', icon: 'rocket', act: () => this.parts.deliver() },
      {
        name: FIND,
        icon: 'search',
        keys: 'Mod K',
        also: 'Mod Shift P',
        menu: 'help',
        act: () => this.openPalette(),
      },
      {
        name: KEYS,
        icon: 'keyboard',
        keys: '?',
        plain: true,
        menu: 'help',
        act: () => this.showKeys(),
      },
      { name: 'How to move around', icon: 'hand', menu: 'help', act: () => this.sayMoving() },
      {
        name: 'The manual',
        icon: 'external',
        menu: 'help',
        line: true,
        act: () => void open('https://driftengine.dev/docs/studio/overview', '_blank', 'noopener'),
      },
      {
        name: 'All projects',
        icon: 'home',
        keys: 'Mod O',
        act: () => this.parts.home(),
      },
      ...this.parts.commands(),
    ];
  }

  /** The commands, and everything in the project that can be gone to. */
  private openPalette(): void {
    const { session } = this;
    openPalette([
      ...this.commands().filter((one) => one.name !== FIND && one.can?.() !== false),
      ...Object.entries(session.entities).map(([id, one]): Command => ({
        name: `Go to ${one.name}`,
        icon: faceOf(one),
        act: () => (session.select([id]), this.viewport.focusOn([id])),
      })),
      ...Object.entries(session.project.scenes).map(([id, one]): Command => ({
        name: `Open scene ${one.name}`,
        icon: 'layers',
        act: () => session.open(['scenes', id]),
      })),
      ...Object.keys(session.project.scripts).map((path): Command => ({
        name: `Open ${path}`,
        icon: 'script',
        act: () => this.openScript(path),
      })),
      ...Object.keys(session.project.code)
        .filter((path) => !path.startsWith(LIB))
        .map((path): Command => ({
          name: `Open ${path}`,
          icon: 'braces',
          act: () => this.openScript(path),
        })),
    ]);
  }

  private showKeys(): void {
    const rows = this.commands().filter((one) => one.keys !== undefined);
    const looks: readonly (readonly [string, string])[] = [
      ...HANDS,
      ['Go round', 'middle mouse'],
      ['Slide', 'Shift and middle mouse, or two fingers on a trackpad'],
      ['Move what is selected', 'arrows, Page Up and Page Down, further with Shift'],
      ['The browser’s own menu', 'Shift and right click'],
    ];
    openDialog(
      'Keys',
      h(
        'table',
        { class: 'table' },
        h(
          'tbody',
          null,
          looks.map(([name, keys]) =>
            h('tr', null, h('td', null, name), h('td', null, h('kbd', null, keys))),
          ),
          rows.map((one) =>
            h(
              'tr',
              null,
              h('td', null, one.name),
              h('td', null, h('kbd', null, keysSaid(one.keys as string))),
            ),
          ),
        ),
      ),
    );
  }

  // ---------------------------------------------------------------- starting and stopping

  private follow(): void {
    const { session } = this;
    let errors = 0;
    this.drops.push(
      session.on('problems', (problems) =>
        this.bottom.count(
          'problems',
          problems.length,
          problems.some((one) => one.severity === 'error'),
        ),
      ),
      session.on('log', (line) => {
        if (line === null) errors = 0;
        else if (line.level !== 'info' && this.bottom.current !== 'console') errors += 1;
        this.bottom.count('console', errors, true);
      }),
      session.on(
        'select',
        (ids) =>
          ids.length > 0 &&
          ['world', 'screen'].includes(this.side.current) &&
          this.side.show('object'),
      ),
      session.on('change', () => {
        this.closeGone();
        this.suit();
      }),
    );
    const note = h('div', { class: 'drop-note', hidden: true }, 'Drop it to bring it in');
    this.middleElement.append(note);
    const files = (event: DragEvent): boolean =>
      event.dataTransfer?.types.includes('Files') === true;
    const over = (event: DragEvent): void => {
      if (!files(event)) return;
      event.preventDefault();
      note.hidden = false;
    };
    const left = (event: DragEvent): void => {
      if (event.relatedTarget === null) note.hidden = true;
    };
    const drop = (event: DragEvent): void => {
      note.hidden = true;
      if (!files(event) || event.defaultPrevented) return;
      event.preventDefault();
      void bringIn(session, event.dataTransfer?.files ?? []);
    };
    for (const [name, act] of [
      ['dragover', over],
      ['dragleave', left],
      ['drop', drop],
    ] as const) {
      window.addEventListener(name, act);
      this.drops.push(() => window.removeEventListener(name, act));
    }
  }

  /** What a custom game has in place of a scene: what it is, its first file, and the way back. */
  private overProgram(): HTMLElement {
    const { session } = this;
    return h(
      'div',
      { class: 'as-program' },
      h(
        'div',
        null,
        icon('braces', 26),
        h('h2', null, 'A custom game'),
        h(
          'p',
          null,
          `It is a program of its own, run from ${mainOf(session.project.code) ?? 'code/main.ts'}. Its files are on the left, and Play runs it here.`,
        ),
        h(
          'div',
          null,
          h(
            'button',
            {
              class: 'button is-main',
              on: {
                click: () => {
                  const main = mainOf(session.project.code);
                  if (main !== null) this.openScript(main);
                  else void newCode(session).then((path) => path !== null && this.openScript(path));
                },
              },
            },
            'Open its code',
          ),
          h(
            'button',
            { class: 'button', on: { click: () => void makeEditable(session) } },
            'Bring the editor back',
          ),
        ),
      ),
    );
  }

  private custom = false;

  /** A game that is a program has no scene, no object and no world to show: only what there is to work on is there. */
  private suit(): void {
    const custom = this.session.project.game.custom === true;
    if (custom === this.custom) return;
    this.custom = custom;
    this.element.classList.toggle('is-custom', custom);
    const { left, side, bottom } = this.whole;
    const only = (tabs: readonly Tab[], ...ids: string[]): readonly Tab[] =>
      custom ? tabs.filter((tab) => ids.includes(tab.id)) : tabs;
    const own = ['object', 'world', 'screen'];
    this.left.set(only(left, 'files'));
    this.side.set(custom ? side.filter((tab) => !own.includes(tab.id)) : side);
    this.bottom.set(only(bottom, 'files', 'console', 'problems'));
    this.middle.set(
      this.middle.tabs.map((tab) =>
        tab.id === 'scene'
          ? { ...tab, label: custom ? 'Game' : 'Scene', icon: custom ? 'play' : 'layers' }
          : tab,
      ),
    );
    if (custom) this.session.select([]);
    else this.left.show('scene');
  }

  /** A file that is not in the project any more has no tab either, whoever took it out. */
  private closeGone(): void {
    for (const path of [...this.codes.keys(), ...this.looks.keys()])
      if (!isThere(this.session, path)) this.middle.tabs.find((tab) => tab.id === path)?.close?.();
  }

  private setLow(low: boolean): void {
    this.kept.low = low;
    this.middleElement?.classList.toggle('is-low', low);
    void this.session.library.keep('window', this.kept);
  }

  async start(): Promise<string> {
    const backend = await this.viewport.start();
    this.redrawTools();
    this.drawUndo();
    this.side.show('object');
    if ((await this.session.library.recall<boolean>('knows-moving')) !== true) this.sayMoving();
    return backend;
  }

  async close(): Promise<void> {
    const picture = await this.viewport.picture(480, 270).catch(() => null);
    if (picture !== null) this.session.stored.cover = picture;
    for (const code of this.codes.values()) code.dispose();
    for (const letGo of this.looks.values()) letGo();
    this.shade?.dispose();
    for (const bench of this.benches.values()) bench.dispose();
    this.stage?.dispose();
    for (const drop of this.drops) drop();
    this.viewport.dispose();
    await this.session.close();
  }
}

export function switchTheme(): void {
  const root = document.documentElement;
  const light =
    (root.dataset['theme'] ??
      (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')) === 'light';
  root.dataset['theme'] = light ? 'dark' : 'light';
  try {
    localStorage.setItem('studio:theme', root.dataset['theme']);
  } catch {
    /* Kept for this visit only. */
  }
}
