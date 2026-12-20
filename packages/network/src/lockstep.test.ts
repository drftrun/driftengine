/**
 * Two peers over an impaired link end up in the same world, and a session that cannot be made
 * correct stops rather than carrying on.
 *
 * The convergence test is differential: a lockstep pair against a single simulation given every
 * input on time. Asserting only that the two peers agree with *each other* would pass a pair that
 * agreed on the wrong answer, which is exactly what two peers running the same broken code do.
 */
import { describe, expect, it } from 'vitest';
import { savableMulberry32 } from '@driftengine/core';
import { World, defineComponent } from '@driftengine/entities';
import { InputLog } from './inputLog.ts';
import { LockstepSession } from './lockstep.ts';
import { LoopbackNetwork, type Impairment } from './loopback.ts';
import { RewindLoop } from './rewind.ts';
import type { Transport } from './transport.ts';
import { encodeInput } from './wire.ts';
import { combineSnapshotters, randomSnapshotter, worldSnapshotter } from './snapshotter.ts';

const Body = defineComponent('LBody', { x: 'f64', vx: 'f64' });
const FIXED_DT = 1 / 60;
const PARTICIPANTS = 2;

function makePeer(
  self: number,
  transport: ReturnType<LoopbackNetwork['open']> | null,
  redundancy?: number,
  rewindDepth = 24,
) {
  const world = new World();
  const rng = savableMulberry32(4242);
  const entities = [world.create(), world.create()];
  for (const e of entities) world.add(e, Body, { x: 0, vx: 0 });

  const inputs = new InputLog({ participants: PARTICIPANTS, depth: 64, inputBytes: 1 });
  const scratch = new Uint8Array(1);

  const step = (dt: number, tick: number): void => {
    for (let p = 0; p < PARTICIPANTS; p++) {
      inputs.into(p, tick, scratch);
      const e = entities[p] as number;
      const push = ((scratch[0] as number) & 1) === 1 ? 6 : -1;
      const vx = (world.read(e, Body, 'vx') as number) + push * dt + rng.next() * 1e-6;
      world.write(e, Body, 'vx', vx);
      world.write(e, Body, 'x', (world.read(e, Body, 'x') as number) + vx * dt);
    }
  };

  const loop = new RewindLoop({
    step,
    snapshotter: combineSnapshotters([worldSnapshotter(world), randomSnapshotter(rng)] as never[]),
    inputs,
    fixedDt: FIXED_DT,
    depth: rewindDepth,
  });

  const session =
    transport === null
      ? null
      : new LockstepSession({
          transport,
          loop,
          inputs,
          self,
          participants: PARTICIPANTS,
          inputDelay: 2,
          fingerprintEvery: 4,
          redundancy,
        });

  return { world, rng, entities, inputs, loop, session };
}

/** Participant 0 taps twice; participant 1 holds from tick 30. Neither is predictable by repeating. */
const input = (participant: number, tick: number): Uint8Array =>
  new Uint8Array([
    participant === 0
      ? (tick >= 12 && tick <= 15) || (tick >= 40 && tick <= 43)
        ? 1
        : 0
      : tick >= 30
        ? 1
        : 0,
  ]);

const INPUT_DELAY = 2;

type Inputs = (participant: number, tick: number) => Uint8Array;

function runPair(
  impairment: Impairment,
  ticks: number,
  redundancy?: number,
  rewindDepth?: number,
  inputs: Inputs = input,
) {
  const net = new LoopbackNetwork();
  const a = makePeer(0, net.open({ self: 0, seed: 11, impairment }), redundancy, rewindDepth);
  const b = makePeer(1, net.open({ self: 1, seed: 22, impairment }), redundancy, rewindDepth);

  for (let tick = 0; tick < ticks; tick++) {
    a.session?.poll();
    b.session?.poll();
    a.session?.submit(tick, inputs(0, tick));
    b.session?.submit(tick, inputs(1, tick));
    a.session?.advance(FIXED_DT, tick);
    b.session?.advance(FIXED_DT, tick);
    net.advance(1000 / 60);
  }
  return { a, b };
}

/**
 * One simulation told everything on time: the answer the pair must agree with.
 *
 * **It applies the same input delay**, because the delay is part of the game's rules and not part
 * of the networking. A player presses at tick *T* and the simulation acts on it at *T + delay* on
 * every peer, so a reference that acted immediately would be a different game — and comparing
 * against it would fail for a reason that has nothing to do with rollback. That mistake is what
 * this comment is here to stop somebody repeating.
 */
function runReference(ticks: number, inputs: Inputs = input) {
  const solo = makePeer(0, null);
  for (let tick = 0; tick < ticks; tick++) {
    /*
     * **The window is moved, exactly as a session moves it.** A log that is never told to forget
     * runs out at its depth and then *refuses* every write — correctly, and silently as far as a
     * caller ignoring the return value is concerned. This reference used zeros from tick 64 onward
     * for that reason and blamed the peers for the difference, which is the log's refusal working
     * and the harness not listening.
     */
    solo.inputs.retain(Math.max(0, tick - 20));
    for (let p = 0; p < PARTICIPANTS; p++) {
      if (tick < INPUT_DELAY) continue;
      const accepted = solo.inputs.set(p, tick, inputs(p, tick - INPUT_DELAY));
      expect(accepted || tick === 0, `reference input for tick ${tick} was refused`).toBe(true);
    }
    solo.loop.advance(FIXED_DT, tick);
  }
  return solo;
}

/**
 * The tick all three runs are compared at, and it is a *past* one on purpose.
 *
 * `digestOf` reads the ring slot, which holds the state as that tick began — final once every input
 * below it is confirmed. The newest tick is speculative on a peer and settled on the reference, so
 * comparing there would fail on healthy runs. Five ticks back is comfortably past the last
 * correction on every link tested here, and well inside the twenty-four-deep ring.
 */
function agreementTick(ticks: number): number {
  return ticks - 5;
}

describe('a lockstep session', () => {
  /**
   * **Differential, against a run that never networked anything.**
   *
   * Two peers agreeing with each other proves they ran the same code; agreeing with a reference
   * proves they ran it on the right inputs.
   */
  it('converges on the world a single simulation would have produced', () => {
    const ticks = 90;
    const { a, b } = runPair({ latencyMs: 40, jitterMs: 10 }, ticks);
    const reference = runReference(ticks);

    const at = agreementTick(ticks);
    expect(a.session?.status).toBe('running');
    expect(b.session?.status).toBe('running');
    expect(a.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
    expect(b.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
    /* And the digest is of something, rather than null on all three. */
    expect(reference.loop.digestOf(at)).not.toBe(null);
  });

  /**
   * **A control already held when the session starts.** Nobody publishes an input for the ticks
   * before the input delay has run out, so every peer has to guess them, and nothing ever arrives
   * to correct the guess. A peer guessed its *own* participant from the input it had just
   * submitted for a later tick, which the other peer cannot know, so a player holding a key on the
   * first tick split the two worlds and the first fingerprint halted the session. Neutral is the
   * one guess every peer can make alike, and it is what the reference has always used.
   */
  it('agrees from the first tick when a player is already holding a control', () => {
    const ticks = 60;
    const holding: Inputs = (participant, tick) =>
      participant === 1 ? new Uint8Array([1]) : input(participant, tick);
    const { a, b } = runPair({ latencyMs: 0 }, ticks, undefined, undefined, holding);
    const reference = runReference(ticks, holding);

    const at = agreementTick(ticks);
    expect(a.session?.reason).toBe('');
    expect(b.session?.reason).toBe('');
    expect(a.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
    expect(b.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
  });

  /**
   * Inside the input delay's budget nobody predicts, so nobody rewinds.
   *
   * Two ticks of delay is 33 ms; a 10 ms link fits inside it comfortably. If this ever starts
   * rewinding, the delay has stopped buying what the header says it buys.
   */
  it('does not rewind at all when the link fits inside the input delay', () => {
    const { a, b } = runPair({ latencyMs: 10 }, 60);
    expect(a.loop.stats.replays).toBe(0);
    expect(b.loop.stats.replays).toBe(0);
  });

  /** And past that budget it does rewind, and still lands in the right place. */
  it('rewinds on a link past the budget, and still converges', () => {
    const ticks = 90;
    const { a, b } = runPair({ latencyMs: 120, jitterMs: 30 }, ticks);
    const reference = runReference(ticks);

    const at = agreementTick(ticks);
    expect(a.loop.stats.replays).toBeGreaterThan(0);
    expect(a.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
    expect(b.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
  });

  it('survives loss, reordering and duplication and still converges', () => {
    const ticks = 120;
    const { a, b } = runPair(
      { latencyMs: 60, jitterMs: 25, loss: 0.15, reorder: 0.25, reorderMs: 50, duplicate: 0.05 },
      ticks,
    );
    const reference = runReference(ticks);

    const at = agreementTick(ticks);
    expect(a.session?.status).toBe('running');
    expect(a.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
    expect(b.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
  });

  /**
   * **The control for the test above, and it is what says redundancy is doing the work.**
   *
   * With one input per packet, a dropped one is gone: an input is only useful for the tick it
   * names, so asking for it again and waiting a round trip delivers it after that tick has passed.
   * The peer's world is then permanently different, and either the fingerprint exchange notices or
   * the worlds simply disagree. Either way it must not quietly converge, or the test above is
   * passing for a reason that has nothing to do with the feature.
   */
  it('does not survive the same loss without redundancy', () => {
    const ticks = 120;
    const impaired = {
      latencyMs: 60,
      jitterMs: 25,
      loss: 0.15,
      reorder: 0.25,
      reorderMs: 50,
      duplicate: 0.05,
    };
    const { a, b } = runPair(impaired, ticks, 1);
    const reference = runReference(ticks);

    const at = agreementTick(ticks);
    const halted = a.session?.status === 'halted' || b.session?.status === 'halted';
    const diverged =
      a.loop.digestOf(at) !== reference.loop.digestOf(at) ||
      b.loop.digestOf(at) !== reference.loop.digestOf(at);
    expect(halted || diverged).toBe(true);
  });

  /**
   * A planted divergence is caught, and the tick it names is the tick it began at.
   *
   * One peer's world is nudged directly, which is what a determinism bug looks like from the
   * outside: identical inputs, different state. The fingerprint exchange is the only thing that can
   * see it.
   */
  it('halts on a disagreement and names the tick', () => {
    const net = new LoopbackNetwork();
    const a = makePeer(0, net.open({ self: 0, seed: 11 }));
    const b = makePeer(1, net.open({ self: 1, seed: 22 }));

    for (let tick = 0; tick < 40; tick++) {
      a.session?.poll();
      b.session?.poll();
      a.session?.submit(tick, input(0, tick));
      b.session?.submit(tick, input(1, tick));
      /* At tick 20, peer b's world quietly becomes a different world. */
      if (tick === 20) b.world.write(b.entities[0] as number, Body, 'x', 999);
      a.session?.advance(FIXED_DT, tick);
      b.session?.advance(FIXED_DT, tick);
      net.advance(1000 / 60);
    }

    expect(a.session?.status).toBe('halted');
    expect(a.session?.desync?.tick).toBeGreaterThanOrEqual(20);
    expect(a.session?.desync?.ours).not.toBe(a.session?.desync?.theirs);
    expect(a.session?.reason).toMatch(/diverged at tick/);
  });

  /** The control for the test above: no nudge, no halt, over the same run. */
  it('does not halt when nothing diverges', () => {
    const { a, b } = runPair({}, 40);
    expect(a.session?.status).toBe('running');
    expect(b.session?.status).toBe('running');
    expect(a.session?.desync).toBe(null);
  });

  /**
   * An input too late to apply halts, rather than being dropped.
   *
   * A dropped one leaves this peer's world permanently different from the world that input
   * describes, and nothing local can repair it. Carrying on would show a plausible world with no
   * relationship to anybody else's.
   */
  it('halts when an input arrives past the rewind window', () => {
    const net = new LoopbackNetwork();
    const a = makePeer(0, net.open({ self: 0, seed: 1, impairment: { latencyMs: 2000 } }));
    const b = makePeer(1, net.open({ self: 1, seed: 2 }));

    /* Two seconds of one-way delay is 120 ticks, so a run has to be long enough for one of those
       inputs to actually arrive — outside a twenty-four-deep window, which is the point. */
    for (let tick = 0; tick < 200; tick++) {
      a.session?.poll();
      b.session?.poll();
      a.session?.submit(tick, input(0, tick));
      b.session?.submit(tick, input(1, tick));
      if (a.session?.status === 'running') a.session.advance(FIXED_DT, tick);
      if (b.session?.status === 'running') b.session.advance(FIXED_DT, tick);
      net.advance(1000 / 60);
    }

    expect(b.session?.status).toBe('halted');
    expect(b.session?.reason).toMatch(/rewind window/);
  });

  it('records the local input as well as sending it, so a peer does not predict its own controls', () => {
    const net = new LoopbackNetwork();
    const a = makePeer(0, net.open({ self: 0 }));
    net.open({ self: 1 });

    a.session?.submit(10, new Uint8Array([1]));
    expect(a.inputs.isConfirmed(0, 12)).toBe(true);
  });

  it('reports how far every input has been confirmed', () => {
    const { a } = runPair({ latencyMs: 20 }, 50);
    expect(a.session?.confirmed).toBeGreaterThan(30);
  });

  it('a halted session takes no further ticks', () => {
    const net = new LoopbackNetwork();
    const a = makePeer(0, net.open({ self: 0 }));
    net.open({ self: 1 });

    a.session?.advance(FIXED_DT, 0);
    a.session?.halt('by hand');
    a.session?.advance(FIXED_DT, 1);

    expect(a.loop.tick).toBe(0);
    expect(a.session?.status).toBe('halted');
  });
});

/**
 * **A copy of a tick this world has already applied is not evidence of anything.**
 *
 * Redundancy exists so a lost input arrives anyway, which means most of what a session receives is
 * a repeat of something it has. The guard for that asks the log whether the tick is confirmed, and
 * the log answers for the window it currently holds — a window the session itself moves forward
 * every tick, because everything below the oldest snapshot a rewind can reach is never needed
 * again. The moment retention passes a tick, a redundant copy of it reads as an input this peer
 * never had, and the session halts on a link that lost nothing.
 *
 * Reported from outside with a configuration that reaches it on the eleventh frame of every match.
 */
describe('a redundant copy of an applied tick', () => {
  /** The reported configuration: redundancy reaching further back than the rewind window does. */
  const REDUNDANCY = 8;
  const REWIND_DEPTH = 8;

  it('does not halt a session that lost nothing', () => {
    const { a, b } = runPair({ latencyMs: 60 }, 40, REDUNDANCY, REWIND_DEPTH);
    expect(a.session?.reason, 'peer 0').toBe('');
    expect(b.session?.reason, 'peer 1').toBe('');
    expect(a.session?.status).toBe('running');
    expect(b.session?.status).toBe('running');
  });

  /**
   * And the worlds are still right, which is the claim a status of `running` does not make on its
   * own: a session that skipped an input it needed would also be running.
   */
  it('and the pair still lands where a single simulation would have', () => {
    const ticks = 90;
    const { a, b } = runPair({ latencyMs: 60 }, ticks, REDUNDANCY, REWIND_DEPTH);
    const reference = runReference(ticks);
    const at = agreementTick(ticks);
    expect(reference.loop.digestOf(at)).not.toBe(null);
    expect(a.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
    expect(b.loop.digestOf(at)).toBe(reference.loop.digestOf(at));
  });
});

/**
 * **And the same copy after the peer went quiet long enough for retention to pass the watermark.**
 *
 * The session's own `confirmed` is what the log can currently say, and the log is asked for a window
 * the session keeps moving forward. When a peer stops sending for longer than the rewind window is
 * deep, retention walks past the last tick everybody had an input for and the live watermark drops
 * to nothing — while the world that was built from those inputs is still the world. A redundant copy
 * arriving on the peer's first packet back is then the reported halt again, on a session that is
 * about to recover.
 *
 * Driven by hand rather than over the loopback, because the point is a peer that says nothing for a
 * stretch and then says something old, which no static impairment produces.
 */
describe('a redundant copy after a silence', () => {
  /** A transport that delivers exactly what the test hands it, and remembers what was sent. */
  class Wire implements Transport {
    readonly state = 'open' as const;
    readonly self: number;
    private readonly inbox: Uint8Array[] = [];
    constructor(self: number) {
      this.self = self;
    }
    send(): void {}
    deliver(message: Uint8Array): void {
      this.inbox.push(message);
    }
    drain(into: (from: number, message: Uint8Array) => void): void {
      for (const m of this.inbox) into(1, m);
      this.inbox.length = 0;
    }
    close(): void {}
  }

  /** Peer 1's input for one tick, as it would ride in on a packet. */
  function packetFor(tick: number): Uint8Array {
    const out = new Uint8Array(32);
    const length = encodeInput(out, 1, tick, new Uint8Array([1]), 1, 1);
    expect(length).toBeGreaterThan(0);
    return out.subarray(0, length);
  }

  const SPEAKING = 20;
  const SILENT = 60;

  function runUntilSilence() {
    const wire = new Wire(0);
    const peer = makePeer(0, wire as never, 4, 8);
    const session = peer.session as NonNullable<typeof peer.session>;
    /*
     * Long enough that the rewind ring fills and retention starts: nothing is forgotten before
     * that, and the whole subject here is what forgetting does.
     */
    for (let tick = 0; tick < SPEAKING; tick++) {
      wire.deliver(packetFor(tick + INPUT_DELAY));
      session.poll();
      session.submit(tick, input(0, tick));
      session.advance(FIXED_DT, tick);
    }
    const applied = session.confirmed;
    /* Then peer 1 says nothing at all for longer than the rewind window is deep. */
    for (let tick = SPEAKING; tick < SILENT; tick++) {
      session.poll();
      session.submit(tick, input(0, tick));
      session.advance(FIXED_DT, tick);
    }
    return { session, applied, wire };
  }

  it('the live watermark really does fall behind what was applied', () => {
    const { session, applied } = runUntilSilence();
    expect(applied, 'ticks were confirmed before the silence').toBeGreaterThan(0);
    expect(session.confirmed, 'and the log can no longer say so').toBeLessThan(applied);
  });

  it('does not halt the session that is about to recover', () => {
    const { session, applied, wire } = runUntilSilence();
    /* The peer's first packet back carries a redundant copy of a tick this world already applied. */
    wire.deliver(packetFor(applied));
    session.poll();
    expect(session.reason).toBe('');
    expect(session.status).toBe('running');
  });

  /** And an old tick this world never had is still fatal, which is the half worth keeping. */
  it('still halts on an input for a tick it never had', () => {
    const { session, wire } = runUntilSilence();
    /*
     * Above the last tick peer 1 ever sent, so this world never had it, and far below the window
     * the log now holds, so it can never be applied either. Both halves are the halt's premise.
     */
    const neverHad = SPEAKING + INPUT_DELAY + 8;
    expect(neverHad, 'inside the silence').toBeLessThan(SILENT - 8);
    wire.deliver(packetFor(neverHad));
    session.poll();
    expect(session.status).toBe('halted');
    expect(session.reason).toMatch(/rewind window/);
  });
});

/** Two peers on a line that can be cut, each doing what `waits` says before a tick. */
function waitingPair(depth: number, waits = true) {
  const net = new LoopbackNetwork();
  let cut = false;
  const ends = [0, 1].map((self) => {
    const inner = net.open({ self, seed: self + 1, impairment: { latencyMs: 30 } });
    const kept: Uint8Array[] = [];
    const transport: Transport = {
      state: 'open',
      self,
      send: (to, message) => {
        /* A line that stands still loses nothing: it all arrives at once, later. */
        if (cut) kept.push(message.slice());
        else {
          for (const one of kept.splice(0)) inner.send(to, one);
          inner.send(to, message);
        }
      },
      drain: (into) => inner.drain(into),
      close: () => inner.close(),
    };
    const flush = (): void => {
      for (const one of kept.splice(0)) inner.send(-1, one);
    };
    return { peer: makePeer(self, transport as never, 4, depth), flush, tick: 0 };
  });
  const frame = (): void => {
    for (const one of ends) {
      const { session } = one.peer;
      session?.poll();
      if (waits && session?.waits(one.tick) === true) continue;
      session?.submit(one.tick, input(one.peer === ends[0]?.peer ? 0 : 1, one.tick));
      session?.advance(FIXED_DT, one.tick);
      one.tick += 1;
    }
    net.advance(1000 / 60);
  };
  return {
    ends,
    run(frames: number) {
      for (let i = 0; i < frames; i++) frame();
    },
    set cut(on: boolean) {
      cut = on;
      if (!on) for (const one of ends) one.flush();
    },
  };
}

describe('a line that stands still', () => {
  it('IS WAITED FOR AND NOT THE END: BOTH GO ON FROM THE SAME WORLD, and neither waits for good', () => {
    const pair = waitingPair(8);
    pair.run(40);
    const before = pair.ends.map((one) => one.tick);
    expect(before).toEqual([40, 40]);
    pair.cut = true;
    pair.run(120);
    /* What was confirmed, and as far past it as can be taken back. */
    for (const { tick } of pair.ends) expect(tick).toBeLessThanOrEqual(40 + 8 + 2);
    pair.cut = false;
    pair.run(60);
    const [a, b] = pair.ends;
    expect([a?.peer.session?.reason, b?.peer.session?.reason]).toEqual(['', '']);
    expect(a?.tick).toBeGreaterThan(90);
    const at = Math.min(a?.tick ?? 0, b?.tick ?? 0) - 6;
    expect(a?.peer.loop.digestOf(at)).toBe(b?.peer.loop.digestOf(at));
    expect(a?.peer.loop.digestOf(at)).toBe(runReference(at + 4).loop.digestOf(at));
  });

  it('ends it for a pair that does not ask', () => {
    const pair = waitingPair(8, false);
    pair.run(40);
    pair.cut = true;
    pair.run(120);
    pair.cut = false;
    pair.run(60);
    expect(pair.ends.map((one) => one.peer.session?.status)).toEqual(['halted', 'halted']);
  });

  it('the first word for a tick stands, whoever says it twice', () => {
    const net = new LoopbackNetwork();
    const a = makePeer(0, net.open({ self: 0 }));
    const b = makePeer(1, net.open({ self: 1 }));
    a.session?.submit(0, new Uint8Array([1]));
    a.session?.submit(0, new Uint8Array([0]));
    net.advance(1);
    b.session?.poll();
    const out = new Uint8Array(1);
    for (const one of [a, b]) {
      one.inputs.into(0, INPUT_DELAY, out);
      expect(out[0]).toBe(1);
    }
  });
});

describe('somebody who watches', () => {
  const watcher = (net: LoopbackNetwork, depth = 24) => {
    const peer = makePeer(0, null, undefined, depth);
    const session = new LockstepSession({
      transport: net.open({ self: 9 }),
      loop: peer.loop,
      inputs: peer.inputs,
      self: -1,
      participants: PARTICIPANTS,
      inputDelay: INPUT_DELAY,
      fingerprintEvery: 4,
      watching: true,
    });
    return { ...peer, session, tick: 0 };
  };
  const play = (net: LoopbackNetwork, ticks: number, each: () => void): void => {
    const peers = [0, 1].map((self) => makePeer(self, net.open({ self, seed: self + 1 })));
    for (let tick = 0; tick < ticks; tick++) {
      for (const [self, one] of peers.entries()) {
        one.session?.poll();
        one.session?.submit(tick, input(self, tick));
        one.session?.advance(FIXED_DT, tick);
      }
      net.advance(1000 / 60);
      each();
    }
  };

  it('SEES THE SAME WORLD AS THE PLAYERS, with no guess, also after looking away for longer than its log is', () => {
    const net = new LoopbackNetwork();
    const one = watcher(net);
    let frame = 0;
    const look = (): void => {
      frame += 1;
      /* Two seconds away, and then three ticks a frame until it is with them again. */
      if (frame > 20 && frame < 140) return;
      one.session.poll();
      for (let i = 0; i < 3 && !one.session.waits(one.tick); i++) {
        one.session.advance(FIXED_DT, one.tick);
        one.tick += 1;
        one.session.poll();
      }
    };
    play(net, 260, look);
    for (let i = 0; i < 20; i++) look();
    expect([one.session.status, one.session.reason]).toEqual(['running', '']);
    expect(one.tick).toBeGreaterThan(255);
    expect(one.loop.stats.replays).toBe(0);
    expect(one.loop.digestOf(250)).toBe(runReference(255).loop.digestOf(250));
  });

  /* About when what the other presses changes, so that some of what has run was a wrong guess. */
  it.each([31, 32, 33, 34, 35, 36, 37, 44, 60])(
    'COMES IN THE MIDDLE WITH A STATE THAT IS CERTAIN, and sees the same world from there on (%i)',
    (joins) => {
      const net = new LoopbackNetwork();
      const peers = [0, 1].map((self) =>
        makePeer(self, net.open({ self, seed: self + 1, impairment: { latencyMs: 60 } })),
      );
      let late: ReturnType<typeof watcher> | null = null;
      for (let tick = 0; tick < 200; tick++) {
        for (const [self, one] of peers.entries()) {
          one.session?.poll();
          one.session?.submit(tick, input(self, tick));
          one.session?.advance(FIXED_DT, tick);
        }
        net.advance(1000 / 60);
        /* Asked between two ticks, with news in hand that nothing was made of yet. */
        for (const one of peers) one.session?.poll();
        if (tick === joins) {
          const certain = peers[0]?.session?.certain;
          const from = certain?.tick ?? 0;
          expect(from).toBeGreaterThan(joins - 10);
          expect(from).toBeLessThanOrEqual(joins);
          late = watcher(net);
          const state = certain?.state as unknown as [never, never];
          worldSnapshotter(late.world).restore(state[0]);
          randomSnapshotter(late.rng).restore(state[1]);
          late.inputs.retain(from);
          late.tick = from;
          /* And what is in that state already, which a room cannot know it has. */
          const bytes = new Uint8Array(32);
          const old = net.open({ self: 7 });
          old.send(9, bytes.slice(0, encodeInput(bytes, 1, from - 9, new Uint8Array(4), 1, 4)));
          /* What was on the way before it came, as a room sends it again. */
          for (let at = from; at <= tick + INPUT_DELAY; at++)
            for (const self of [0, 1])
              if (!late.inputs.isConfirmed(self, at))
                late.inputs.set(
                  self,
                  at,
                  at < INPUT_DELAY ? new Uint8Array(1) : input(self, at - INPUT_DELAY),
                );
        }
        if (late === null) continue;
        late.session.poll();
        while (!late.session.waits(late.tick)) {
          late.session.advance(FIXED_DT, late.tick);
          late.tick += 1;
        }
      }
      expect([late?.session.status, late?.session.reason]).toEqual(['running', '']);
      expect(late?.tick).toBeGreaterThan(190);
      expect(late?.loop.digestOf(185)).toBe(runReference(190).loop.digestOf(185));
    },
  );

  it('a state is never said to be of a tick that has not run, however much is known already', () => {
    const net = new LoopbackNetwork();
    const peers = [0, 1].map((self) => makePeer(self, net.open({ self, seed: self + 1 })));
    expect(peers[0]?.session?.certain).toBeNull();
    for (let tick = 0; tick < 30; tick++) {
      for (const [self, one] of peers.entries()) {
        one.session?.poll();
        one.session?.submit(tick, input(self, tick));
        one.session?.advance(FIXED_DT, tick);
      }
      net.advance(1000 / 60);
      for (const one of peers) one.session?.poll();
    }
    const [one] = peers;
    expect(one?.session?.known).toBe(31);
    expect(one?.session?.certain?.tick).toBe(29);
    expect(one?.session?.certain?.state).toBe(one?.loop.stateAt(29));
  });

  it('is told when its world is not theirs', () => {
    const net = new LoopbackNetwork();
    const one = watcher(net);
    const [first] = one.entities;
    play(net, 60, () => {
      one.session.poll();
      if (one.session.waits(one.tick)) return;
      if (one.tick === 20) one.world.write(first as number, Body, 'x', 99);
      one.session.advance(FIXED_DT, one.tick);
      one.tick += 1;
    });
    expect(one.session.status).toBe('halted');
    /* Tick 20 began with it, and is one that is compared. */
    expect(one.session.desync?.tick).toBe(20);
  });
});

describe('comparing worlds', () => {
  /** A pair whose second world is broken at a tick, on a line as long as is said. */
  const broken = (latencyMs: number, digest?: (of: string) => string) => {
    const net = new LoopbackNetwork();
    const peers = [0, 1].map((self) => {
      const inputs = new InputLog({ participants: 2, depth: 64, inputBytes: 1 });
      const state = { x: 0 };
      const hex = (x: number): string => (x >>> 0).toString(16).padStart(16, '0');
      const loop = new RewindLoop<{ x: number }>({
        step: (_, tick) => {
          state.x += tick === 30 && self === 1 ? 2 : 1;
        },
        snapshotter: {
          create: () => ({ x: 0 }),
          save: (into) => void (into.x = state.x),
          restore: (from) => void (state.x = from.x),
          digest: (from) => (digest ?? ((one) => one))(hex(from.x)),
        },
        inputs,
        fixedDt: FIXED_DT,
        depth: 8,
      });
      const transport = net.open({ self, impairment: { latencyMs: self === 0 ? latencyMs : 0 } });
      return new LockstepSession({
        transport,
        loop,
        inputs,
        self,
        participants: 2,
        inputDelay: 14,
      });
    });
    for (let tick = 0; tick < 200; tick++) {
      for (const one of peers) {
        one.poll();
        one.submit(tick, new Uint8Array(1));
        one.advance(FIXED_DT, tick);
      }
      net.advance(1000 / 60);
    }
    return peers;
  };

  it('BOTH FIND IT, however far behind the other’s word is: what was said is kept, and what comes early too', () => {
    for (const one of broken(200)) expect(one.desync?.tick).toBe(32);
  });

  it('A DIGEST THAT CANNOT BE SENT STOPS THE SESSION, and says what one is', () => {
    for (const wrong of [(of: string) => of.slice(3), (of: string) => `zz${of.slice(2)}`]) {
      const [one] = broken(0, wrong);
      expect(one?.status).toBe('halted');
      expect(one?.reason).toContain('sixteen hexadecimal digits');
    }
  });
});
