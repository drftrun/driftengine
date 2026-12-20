/**
 * A room and the game played in it, together: what a page asks for a step, and is told when somebody comes or goes.
 *
 * One of two ways underneath, and whoever uses this does not mind which: one computer runs the game, or all of them do in
 * step.
 */
import type { Online } from '../project/onlineTable.ts';
import type { Cue } from '../runtime/cues.ts';
import type { InputFrame } from '../runtime/input.ts';
import type { Play } from '../runtime/play.ts';
import type { Role, Seat } from '../runtime/seats.ts';
import { Guesting } from './guest.ts';
import { Hosting } from './host.ts';
import { InStep } from './instep.ts';
import type { Person, Room } from '@driftengine/network';
import type { Member } from './instep.ts';

/** Makes the run of a scene for this table. */
export type MakePlay = (about: {
  readonly scene: string;
  readonly seed: number;
  readonly seats: readonly Seat[];
  readonly me: number;
  readonly role: Role;
}) => Play;

export interface TableEvents {
  /** The room is not what it was: who is in it, who runs it, whether there is a line. */
  changed(): void;
  /** Somebody else began a scene, or this one did: there is a run to show. */
  opened(play: Play): void;
  came(who: Person): void;
  went(who: Member): void;
  /** It is over for this player, and why. */
  closed(why: string): void;
}

export class Table {
  /** What is being played, or null until it begins. */
  play: Play | null = null;
  private hosting: Hosting | null = null;
  private guesting: Guesting | null = null;
  private instep: InStep | null = null;
  private scene: { readonly id: string; readonly seed: number } | null = null;
  private readonly names = new Map<number, string>();
  private readonly lines = new Set<number>();

  constructor(
    readonly room: Room,
    private readonly online: Online,
    private readonly make: MakePlay,
    private readonly events: TableEvents,
  ) {
    for (const one of room.list()) this.names.set(one.id, one.name);
    if (room.runs) this.run();
    room.listen({
      changed: () => {
        for (const one of room.list()) {
          if (!this.names.has(one.id)) events.came(one);
          this.names.set(one.id, one.name);
        }
        events.changed();
      },
      line: (id, line) => {
        this.lines.add(id);
        const name = this.names.get(id) ?? '';
        if (this.hosting !== null) this.hosting.welcome(id, name, line);
        else if (this.instep !== null) this.instep.add(id, line);
        else if (online.way === 'together') {
          this.instep = new InStep(this.me, false, this.together);
          this.instep.add(id, line);
        } else {
          this.guesting?.close();
          this.guesting = new Guesting(line, (scene, seed, me) =>
            this.have(this.make({ scene, seed, seats: [], me, role: 'guest' })),
          );
        }
        events.changed();
      },
      gone: (id) => {
        const name = this.names.get(id) ?? '';
        this.names.delete(id);
        this.lines.delete(id);
        this.hosting?.leave(id);
        this.instep?.leave(id);
        events.went({ id, name });
      },
      host: () => this.moved(),
      closed: (why) => events.closed(why),
    });
  }

  private get me(): Member {
    return { id: this.room.id, name: this.names.get(this.room.id) ?? '' };
  }

  private readonly together = (
    scene: string,
    seed: number,
    seats: readonly Seat[],
    me: number,
  ): Play => this.have(this.make({ scene, seed, seats, me, role: 'together' }));

  private have(play: Play): Play {
    this.play = play;
    this.events.opened(play);
    return play;
  }

  /** This computer runs the game from now on, or gathers everybody's hands. */
  private run(): void {
    if (this.online.way === 'together') this.instep = new InStep(this.me, true, this.together);
    else this.hosting = new Hosting(this.me);
  }

  /** Whoever ran it has gone. In a game one computer runs, the next one takes the scene up from its beginning. */
  private moved(): void {
    if (this.online.way === 'together') {
      this.events.closed('The player who kept everybody together has left.');
      return;
    }
    this.guesting?.close();
    this.guesting = null;
    if (!this.room.runs) return;
    const scene = this.play?.sceneId;
    this.run();
    if (scene !== undefined) this.begin(scene, (this.scene?.seed ?? 1) + 1);
  }

  /** Whether this computer begins scenes for everybody. */
  get runs(): boolean {
    return this.room.runs;
  }

  /** Whether there is a line to everybody this one needs one to. */
  get ready(): boolean {
    if (!this.runs) return this.lines.has(this.room.host);
    return this.room.list().every((one) => one.id === this.room.id || this.lines.has(one.id));
  }

  /** Begin a scene for everybody. */
  begin(scene: string, seed: number): void {
    if (!this.runs) return;
    this.scene = { id: scene, seed };
    if (this.online.way === 'together' || !this.online.late) this.room.shut(true);
    if (this.instep !== null) {
      this.instep.begin(
        scene,
        seed,
        this.room.list().filter((one) => one.id === this.room.id || this.lines.has(one.id)),
      );
      return;
    }
    if (this.hosting === null) return;
    const { hosting } = this;
    const play = this.make({ scene, seed, seats: hosting.seats(), me: this.room.id, role: 'host' });
    hosting.open(play, seed);
    this.have(play);
  }

  /** A step, whoever runs it. Answers what is to be heard and seen here. */
  step(input: InputFrame): Cue[] {
    const trouble = this.instep?.trouble;
    if (trouble != null) {
      this.events.closed(trouble);
      return [];
    }
    return (this.hosting ?? this.guesting ?? this.instep)?.step(input) ?? [];
  }

  /** Steps in a row that were waited for somebody, where everybody plays in step. */
  get waited(): number {
    return this.instep?.waited ?? 0;
  }

  /** What was played, as bytes that are the same for all of them, where they play in step. */
  record(): ReturnType<InStep['record']> | null {
    return this.instep?.record() ?? null;
  }

  leave(): void {
    this.hosting?.close();
    this.guesting?.close();
    this.instep?.close();
    this.room.leave();
  }
}
