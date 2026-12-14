/**
 * The window a project is worked on in: the bar, the scene in the middle, and the panels round it.
 *
 * It holds no truth of its own. What is selected, what is open and what the files say is the session's, and how the
 * window is shared out is kept in the browser.
 */
import {
  HUD,
  addEntity,
  addScene,
  copyBranches,
  createProject,
  duplicateEntities,
  idFrom,
  removeEntities,
  setField,
} from '@driftengine/game';
import type { EntityData, SceneData, Triple } from '@driftengine/game';
import { codeEditor } from './panels/code.ts';
import type { CodeEditor } from './panels/code.ts';
import type { ControlContext } from './panels/fieldControl.ts';
import { broughtIn } from './panels/broughtIn.ts';
import { FILE_DRAG, bringIn, chooseFiles, filesPanel, newScript } from './panels/files.ts';
import { inspector } from './panels/inspector.ts';
import { MAKERS, faceOf } from './panels/kinds.ts';
import type { Maker } from './panels/kinds.ts';
import { consolePanel, problemsPanel } from './panels/lists.ts';
import { sceneTree } from './panels/sceneTree.ts';
import { screenPanel } from './panels/screenPanel.ts';
import { openSettings } from './panels/settings.ts';
import { Workshop, openMaking } from './making/window.ts';
import { movesPanel } from './panels/moves.ts';
import { timelinePanel } from './panels/timeline.ts';
import { worldPanel } from './panels/worldPanel.ts';
import { keysSaid, listenForKeys, openPalette } from './commands.ts';
import type { Command } from './commands.ts';
import type { Session } from './session.ts';
import { canOpenFolders, pickFolder } from './store/folder.ts';
import { fill, h } from './ui/dom.ts';
import type { Child } from './ui/dom.ts';
import { sensibleSize } from './viewport/size.ts';
import { icon } from './ui/icons.ts';
import { makeTabs, sash } from './ui/tabs.ts';
import type { Tab, Tabs } from './ui/tabs.ts';
import { askName, chooseOne, openDialog, openMenu, tell, under } from './ui/popover.ts';
import type { MenuEntry, PlaceAt } from './ui/popover.ts';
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

export class Workbench {
  readonly element: HTMLElement;
  readonly viewport: Viewport;
  readonly side: Tabs;
  readonly bottom: Tabs;
  private readonly middle: Tabs;
  private readonly codes = new Map<string, CodeEditor>();
  private readonly tree;
  private readonly drops: (() => void)[] = [];
  private readonly timeline;
  private readonly moves;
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
    const context: ControlContext = {
      session,
      importFile: async (kind) =>
        (await bringIn(session, await chooseFiles(kind, kind === 'model')))[0] ?? null,
    };
    this.viewport = new Viewport(session, {
      menu: (x, y, at) => this.sceneMenu({ x, y }, at),
      dropped: (data, at) => this.dropped(data, at),
    });
    this.tree = sceneTree(session, {
      add: (from) => this.addMenu(under(from)),
      focus: (ids) => this.viewport.focusOn(ids),
      scenes: (from) => openMenu(under(from), this.sceneEntries()),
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
    const files = filesPanel(
      session,
      (path) => this.openScript(path),
      (entity) => void this.viewport.add(entity),
      () => openMaking(this.shop),
    );
    const said = consolePanel(
      session,
      () => this.viewport.player?.play?.variables ?? null,
      (name, value) => this.viewport.player?.play?.setVariable(name, value),
    );
    this.timeline = timelinePanel(session, context, {
      show: (id, at) => this.viewport.showMoment(id, at),
    });
    this.shop = new Workshop(session, (path) => this.putFile(path));
    this.moves = movesPanel(session, context, { show: (shown) => this.viewport.showMove(shown) });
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
        { id: 'files', label: 'Files', icon: 'folder', body: files.element, tools: files.tools },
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
        if (id === 'console') this.bottom.count('console', 0);
      },
    );
    const stage = h('div', { class: 'stage-frame' }, this.viewport.element, this.overScene());
    this.middle = makeTabs(
      'Open files',
      [{ id: 'scene', label: 'Scene', icon: 'layers', body: stage }],
      null,
      () => this.viewport.element.dispatchEvent(new Event('shown')),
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
    const left = h(
      'aside',
      { class: 'side is-left', attrs: { 'aria-label': 'Scene' } },
      this.tree.element,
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
    const saved = h('span', { class: 'saved', role: 'status' }, 'Saved');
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
      again.hidden = playing === 'stopped';
      shoot.hidden = playing === 'stopped';
      this.element?.classList.toggle('is-playing', playing !== 'stopped');
    };
    play.addEventListener('click', () => void this.togglePlay());
    this.drops.push(session.on('play', drawPlay));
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
        this.undoButtons.undo,
        this.undoButtons.redo,
        saved,
      ),
      h('div', null, again, play, pause, step, shoot),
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
            attrs: { 'aria-pressed': String(handles.tool === id) },
            on: { click: () => ((handles.tool = id), draw()) },
          },
          icon(face),
        );
      const snap: HTMLButtonElement = h(
        'button',
        {
          class: 'tool',
          title: `Snap to steps (hold ${keysSaid('Mod')} for the other way). Right click to set them`,
          attrs: { 'aria-pressed': String(handles.snap.on) },
          on: {
            click: () => ((handles.snap.on = !handles.snap.on), draw()),
            contextmenu: (event) => (event.preventDefault(), openMenu(under(snap), snapEntries())),
          },
        },
        icon('grid'),
      );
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
                { label: 'From the front', act: () => viewport.eye.face(0, 0) },
                { label: 'From the right', act: () => viewport.eye.face(-Math.PI / 2, 0) },
                { label: 'From above', act: () => viewport.eye.face(0, -Math.PI / 2 + 0.01) },
              ]),
          },
        },
        icon('camera'),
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
    return h('div', { class: 'over' }, h('div', null, tools), h('div', null, more));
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
      { label: 'All projects', icon: 'home', act: () => this.parts.home() },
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
    if (selection.length > 0) {
      openMenu(at, [
        { label: 'Add here…', icon: 'add', act: () => this.addMenu(at, place) },
        'line',
        ...this.tree.menuFor(selection),
      ]);
      return;
    }
    this.addMenu(at, place);
  }

  // ---------------------------------------------------------------- files

  private async takeFiles(files: readonly File[], at?: Triple): Promise<void> {
    const paths = await bringIn(this.session, files);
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
      { focus: (one) => this.viewport.focusOn([one]) },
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

  openScript(path: string, line?: number): void {
    let editor = this.codes.get(path);
    if (editor === undefined) {
      editor = codeEditor(this.session, path);
      this.codes.set(path, editor);
      const close = (): void => {
        this.codes.get(path)?.dispose();
        this.codes.delete(path);
        this.middle.set(this.middle.tabs.filter((tab) => tab.id !== path));
      };
      this.middle.set([
        ...this.middle.tabs,
        {
          id: path,
          label: path.replace(/^scripts\//, ''),
          icon: path.endsWith('.drs') ? 'script' : 'braces',
          body: editor.element,
          close,
        },
      ]);
    }
    this.middle.show(path);
    if (line !== undefined) editor.goTo(line);
  }

  // ---------------------------------------------------------------- playing

  async togglePlay(): Promise<void> {
    const { session, viewport } = this;
    if (session.playing !== 'stopped') {
      viewport.stop();
      return;
    }
    this.middle.show('scene');
    this.timeline.leave();
    const scene = session.place[0] === 'scenes' ? session.place[1] : session.project.game.start;
    const wrong = session.problems.filter((one) => one.severity === 'error').length;
    if (wrong > 0)
      tell(
        `${wrong === 1 ? 'One problem' : `${wrong} problems`} in the project. It is played as far as it goes.`,
        'bad',
        { label: 'See', act: () => this.bottom.show('problems') },
      );
    await viewport.play(scene);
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
    const roots = session.selection.filter((id) => session.entities[id] !== undefined);
    const places = roots.map((id) => session.entities[id]?.position ?? [0, 0, 0]);
    const middle = [0, 1, 2].map(
      (i) =>
        Math.round((places.reduce((sum, at) => sum + (at[i] as number), 0) / places.length) * 100) /
        100,
    ) as Triple;
    if (roots.some((id) => session.entities[id]?.parent !== undefined))
      return tell('Only things at the top of the scene can be grouped together.', 'bad');
    const made = addEntity(session.project, session.place, { name: 'Group', position: middle });
    session.change({
      label: 'Group',
      edits: [
        ...made.edits,
        ...roots.flatMap((id, i) => [
          { set: [...session.place, 'entities', id, 'parent'], to: made.id },
          {
            set: [...session.place, 'entities', id, 'position'],
            to: (places[i] as Triple).map(
              (one, k) => Math.round((one - (middle[k] as number)) * 1e4) / 1e4,
            ),
          },
        ]),
      ],
    });
    session.select([made.id]);
  }

  commands(): Command[] {
    const { session, viewport } = this;
    const tool =
      (id: Tool): (() => void) =>
      () => {
        viewport.handles.tool = id;
        this.redrawTools();
      };
    return [
      {
        name: 'Play or stop',
        icon: 'play',
        keys: 'Mod P',
        also: 'F5',
        act: () => void this.togglePlay(),
      },
      { name: 'Undo', icon: 'undo', keys: 'Mod Z', act: () => session.undo() },
      { name: 'Redo', icon: 'redo', keys: 'Mod Shift Z', also: 'Mod Y', act: () => session.redo() },
      {
        name: 'Save now',
        icon: 'save',
        keys: 'Mod S',
        act: () => void session.save().then(() => tell('Saved.', 'good')),
      },
      {
        name: 'Add something',
        icon: 'add',
        keys: 'Shift A',
        plain: true,
        act: () => this.addMenu({ x: innerWidth / 2 - 120, y: 90 }),
      },
      { name: 'Select tool', icon: 'select', keys: 'Q', plain: true, act: tool('select') },
      { name: 'Move tool', icon: 'move', keys: 'W', plain: true, act: tool('move') },
      { name: 'Turn tool', icon: 'rotate', keys: 'E', plain: true, act: tool('turn') },
      { name: 'Size tool', icon: 'scale', keys: 'R', plain: true, act: tool('size') },
      {
        name: 'Handles follow the thing or the world',
        icon: 'axis',
        keys: 'X',
        plain: true,
        act: () => (
          (viewport.handles.space = viewport.handles.space === 'world' ? 'local' : 'world'),
          this.redrawTools()
        ),
      },
      {
        name: 'Show or hide grid, marks and links',
        icon: 'eye',
        keys: 'G',
        plain: true,
        act: () => ((viewport.helpers = !viewport.helpers), this.redrawTools()),
      },
      {
        name: 'Look at what is selected',
        icon: 'search',
        keys: 'F',
        plain: true,
        act: () => viewport.focusOn(session.selection),
      },
      { name: 'Duplicate', icon: 'copy', keys: 'Mod D', plain: true, act: () => this.duplicate() },
      { name: 'Copy', icon: 'copy', keys: 'Mod C', plain: true, act: () => this.copy() },
      { name: 'Paste', icon: 'copy', keys: 'Mod V', plain: true, act: () => this.paste() },
      { name: 'Group', icon: 'layers', keys: 'Mod G', plain: true, act: () => this.group() },
      {
        name: 'Delete',
        icon: 'delete',
        keys: 'Delete',
        also: 'Backspace',
        plain: true,
        act: () => this.remove(),
      },
      {
        name: 'Select everything',
        icon: 'select',
        keys: 'Mod A',
        plain: true,
        act: () => session.select(Object.keys(session.entities)),
      },
      {
        name: 'Select nothing',
        icon: 'select',
        keys: 'Escape',
        plain: true,
        act: () => session.select([]),
      },
      {
        name: 'Game settings',
        icon: 'settings',
        keys: 'Mod ,',
        act: () => openSettings(session, { session, importFile: () => Promise.resolve(null) }),
      },
      {
        name: 'Variables',
        icon: 'braces',
        act: () =>
          openSettings(session, { session, importFile: () => Promise.resolve(null) }, 'variables'),
      },
      {
        name: 'Inputs: keys, pads and touch',
        icon: 'keyboard',
        act: () =>
          openSettings(session, { session, importFile: () => Promise.resolve(null) }, 'inputs'),
      },
      { name: 'World: sky, light and weather', icon: 'globe', act: () => this.side.show('world') },
      {
        name: 'Screen: score, bars and buttons',
        icon: 'monitor',
        act: () => this.side.show('screen'),
      },
      { name: 'Files', icon: 'folder', act: () => this.bottom.show('files') },
      { name: 'Timelines', icon: 'animation', act: () => this.bottom.show('timeline') },
      { name: 'Make with words', icon: 'sparkles', act: () => openMaking(this.shop) },
      { name: 'Moves of fighters', icon: 'zap', act: () => this.bottom.show('moves') },
      { name: 'Console', icon: 'terminal', act: () => this.bottom.show('console') },
      { name: 'Problems', icon: 'warning', act: () => this.bottom.show('problems') },
      {
        name: 'New script',
        icon: 'script',
        act: () => void newScript(session).then((path) => path !== null && this.openScript(path)),
      },
      { name: 'Deliver and download', icon: 'rocket', act: () => this.parts.deliver() },
      {
        name: 'Keys and what they do',
        icon: 'keyboard',
        keys: '?',
        plain: true,
        act: () => this.showKeys(),
      },
      { name: 'Light or dark', icon: 'sun', act: () => switchTheme() },
      { name: 'All projects', icon: 'home', act: () => this.parts.home() },
      ...this.parts.commands(),
    ];
  }

  /** The commands, and everything in the project that can be gone to. */
  private openPalette(): void {
    const { session } = this;
    openPalette([
      ...this.commands(),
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
    ]);
  }

  private showKeys(): void {
    const rows = this.commands().filter((one) => one.keys !== undefined);
    const looks: readonly (readonly [string, string])[] = [
      ['Look round', 'Right mouse'],
      ['Fly', 'Right mouse with W A S D, Q and E'],
      ['Go round', 'Middle mouse, or Alt and drag'],
      ['Slide', 'Shift and middle mouse'],
      ['Nearer and further', 'Wheel'],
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
      listenForKeys(
        () => [
          { name: 'Palette', keys: 'Mod K', also: 'Mod Shift P', act: () => this.openPalette() },
          ...this.commands(),
        ],
        () => session.playing !== 'stopped',
      ),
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
    return backend;
  }

  async close(): Promise<void> {
    const picture = await this.viewport.picture(480, 270).catch(() => null);
    if (picture !== null) this.session.stored.cover = picture;
    for (const code of this.codes.values()) code.dispose();
    for (const drop of this.drops) drop();
    this.viewport.dispose();
    await this.session.close();
  }
}

/** DriftEngine's mark: three faces of a cube, as `packages/package/assets/mark-small.svg` draws them. */
export function mark(size = 20): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [name, value] of Object.entries({
    viewBox: '8 4 48 56',
    width: size,
    height: size,
    'aria-hidden': 'true',
  }))
    svg.setAttribute(name, String(value));
  for (const [points, fill] of [
    ['9.48,19 32,32 32,58 9.48,45', '#0f5b49'],
    ['32,32 54.52,19 54.52,45 32,58', '#1c9b7c'],
    ['32,6 54.52,19 32,32 9.48,19', '#35e0b0'],
  ] as const) {
    const face = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    face.setAttribute('points', points);
    face.setAttribute('fill', fill);
    svg.append(face);
  }
  return svg;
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
