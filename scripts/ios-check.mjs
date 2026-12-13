/**
 * Does the iOS host type-check, on a machine that has no Xcode?
 *
 * `packages/package/ios/DriftHost` is compiled by Xcode on a Mac, and no Mac is here. This compiles it
 * with the Swift compiler from its official container, against the stand-ins for UIKit and WebKit in
 * `scripts/fixtures/ios/`, and stops at the types: a misspelt label, a closure of the wrong shape or a
 * name that shadows another is found here rather than in the first build somebody else makes. It found
 * two such the day it was written, one of them as old as the host.
 *
 * **What it cannot find** is anything the stand-ins are wrong about, and anything a device does. A
 * declaration the host starts to use is added to them from Apple's documentation, not from the host.
 *
 * Not a `*.test.mjs`: it needs Docker and an image of three gigabytes.
 *
 *     node scripts/ios-check.mjs
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const IMAGE = 'swift:6.1';

/* The modules go to the container's own disk, so nothing is written into the repository. */
const SCRIPT = `
set -e
cd /tmp
swiftc -swift-version 5 -emit-module -module-name UIKit -parse-as-library /stubs/UIKit.swift
swiftc -swift-version 5 -emit-module -module-name WebKit -parse-as-library -I /tmp /stubs/WebKit.swift
swiftc -swift-version 5 -typecheck -warnings-as-errors -parse-as-library -module-name DriftHost \\
  -I /tmp /host/*.swift
`;

const { status, error } = spawnSync(
  'docker',
  [
    'run',
    '--rm',
    '-v',
    `${path.join(ROOT, 'scripts/fixtures/ios')}:/stubs:ro`,
    '-v',
    `${path.join(ROOT, 'packages/package/ios/DriftHost')}:/host:ro`,
    IMAGE,
    'bash',
    '-c',
    SCRIPT,
  ],
  { stdio: 'inherit' },
);
if (error !== undefined) throw new Error(`docker did not start: ${error.message}`);
console.log(status === 0 ? 'the iOS host type-checks' : 'the iOS host does not type-check');
process.exit(status ?? 1);
