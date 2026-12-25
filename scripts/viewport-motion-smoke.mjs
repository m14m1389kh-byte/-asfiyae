import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const net = readFileSync('src/scripts/net.ts', 'utf8');
const core = readFileSync('src/scripts/net-core.ts', 'utf8');
const ape = readFileSync('src/scripts/ape.ts', 'utf8');
const css = readFileSync('src/styles/global.css', 'utf8');

assert.doesNotMatch(net, /pointermove|pointerout|type:\s*'mouse'/, 'ambient background must not subscribe to pointer movement');
assert.doesNotMatch(core, /type:\s*'mouse'|mouse\.(x|y)|aim\.(x|y|k)|RADIUS/, 'network points and ribbons must not react to pointer coordinates');
assert.match(core, /حرکت مستقل و ازپیش‌تعیین‌شده/, 'network points must use autonomous motion');
assert.match(ape, /IntersectionObserver/, 'offscreen motion must be observed');
assert.match(ape, /main section/, 'all main content sections must be covered by viewport observation');
assert.match(css, /\.ape-offscreen[\s\S]*?animation-play-state:\s*paused\s*!important/, 'offscreen decorative animations must pause');
console.log('Viewport motion smoke test passed.');
