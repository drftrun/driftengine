/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * `@driftengine/game/rooms`: keeping the rooms of a game that is played online, on a server of your own.
 *
 * `serveGame` is the whole of it for Node: it hands out a folder with a web build in it and keeps its rooms.
 * `keepRooms` adds rooms to a server that is there already, and `RelayRoom` is one room with no server in it, for
 * another kind of host.
 */
export { RelayRoom, readCode, roomCode } from '@driftengine/network';
export type {
  RelayHello,
  RelayMember,
  RelayRefusal,
  RelaySaid,
  RelaySocket,
} from '@driftengine/network';
export { keepRooms, serveGame } from './online/relayServer.ts';
