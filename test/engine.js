// The same engine file the app ships, run as a Node process.
import { spawn } from 'node:child_process';
import { Engine } from '../js/mistakes.js';

export function startEngine() {
  const p = spawn(process.execPath, [new URL('../vendor/stockfish/stockfish-19-lite-single.js', import.meta.url).pathname]);
  const engine = new Engine(cmd => p.stdin.write(cmd + '\n'));
  let buf = '';
  p.stdout.on('data', d => { buf += d; const i = buf.lastIndexOf('\n'); engine.receive(buf.slice(0, i)); buf = buf.slice(i + 1); });
  return { engine, stop: () => p.kill() };
}
