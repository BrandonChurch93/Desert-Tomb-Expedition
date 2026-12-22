import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { sectionLoadRetry } from '../../core/sectionLoadRetry';

/**
 * Ruling 538ql: where a made file is tried once (capture, the film, tests), a made model or list that cannot be
 * read is a loud failure. The load it belongs to is rejected with the file's address and the reason, so the page
 * never comes ready, the run that asked for it ends, and no picture is written. Nothing made in code is drawn in
 * the file's place and no lighter model is left standing for it.
 *
 * Live play is not touched by anything here: while the scene's rule for asking again is set
 * (`sectionLoadRetry()`), every function below hands back exactly what it was given (Ruling 538pa, 538pg, 538qg:
 * the section is held, or the lighter made model stays, and the file is asked again without end).
 *
 * Outside a page (no `window`) no made file is read at all, and nothing here is loud.
 *
 * A test that needs the quiet path asks for it by name: `quietOneTryFallbacks(true)`, and puts it back after.
 */

/** A made model or list that was tried once and could not be read. */
export class MadeFileUnreadable extends Error {
  readonly file: string;
  readonly reason: string;

  constructor(file: string, cause: unknown) {
    const reason = reasonOf(cause);
    const address = plainAddress(file);
    super(`made file cannot be read: ${address} (${reason})`);
    this.name = 'MadeFileUnreadable';
    this.file = address;
    this.reason = reason;
  }
}

/** The address without its steps back up (`/architecture/../air/x.glb` is `/air/x.glb`), as the file is known. */
function plainAddress(file: string): string {
  let address = file;
  for (;;) {
    const shorter = address.replace(/\/[^/.][^/]*\/\.\.\//, '/');
    if (shorter === address) return address;
    address = shorter;
  }
}

function reasonOf(cause: unknown): string {
  if (cause instanceof MadeFileUnreadable) return cause.reason;
  if (cause instanceof Error) return cause.message || cause.name;
  if (typeof cause === 'string') return cause;
  // a loader's own event (a refused request has no words of its own)
  const type = (cause as { type?: unknown } | null | undefined)?.type;
  if (typeof type === 'string') return `the download ended with "${type}"`;
  return String(cause);
}

let quiet = false;

/**
 * The named flag of Ruling 538ql item 2. `true`: one try is quiet again, as it was before the ruling (a console
 * warning, the part left out or the code-made hall in its place), so that path stays under test. `false` (the
 * start): one try is loud. It has no say in live play.
 */
export function quietOneTryFallbacks(on: boolean): void {
  quiet = on;
}

/** True where an unreadable made file must fail loudly: in a page, one try (no rule for asking again), not quiet. */
export function oneTryIsLoud(): boolean {
  return !quiet && typeof window !== 'undefined' && sectionLoadRetry() === null;
}

/**
 * The read `read` of the made file at `file`. Loud one try: a failure is handed on as `MadeFileUnreadable`, with
 * the file's address and the reason. Anywhere else: `read` itself, untouched.
 */
export function readMadeFile<T>(file: string, read: Promise<T>): Promise<T> {
  if (!oneTryIsLoud()) return read;
  return read.catch((err: unknown): never => {
    throw err instanceof MadeFileUnreadable ? err : new MadeFileUnreadable(file, err);
  });
}

/**
 * For the place that used to pass over a failed read. Loud one try: throws, so the load fails; the failure of a
 * named file is handed on as it is, and any other is named after `file` where the place knows which file it was.
 * Anywhere else it does nothing and the place carries on as before.
 */
export function loudInOneTry(err: unknown, file?: string): void {
  if (!oneTryIsLoud()) return;
  if (err instanceof MadeFileUnreadable) throw err;
  if (file !== undefined) throw new MadeFileUnreadable(file, err);
}

/** A model reader whose failed read names its file in loud one try (`readMadeFile`); the same reader otherwise. */
export class MadeModelLoader extends GLTFLoader {
  override loadAsync(url: string, onProgress?: (event: ProgressEvent) => void): Promise<GLTF> {
    return readMadeFile(url, super.loadAsync(url, onProgress));
  }
}
