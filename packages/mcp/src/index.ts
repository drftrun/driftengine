/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * What the `driftengine-mcp` command serves, for a host that serves it some other way: an editor with the
 * tools in its own process, or a test that calls one without a client.
 */
export { main, serverFor } from './cli.ts';
export { Project, findProject } from './project.ts';
export { McpServer, serve } from './protocol.ts';
export type { CallContext, Content, Schema, ServerOptions, Tool, ToolResult } from './protocol.ts';
export { toolsFor } from './tools.ts';
export { ANNOUNCED } from './studio.ts';
export { inPage } from './frameProbe.ts';
export { MEASURE, MEASURE_FLAGS, quantile } from './measure.ts';
export type {
  LiveAbout,
  LiveAsk,
  LiveDraw,
  LiveEye,
  LiveGroup,
  LiveSaid,
  LiveValue,
} from './liveProtocol.ts';
