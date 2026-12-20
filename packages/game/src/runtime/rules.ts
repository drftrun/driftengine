/**
 * Rules carried out: when something happens, if everything holds, do these in order.
 *
 * Events gather while a step runs and are heard at its end, in the order they came, and what a rule does may send
 * more. A round of those that never ends is stopped at a thousand in one step and said, because two rules sending
 * each other a message is a mistake everybody makes once.
 */
import type { FieldValue, Rule, RuleStep, VariableValue } from '../project/types.ts';
import { keyName } from '../project/inputs.ts';
import { defaultsOf } from '../project/fields.ts';
import { doKind, ifKind, whenKind } from '../project/rulesTable.ts';
import { act } from './actions.ts';
import type { Play } from './play.ts';
import type { Seat } from './seats.ts';
import type { Thing } from './thing.ts';
import { touching, watch } from './touch.ts';

/** Something that happened in a step, which rules wait for and a game's code can hear. */
export interface GameEvent {
  readonly type: string;
  readonly who?: Thing;
  readonly by?: Thing;
  readonly message?: string;
  /** What happened in a fight. */
  readonly what?: string;
  readonly timeline?: string;
}

/** Who a step is about: the thing its rule is on, and the one that set it off. */
export interface Context {
  readonly self: Thing | null;
  readonly other: Thing | null;
  /** Whose doing it is, where that is not the one who set it off: who won a round, and not whom they won it against. */
  readonly doer?: Thing | null;
}

/**
 * Whose business it is: the player whose thing the rule is on, or whose doing it was, or the one who set it off. Null where it
 * is everybody's.
 */
export const seatIn = (play: Play, context: Context): Seat | null =>
  play.seatOf(context.self) ?? play.seatOf(context.doer) ?? play.seatOf(context.other);

/** What happens in a fight and in a race is told of the one who does it. The other of the two is only there. */
const doerOf = (event: GameEvent): Thing | null =>
  event.type === 'fight' || event.type === 'race' ? (event.who ?? null) : null;

interface Standing {
  readonly rule: Rule;
  readonly owner: Thing | null;
  readonly when: RuleStep;
  spent: boolean;
  /** Seconds left, for a rule that waits for time. */
  wait: number;
  /** Whether it held a step ago, for a rule that waits for something to become true. */
  was: boolean;
  /** The same for each player, by the number of their seat, where it is about a variable they each have. */
  readonly wasOf: Set<number>;
}

interface Later {
  seconds: number;
  /** Begun while a screen held the game, so it goes on while one does: a menu that waits a moment before it goes. */
  readonly held: boolean;
  readonly rule: Standing;
  readonly from: number;
  readonly context: Context;
}

interface Glide {
  readonly thing: Thing | null;
  readonly property: string;
  readonly from: readonly number[];
  readonly to: readonly number[];
  readonly seconds: number;
  time: number;
}

const MOST_IN_A_STEP = 1000;

export function compare(
  a: VariableValue | null | undefined,
  is: string,
  b: FieldValue | undefined,
): boolean {
  if (typeof a === 'string' || typeof b === 'string') {
    const same = String(a ?? '') === String(b ?? '');
    return is === '=' ? same : is === '!=' ? !same : false;
  }
  const x = Number(a ?? 0);
  const y = Number(b ?? 0);
  switch (is) {
    case '=':
      return x === y;
    case '!=':
      return x !== y;
    case '>':
      return x > y;
    case '<':
      return x < y;
    case '>=':
      return x >= y;
    default:
      return x <= y;
  }
}

/** `{score}` in words, replaced by the variable, with a long number cut where a person would cut it. */
export function filledWords(play: Play, words: string, seat: Seat | null = play.me): string {
  return words.replace(/\{([\w-]+)\}/g, (_, name: string) => {
    const value = play.value(name, seat);
    if (typeof value === 'number')
      return Number.isInteger(value) ? String(value) : value.toFixed(1);
    if (value !== undefined) return String(value);
    const input = play.inputs[name];
    if (input === undefined) return name === 'version' ? play.project.game.version : '0';
    /* Somebody playing by touch has no keys: a control is named as the screen shows it. */
    if (play.touch && input.touch === 'button') return input.label ?? name;
    if (play.touch && input.touch === 'stick') return 'the stick';
    const said = (keys: readonly string[] | undefined): string => keyName(keys?.[0]);
    if (input.kind === 'button') return said(input.keys) || name;
    const ways = [input.up, input.left, input.down, input.right]
      .map(said)
      .filter((one) => one !== '');
    return ways.length === 0 ? name : ways.join(' ');
  });
}

export class Rules {
  private readonly standing: Standing[] = [];
  private events: GameEvent[] = [];
  private later: Later[] = [];
  private readonly glides: Glide[] = [];
  /** What the screen offers while somebody is near: "Press E". */
  hint = '';

  constructor(private readonly play: Play) {}

  add(rules: readonly Rule[], owner: Thing | null): void {
    for (const rule of rules) {
      if (rule.off === true || rule.when === undefined) continue;
      const kind = whenKind(rule.when.type);
      if (kind === undefined) {
        this.play.log(
          'warning',
          `No rule can wait for “${rule.when.type}”, so one of ${owner?.name ?? 'the scene'}'s does nothing.`,
          owner,
        );
        continue;
      }
      const when: RuleStep = { ...defaultsOf(kind), ...rule.when };
      this.standing.push({
        rule,
        owner,
        when,
        spent: false,
        wait: when.type === 'every' || when.type === 'after' ? Number(when['seconds']) : 0,
        was: false,
        wasOf: new Set(),
      });
      if (when.type === 'touch' || when.type === 'leave') {
        for (const thing of this.who(when['who'], { self: owner, other: null }))
          watch(this.play, thing);
      }
    }
    this.standing.sort((a, b) => (a.owner?.serial ?? -1) - (b.owner?.serial ?? -1));
  }

  /** Forget the rules of things that left. What they had begun carries on. */
  forget(left: ReadonlySet<Thing>): void {
    for (let i = this.standing.length - 1; i >= 0; i -= 1) {
      const owner = this.standing[i]?.owner;
      if (owner !== null && owner !== undefined && left.has(owner)) this.standing.splice(i, 1);
    }
  }

  emit(event: GameEvent): void {
    /* Somebody who plays along hears of what rules did, and has none that do it. */
    if (this.play.role !== 'guest') this.events.push(event);
  }

  /** The things a field names: `self`, `other`, `#tag`, or an id. */
  who(ref: FieldValue | undefined, context: Context): readonly Thing[] {
    if (typeof ref !== 'string' || ref === '') return [];
    if (ref === 'self') return context.self === null ? [] : [context.self];
    if (ref === 'other') return context.other === null ? [] : [context.other];
    if (ref.startsWith('#')) return this.play.tagged(ref.slice(1));
    const found = this.play.find(ref, context.self);
    return found === undefined ? [] : [found];
  }

  private hears(one: Standing, event: GameEvent): boolean {
    const { when } = one;
    if (when.type !== event.type) return false;
    const context: Context = { self: one.owner, other: event.by ?? null };
    const about = (): boolean =>
      event.who !== undefined && this.isAbout(when['who'], event.who, context);
    switch (event.type) {
      case 'start':
        return true;
      case 'touch':
      case 'leave': {
        const by = String(when['by'] ?? '');
        return about() && (by === '' || event.by?.tags.has(by) === true);
      }
      case 'click':
      case 'hurt':
      case 'beaten':
      case 'gone':
        return about();
      case 'join':
      case 'quit':
        return true;
      case 'fight':
      case 'race':
        return when['what'] === event.what && about();
      case 'message':
        return when['message'] === event.message;
      case 'ended':
        return when['timeline'] === event.timeline;
      default:
        return false;
    }
  }

  /** Whether a field names this very thing. It may already have left, so it is not looked for among the rest. */
  private isAbout(ref: FieldValue | undefined, thing: Thing, context: Context): boolean {
    if (ref === 'self') return context.self === thing;
    if (ref === 'other') return context.other === thing;
    if (typeof ref !== 'string') return false;
    if (ref.startsWith('#')) return thing.tags.has(ref.slice(1));
    if (thing.id === ref || (thing.seat >= 0 && thing.key === ref)) return true;
    return this.play.find(ref, context.self) === thing;
  }

  /** Rules that wait for a time, a button or something to become true: looked at each step. */
  private poll(one: Standing, dt: number): Thing | null | undefined {
    const { when } = one;
    const { play } = this;
    const becomes = (holds: boolean): null | undefined => {
      const rose = holds && !one.was;
      one.was = holds;
      return rose ? null : undefined;
    };
    switch (when.type) {
      case 'every':
      case 'after':
        one.wait -= dt;
        if (one.wait > 1e-9) return undefined;
        if (when.type === 'after') one.wait = Number.POSITIVE_INFINITY;
        else one.wait += Math.max(dt, Number(when['seconds']));
        return null;
      case 'press': {
        const action = String(when['action']);
        if (one.owner !== null && play.seatOf(one.owner) !== null)
          return play.inputOf(one.owner).pressed.has(action) ? null : undefined;
        if (play.seats.length === 0) return play.input.pressed.has(action) ? null : undefined;
        const who = play.seats.find((seat) => seat.input.pressed.has(action));
        return who === undefined ? undefined : who.thing;
      }
      case 'variable':
        if (play.each.has(String(when['variable']))) return this.reached(one);
        return becomes(
          compare(play.variables.get(String(when['variable'])), String(when['is']), when['value']),
        );
      case 'none':
        /* A scene that never had any has not lost the last one. */
        return becomes(this.hadSome(one) && play.tagged(String(when['tag'])).length === 0);
      case 'near': {
        const [thing] = this.who(when['who'], { self: one.owner, other: null });
        if (thing === undefined || !thing.shown) return undefined;
        const reach = Number(when['reach']);
        for (const other of play.tagged(String(when['by']))) {
          if (
            other === thing ||
            (other.x - thing.x) ** 2 + (other.y - thing.y) ** 2 + (other.z - thing.z) ** 2 >
              reach * reach
          )
            continue;
          const seat = play.seatOf(other);
          const hint = filledWords(play, String(when['hint'] ?? ''), seat);
          if (seat === null || seat === play.me) {
            if (this.hint === '') this.hint = hint;
          } else if (seat.hint === '') seat.hint = hint;
          if (play.inputOf(other).pressed.has(String(when['action']))) return other;
          if (seat === null) return undefined;
        }
        return undefined;
      }
      default:
        return undefined;
    }
  }

  /** Whoever a variable that each player has reached its value for, this step: the player at whose computer it is said. */
  private reached(one: Standing): Thing | null | undefined {
    const { play } = this;
    const { when, owner } = one;
    const mine = play.seatOf(owner);
    let who: Thing | null | undefined;
    for (const seat of mine === null ? play.seats : [mine]) {
      const value = play.value(String(when['variable']), seat);
      if (!compare(value, String(when['is']), when['value'])) one.wasOf.delete(seat.id);
      else if (!one.wasOf.has(seat.id)) {
        /* One of them a step: the next is heard on the next. */
        if (who !== undefined) continue;
        one.wasOf.add(seat.id);
        who = seat.thing;
      }
    }
    return who;
  }

  private readonly seen = new Set<Standing>();

  private hadSome(one: Standing): boolean {
    if (this.seen.has(one)) return true;
    if (this.play.tagged(String(one.when['tag'])).length === 0) return false;
    this.seen.add(one);
    return true;
  }

  /**
   * Hear what happened and do what it asks. While a screen holds the game no time goes by: what is pressed is heard, and a
   * rule that waits for a button or for a variable, and nothing that waits for a while or for a thing.
   */
  step(dt: number, held = false): void {
    const { play } = this;
    this.hint = '';
    for (const seat of play.seats) seat.hint = '';
    const all = play.seats.length === 0 ? [null] : play.seats;
    for (const seat of all) {
      const input = seat?.input ?? play.input;
      const by = seat?.thing ?? undefined;
      for (const id of input.clicked) {
        const thing = play.find(id);
        if (thing !== undefined) this.emit({ type: 'click', who: thing, by });
      }
      for (const message of input.said)
        if (!play.screens.press(message, seat)) this.emit({ type: 'message', message, by });
    }

    for (const one of [...this.standing]) {
      if (one.spent || one.owner?.gone === true || one.owner?.shown === false) continue;
      if (held && one.when.type !== 'press' && one.when.type !== 'variable') continue;
      const other = this.poll(one, dt);
      if (other !== undefined) this.begin(one, { self: one.owner, other });
    }

    const due = this.later;
    this.later = [];
    for (const one of due) {
      if (!held || one.held) one.seconds -= dt;
      if (one.seconds <= 1e-9) this.carryOn(one.rule, one.from, one.context);
      else this.later.push(one);
    }

    let heard = 0;
    while (this.events.length > 0) {
      const events = this.events;
      this.events = [];
      for (const event of events) {
        heard += 1;
        if (heard > MOST_IN_A_STEP) {
          play.log(
            'error',
            'Rules set one another off without end, so the rest of them were left for this step.',
          );
          this.events = [];
          return;
        }
        play.scriptsHear(event);
        for (const one of [...this.standing]) {
          if (!one.spent && this.hears(one, event))
            this.begin(one, { self: one.owner, other: event.by ?? null, doer: doerOf(event) });
        }
      }
    }
  }

  /** Do steps that belong to no rule: what a press on a screen does. */
  perform(steps: readonly RuleStep[], context: Context): void {
    if (steps.length === 0) return;
    const when: RuleStep = { type: 'message' };
    this.carryOn(
      {
        rule: { when, do: [...steps] },
        owner: null,
        when,
        spent: false,
        wait: 0,
        was: false,
        wasOf: new Set(),
      },
      0,
      context,
    );
  }

  private begin(one: Standing, context: Context): void {
    for (const check of one.rule.if ?? []) if (!this.holds(check, context)) return;
    if (one.rule.once === true) one.spent = true;
    this.carryOn(one, 0, context);
  }

  private carryOn(one: Standing, from: number, context: Context): void {
    const steps = one.rule.do;
    for (let i = from; i < steps.length; i += 1) {
      const step = steps[i] as RuleStep;
      const kind = doKind(step.type);
      if (kind === undefined) {
        this.play.log('warning', `No rule can do “${step.type}”.`, one.owner);
        continue;
      }
      const whole: RuleStep = { ...defaultsOf(kind), ...step };
      if (step.type === 'wait') {
        this.later.push({
          seconds: Number(whole['seconds']),
          held: this.play.screens.held !== null,
          rule: one,
          from: i + 1,
          context,
        });
        return;
      }
      act(this.play, whole, context);
    }
  }

  holds(check: RuleStep, context: Context): boolean {
    const kind = ifKind(check.type);
    if (kind === undefined) return false;
    const { play } = this;
    const whole: RuleStep = { ...defaultsOf(kind), ...check };
    switch (check.type) {
      case 'variable':
        return compare(
          play.value(String(whole['variable']), seatIn(play, context)),
          String(whole['is']),
          whole['value'],
        );
      case 'count':
        return compare(
          play.tagged(String(whole['tag'])).length,
          String(whole['is']),
          whole['value'],
        );
      case 'distance': {
        const most = Number(whole['metres']) ** 2;
        return this.who(whole['a'], context).some((a) =>
          this.who(whole['b'], context).some(
            (b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 <= most,
          ),
        );
      }
      case 'held':
        return (seatIn(play, context)?.input ?? play.input).held.has(String(whole['action']));
      case 'shown':
        return this.who(whole['who'], context).some((one) => one.shown);
      case 'chance':
        return play.chance() * 100 < Number(whole['percent']);
      case 'hour': {
        const hour = Number(play.world['hour']);
        const [a, b] = [Number(whole['from']), Number(whole['to'])];
        return a <= b ? hour >= a && hour <= b : hour >= a || hour <= b;
      }
      default:
        return false;
    }
  }

  /** Change a number, or three, a little each step. `thing` null is the world. */
  glide(thing: Thing | null, property: string, to: readonly number[], seconds: number): void {
    const from =
      thing === null
        ? [Number(this.play.world[property] ?? 0)]
        : property === 'position'
          ? [...thing.node.position]
          : [Number(this.play.read(thing, property) ?? 0)];
    const before = this.glides.findIndex((one) => one.thing === thing && one.property === property);
    if (before >= 0) this.glides.splice(before, 1);
    this.glides.push({ thing, property, from, to, seconds, time: 0 });
  }

  stepGlides(dt: number): void {
    for (let i = this.glides.length - 1; i >= 0; i -= 1) {
      const one = this.glides[i] as Glide;
      if (one.thing?.gone === true) {
        this.glides.splice(i, 1);
        continue;
      }
      one.time += dt;
      const t = Math.min(1, one.time / Math.max(1e-6, one.seconds));
      const eased = t * t * (3 - 2 * t);
      const at = one.to.map(
        (to, k) => (one.from[k] as number) + (to - (one.from[k] as number)) * eased,
      );
      if (one.thing === null) {
        const value = at[0] as number;
        /* Past midnight either way is an hour of the day again. */
        this.play.setWorld(
          one.property,
          one.property === 'hour' ? ((value % 24) + 24) % 24 : value,
        );
      } else if (one.property === 'position') {
        one.thing.node.setPosition(at[0] as number, at[1] as number, at[2] as number);
        (
          one.thing.memory.get('moveTo') as ((x: number, y: number, z: number) => void) | undefined
        )?.(at[0] as number, at[1] as number, at[2] as number);
      } else this.play.write(one.thing, one.property, at[0] as number);
      if (t >= 1) this.glides.splice(i, 1);
    }
  }

  /** Whether something with a tag touches a thing now. For scripts, which ask instead of waiting. */
  touches(thing: Thing, tag: string): boolean {
    watch(this.play, thing);
    for (const other of touching(thing).now) if (tag === '' || other.tags.has(tag)) return true;
    return false;
  }
}
