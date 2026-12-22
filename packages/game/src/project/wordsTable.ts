/**
 * Every word the player says by itself, on its screens and in its notices, as settings of the game: a game in another
 * language, or one that speaks in its own voice, changes them here. `{name}` and the like are filled in where they are said.
 */
import { filled, text } from './fields.ts';
import type { Field, Kind } from './fields.ts';
import type { ComponentData } from './types.ts';

const word = (name: string, label: string, value: string, help: string): Field =>
  text(name, label, value, help, { fold: 'Words of the menus' });

export const WORD_FIELDS: readonly Field[] = [
  word('wordPlay', 'Play', 'Play', 'The button of the first screen.'),
  word('wordPaused', 'Paused', 'Paused', 'Over the game while it is stopped.'),
  word('wordCarryOn', 'Carry on', 'Carry on', 'Back into the game.'),
  word('wordStartAgain', 'Start again', 'Start again', 'From the start of the scene.'),
  word('wordSoundOff', 'Sound off', 'Sound off', 'In the pause menu.'),
  word('wordSoundOn', 'Sound on', 'Sound on', 'In the pause menu, once it is off.'),
  word(
    'wordDetail',
    'Detail',
    'Detail: {level}',
    'In the pause menu: how finely the game is drawn. Pressed, the next.',
  ),
  word(
    'wordDetailAuto',
    'Detail: auto',
    'Auto',
    'As much as this machine holds, moved while it plays.',
  ),
  word('wordDetailLow', 'Detail: low', 'Low', 'The lightest.'),
  word('wordDetailMedium', 'Detail: medium', 'Medium', 'Between.'),
  word('wordDetailHigh', 'Detail: high', 'High', 'A desk’s.'),
  word(
    'wordDetailExtra',
    'Detail: extra high',
    'Extra high',
    'The finest of everything, for a desk with room.',
  ),
  word('wordGoOn', 'Go on', 'Go on', 'To the next scene, when one is won.'),
  word('wordAgain', 'Again', 'Again', 'Beside Go on.'),
  word('wordPlayAgain', 'Play again', 'Play again', 'When there is no next scene.'),
  word(
    'wordStages',
    'Choose a stage',
    'Choose a stage',
    'The button, and the title over the stages.',
  ),
  word('wordVersion', 'Version', 'Version {version}', 'Under every menu. Empty says nothing.'),
  word('wordTrouble', 'Cannot start', 'This game cannot start', 'When something in it is missing.'),
  word(
    'wordBroken',
    'Went wrong',
    'Something in it went wrong. The console says what.',
    'When it stops by itself.',
  ),
  word('wordAlone', 'Play alone', 'Play alone', 'For a game played by several.'),
  word('wordInvited', 'Invited', 'You are invited to a room.', 'Whoever came by a link reads it.'),
  word('wordName', 'Your name', 'Your name', 'Over the box for it.'),
  word('wordMakeRoom', 'Make a room', 'Make a room', 'For others to come into.'),
  word('wordJoin', 'Join', 'Join', 'Into a room, by its code.'),
  word(
    'wordCode',
    'Code of a room',
    'The code of a room',
    'What the box for a code is called by a screen reader.',
  ),
  word(
    'wordRoomNote',
    'How rooms work',
    'In a room your computers talk straight to each other where they can, so each can see the others’ internet address.',
    'Under the room buttons.',
  ),
  word('wordQuick', 'Quick match', 'Quick match', 'Finds somebody who looks for a game too.'),
  word('wordRanked', 'Ranked match', 'Ranked match', 'The same, for a place on the board.'),
  word(
    'wordLooking',
    'Looking',
    'Looking for somebody to play with…',
    'While nobody is found yet.',
  ),
  word(
    'wordCrowd',
    'How many look and play',
    '{waiting} looking, {playing} playing.',
    'Under that, with you among them.',
  ),
  word(
    'wordNobodyHere',
    'Nobody else is here',
    'Nobody else is here just now.',
    'On the first screen, where somebody can be found to play with.',
  ),
  word(
    'wordOthersHere',
    'Who else is here',
    '{others} more here: {waiting} looking, {playing} playing.',
    'The same, once somebody else has the game open. The player is in none of the three.',
  ),
  word('wordStop', 'Stop looking', 'Stop looking', 'Back to the first screen.'),
  word('wordFound', 'Found somebody', 'You play {name}.', 'Just before a match begins.'),
  word(
    'wordLeavesMatch',
    'Leaving loses',
    'Leaving now loses this match.',
    'In the menu of a ranked one.',
  ),
  word('wordAnother', 'Another match', 'Another match', 'After a match, with somebody new.'),
  word('wordSettling', 'Counting it', 'Counting the match…', 'Right after a ranked one.'),
  word('wordRating', 'Your rating', 'Your rating: {before} → {after}', 'Once it is counted.'),
  word(
    'wordChecking',
    'Being looked at',
    'You two do not agree on who won, so others look at it. It counts once they have.',
    'After a ranked match, seldom.',
  ),
  word('wordMaking', 'Making a room', 'Making a room…', 'While one is made.'),
  word('wordGoingIn', 'Going in', 'Going in…', 'While one is joined.'),
  word('wordBegin', 'Begin', 'Begin', 'For whoever starts the game for everybody.'),
  word(
    'wordReady',
    'Everybody here',
    'Begin when everybody is here.',
    'In a room, to whoever begins.',
  ),
  word(
    'wordReaching',
    'Reaching everybody',
    'Reaching everybody…',
    'While the computers find each other.',
  ),
  word(
    'wordSend',
    'Send the link',
    'Send somebody the link, or tell them the code.',
    'In a room with one person.',
  ),
  word(
    'wordWaitHost',
    'Waiting to begin',
    'Waiting for {name} to begin.',
    'To everybody else in a room.',
  ),
  word(
    'wordWaitNext',
    'Waiting to go on',
    'Waiting for {name} to go on.',
    'At the end, to everybody else.',
  ),
  word('wordCopy', 'Copy the link', 'Copy the link', 'Of a room.'),
  word('wordLeave', 'Leave', 'Leave', 'A room.'),
  word('wordYou', 'You', 'you', 'Beside one’s own name in a room.'),
  word('wordHere', 'How many are here', '{n} of {most} here.', 'Under who is in a room.'),
  word(
    'wordGoesOn',
    'The game goes on',
    'The game goes on',
    'The menu of a game that does not stop for it.',
  ),
  word('wordRoom', 'Room', 'Room {code}', 'Under that.'),
  word('wordCame', 'Came', '{name} is here', 'When somebody comes in.'),
  word('wordWent', 'Went', '{name} has left', 'When somebody goes.'),
  word(
    'wordWaiting',
    'Waiting for the others',
    'Waiting for the others…',
    'When the others are slow.',
  ),
];

const WORDS: Kind = { type: 'words', label: 'Words', help: '', fields: WORD_FIELDS };

/** Each word of a game, with what fills it. A word left empty says nothing. */
export function wordsOf(
  settings: Readonly<ComponentData>,
): (name: string, fill?: Readonly<Record<string, string | number>>) => string {
  const all = filled(WORDS, settings);
  return (name, fill = {}) =>
    String(all[name] ?? '').replace(/\{(\w+)\}/g, (whole, key: string) =>
      key in fill ? String(fill[key]) : whole,
    );
}
