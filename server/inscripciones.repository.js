import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const key = createHash('sha256').update(project).digest('hex').slice(0, 16);
const folder = join(tmpdir(), 'crazy-running-pa3-' + key);
const file = join(folder, 'inscripciones.json');

export function leerInscripciones() {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export function guardarInscripcion(entry, entries) {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const pending = join(folder, 'inscripciones.tmp');

  writeFileSync(pending, JSON.stringify([entry, ...entries], null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });

  renameSync(pending, file);
}