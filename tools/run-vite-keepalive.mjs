import { openSync, appendFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { cwd, execPath } from 'node:process';

const out = openSync('tmp-vite.log', 'a');
const err = openSync('tmp-vite.err.log', 'a');

const child = spawn(execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1'], {
  cwd: cwd(),
  stdio: ['pipe', out, err],
  windowsHide: true,
});

child.stdin.write('\n');
child.on('exit', (code, signal) => {
  appendFileSync('tmp-vite.err.log', `vite exited code=${code} signal=${signal}\n`);
});

setInterval(() => {}, 2147483647);
