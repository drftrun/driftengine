---
title: Rooms, matches and ranks
description: Rooms by a code, the quickest way between players, people who watch, quick matches, and ranked ones with ratings, boards and seasons.
packages: ['@driftengine/network']
plain: ['Milan']
---

# Rooms, matches and ranks

[Networking and rollback](networking.md) keeps two copies of a game the same. This chapter is about
what comes before that: how two people come to be in one game, and what is left of it afterwards.
Everything here is in `@driftengine/network`.

A game made of files has all of it without code: see [Play with others](../studio/online.md). This is
for a game whose [own code](../games/code-of-its-own.md) runs the page, or one that has nothing to do
with the Studio.

## Where it happens

```ts sample=snippets/meeting.ts#place
/** Where this game is played with others. The Studio hands one to `run(page)` as `page.online`. */
export const place: OnlinePlace = {
  relay: 'wss://play.driftengine.dev',
  game: 'my-game',
  code: new URL(location.href).searchParams.get('room'),
  watch: false,
  link: (code) => `https://my-game.example/?room=${code}`,
  /* Who is playing is known on the Studio alone, so nothing that counts is played anywhere else. */
  pass: () => Promise.resolve(null),
};

/** What decides how the game plays, and nothing that does not: not the number of a build. */
export const made = madeOf('rules 7', { rounds: 3, gravity: 9.81 });
```

An `OnlinePlace` says where the rooms are, which game this is, and how to invite somebody to it. On
DriftEngine Studio the page hands one to the game, and `page.online` is null for a game for one. `code`
is the room somebody was invited to, if a link brought them.

`made` is the part to think about. Two whose `made` differs never meet, because a game that is played
in step has to be the same on both computers. Make it of what decides how the game plays: its rules and
its numbers. Leave out what does not, such as the number of a build or a commit, or every update splits
the people who play into two halves that cannot find each other.

## A room

```ts sample=snippets/meeting.ts#room
export async function withAFriend(name: string, code: string | null): Promise<Room | null> {
  const options = { ...place, made, version: '1.4.0', name, most: 2, watchers: 8 };
  try {
    const room = code === null ? await Room.make(options) : await Room.join(options, code);
    show(`Send this to whoever should come: ${place.link(room.code)}`);
    room.listen({
      changed: () =>
        show(
          room
            .list()
            .map((one) => one.name)
            .join(' against '),
        ),
      said: (id, message) => show(`${room.people.get(id)?.name ?? ''}: ${String(message)}`),
      closed: show,
    });
    return room;
  } catch (error) {
    if (!(error instanceof NotLetIn)) throw error;
    /* `why` is for the program: 'full' is a room to watch instead. */
    if (error.why === 'full' && code !== null) return Room.watch(options, code);
    show(error.message);
    return null;
  }
}
```

`Room.make` makes a room and `Room.join` goes into one by its code, five letters that can be read out
loud. Whoever is refused gets a `NotLetIn`, with `why` for the program and a sentence for the person.

- `room.list()` is who plays, with a `seat` each: 0, 1 and so on. It is theirs for as long as they stay.
- `room.say(id, message)` sends something that can be JSON, once and in order. 0 is everybody. Use it
  for what happens now and then: who is ready, which character, a rematch. A message is at most
  `LONGEST_SAID` as JSON, just under 64 KB, and a longer one throws a `RangeError` where it is said.
- `room.listen` can be called by as many parts of a game as like, and answers how to stop.

**A room outlives its line.** Servers are restarted and telephones change networks. Whoever did not
mean to leave comes back within fifteen seconds as who they were, in the same seat, and the others are
told that they have gone only after that. Where two computers talk straight to each other the game does
not even stop.

## Playing in it

```ts sample=snippets/meeting.ts#session
export function begin(room: Room, hands: () => Uint8Array): (dt: number) => void {
  const fight = makeFight();
  const session = new LockstepSession({
    transport: room.transport(),
    loop: fight.loop,
    inputs: fight.inputs,
    self: room.seat,
    participants: 2,
    inputDelay: 2,
  });
  let tick = 0;
  return (dt) => {
    session.poll();
    /* The line stands still, and one more guess could not be taken back. Nothing is said for a tick that does not run. */
    if (session.waits(tick)) return;
    session.submit(tick, hands());
    session.advance(dt, tick);
    tick += 1;
  };
}
```

`room.transport()` is a `Transport` whose peers are the seats, so `self` of a session is `room.seat`.
It works at once, through the room. Meanwhile the computers try to reach each other, and what is sent
goes over to the straight way when there is one. `trip(seat)` is how long there and back takes, for a
game that shows it.

`waits` is what to ask before each tick. When nothing arrives, a session can guess for as many ticks as
its rewind reaches back, and one more could not be corrected when the real inputs come. Hold still then,
and go on when it says so. Ask it after `poll` and before `submit`: a tick that does not run has nothing
submitted for it.

## People who watch

**A game's state with its history may not fit in one message.** Where it does not, send what it is
made from: the inputs since the start, which a watcher replays. For a fighting game with three seconds
of rollback, a whole match of inputs was 14 KB where its state was more than 64 KB.

```ts sample=snippets/meeting.ts#watch
/** Whoever plays in the first seat tells somebody who comes to watch where the game stands. */
export function tellWatchers(room: Room, session: LockstepSession<Uint8Array>): void {
  room.listen({
    watched: (id) => {
      const { certain } = session;
      if (room.seat === 0 && certain !== null)
        room.say(id, { tick: certain.tick, state: [...certain.state] });
    },
  });
}

/** And whoever watches goes on from there. */
export function watchFrom(room: Room, from: { tick: number; state: number[] }) {
  const fight = makeFight();
  fight.snapshotter.restore(Uint8Array.from(from.state));
  fight.inputs.retain(from.tick);
  const session = new LockstepSession({
    transport: room.transport(),
    loop: fight.loop,
    inputs: fight.inputs,
    self: -1,
    participants: 2,
    inputDelay: 2,
    watching: true,
  });
  let { tick } = from;
  return (dt: number): void => {
    session.poll();
    /* Twice as fast while it is behind the players. */
    for (let i = 0; i < 2 && !session.waits(tick); i += 1) {
      session.advance(dt, tick);
      tick += 1;
    }
  };
}
```

`watchers` in the options of whoever makes the room says how many may watch. They have no seat, and the
room itself refuses whatever they would send to the players.

What the players send reaches them through the room, a tenth of a second at a time. So it costs a player
the same whether one watches or sixteen, and nobody who watches sees a player's internet address.

Somebody who comes in the middle needs to know where the game stands. `certain` is the newest state that
no late input can change, together with the tick it is the beginning of. Send both. A session with
`watching` goes on from there: it never guesses, and it waits for every input.

## A quick match

```ts sample=snippets/meeting.ts#find
export async function quickMatch(name: string, stop: AbortSignal): Promise<FoundMatch | null> {
  try {
    const found = await findMatch(place, {
      name,
      made,
      version: '1.4.0',
      kind: 'quick',
      tags: { from: 'Milan' },
      heard: ({ waiting, playing }) => show(`${waiting} looking, ${playing} playing`),
      signal: stop,
    });
    const [other] = found.others;
    show(`You play ${other?.name ?? 'somebody'}, ${other?.trip ?? 0} ms away`);
    return found;
  } catch (error) {
    if (!(error instanceof NoMatch)) throw error;
    if (error.why !== 'stopped') show(error.message);
    return null;
  }
}

/** The same numbers asked once, with nobody in line for them. */
export const crowdNow = (): ReturnType<typeof crowd> => crowd(place);
```

`findMatch` waits in line and answers with everybody in the room. It goes into the room by itself the
moment there is somebody, whatever your game is showing, because whoever does not come within ten
seconds is let go and the other waits on.

Who fits whom gets less strict with time. At first two are brought together when their `rating` is
within 100 of each other, and after forty seconds anybody will do. `far` is the longest way there and
back to look for at first, 120 ms unless you say otherwise. `heard` and `crowd` tell how many are
looking, how many play and how many are there, so that a menu can say it as it is.

## Who else is here

Two people open your page for playing with others at the same moment. Neither is in line yet, so each
reads that nobody is looking, and both leave. `attend` tells the service that somebody is on that page:

```ts sample=snippets/meeting.ts#attend
/** Call it when your page for playing with others opens, and what it answers when they leave it. */
export function lobbyOpens(): () => void {
  const left = new AbortController();
  attend(place, {
    heard: (now) => {
      if (now === null) show('The service cannot be reached.');
      else show(`${now.here - 1} others here, ${now.waiting} looking, ${now.playing} playing`);
    },
    signal: left.signal,
  });
  return () => left.abort();
}
```

`here` is everybody: whoever has the page open, whoever looks and whoever plays. The player is one of
them while they attend, so the others are one fewer. News of who is there is up to a second old, and in
return somebody who goes from the page into line is not seen to leave.

- **Stop it when they go into line or into a room.** They are counted there from then on, and would be
  counted twice.
- **It says nothing about them**, neither a name nor what they play, and brings nobody together with them.
- **A page that is open behind another counts too.** Stop it on `visibilitychange` if you want only
  those who are looking at it.
- **It comes back by itself** after a line that broke, and `heard` is told `null` until then.
- **A game made of files does it by itself**, on its first screen, wherever somebody can be found there.
- **A server of your own has to be 4.26.0 or newer.** An older one turns `attend` away, and there `here`
  is those who look and those who play.

## A match that counts

```ts sample=snippets/meeting.ts#ranked
export async function rankedMatch(name: string, fighter: string): Promise<FoundMatch> {
  return findMatch(place, { name, made, version: '1.4.0', kind: 'ranked', key: fighter, judge });
}

/** Two others do not agree on who won. Play their match again, without a picture, and say. */
function judge(log: Uint8Array, about: ToJudge): number | null {
  const fight = makeFight();
  show(`Looking at ${about.keys.join(' against ')}`);
  for (let tick = 0; tick * 2 < log.length; tick += 1) {
    for (const seat of [0, 1])
      fight.inputs.set(seat, tick, log.subarray(tick * 2 + seat, tick * 2 + seat + 1));
    fight.loop.advance(1 / 60, tick);
    fight.inputs.retain(tick - 8);
  }
  if (!fight.ended()) throw new Error('this match was never finished');
  return fight.winner();
}

export async function over(found: FoundMatch, fight: Fight, digest: string): Promise<void> {
  const said = await found.report({ winner: fight.winner(), log: fight.log(), digest });
  if (said.state === 'counted') show(`${said.before.rating} → ${said.after.rating}`);
  else show(said.state === 'checking' ? 'Others look at who won.' : said.why);
  found.room.leave();
}
```

Ranked matches are played on DriftEngine Studio, by people with an account. The first time, the Studio
asks them in a window of its own whether the game may know their name. A game never sees more of them
than that name and a number that is different in every game. Switch it on with `online.ranked` in
`game.json`, which takes two players.

- **Only matches that `findMatch` made count.** In a room that people come to by a code, they could agree
  on who wins.
- **Both say who won**, and it counts when they say the same. So does one who says that they lost. Whoever
  leaves before the end has lost, by the word of the room and not of the one who stayed.
- **Where the two do not agree**, the log decides. If both sent the same one, two others who are waiting
  for a match play it again with `judge`, and what they find is what happened. `judge` throws where the
  log does not come to an end, and then whoever left has lost. If the logs differ, it counts for
  nobody. The log is therefore confirmed inputs and nothing else, the same bytes on both computers, and
  512 KB at most.
- **A rating is Glicko-2**, and everybody begins at 1500. `key` is anything else the game keeps count of,
  such as a character, and each has a rating and a board of its own.
- **Seasons and floors** are `weeks` and `floors` in the same settings. A new season begins half of the
  way back to 1500. A floor that somebody reached is the least that is shown for them until it ends.

```ts sample=snippets/meeting.ts#board
export async function showBoard(fighter: string): Promise<void> {
  const { rows, season, pages } = await board(place, { key: fighter, page: 1 });
  show(`Season ${season}, page 1 of ${pages}`);
  for (const one of rows) show(`${one.place ?? ''}. ${one.name} ${one.rating}`);
}
```

`board` gives a page of who stands where, after five matches or more, and `standing` how this player
does. The Studio shows the same board on the game's page.

## A server of your own

`serveGame` and `keepRooms` of `@driftengine/game/rooms` keep rooms and quick matches on Node, with
nothing else to install. For any other server there are `RelayRoom` and `Lobby`, which are the whole of
it without a socket: hand them what arrives, and they say what to send. `RoomsKept` is both for every
game on one server, and `RoomsHere` is the same inside a page, for trying a game as two.
