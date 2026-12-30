// Enter VR card pre-headset preparation controller.
// Subscribes to src/core/prepare.ts, shows "Preparing the tomb, NN%", and enables the
// Enter VR button when prepared or after 90 s ("Enter VR (still preparing)").
// Under webdriver, never deadlocks the Enter VR button.

export const XR_PREPARE_TIMEOUT_MS = 90_000;
export const XR_ENTER_LABEL = 'Enter VR';
export const XR_ENTER_STILL_PREPARING_LABEL = 'Enter VR (still preparing)';
export const XR_EXIT_LABEL = 'Exit VR';

export interface PrepareApi {
  prepareAllAreas: () => Promise<void>;
  onPrepareProgress: (cb: (fraction: number) => void) => () => void;
  isPrepared: () => boolean;
  isEnterVrAllowed?: () => boolean;
  isEarlyEnterVrAllowed?: () => boolean;
  onEnterVrAllowed?: (cb: (allowed: boolean) => void) => () => void;
}

export interface PrepareCardUiState {
  disabled: boolean;
  buttonLabel: string;
  /** Empty string when prepared (or no preparing line needed). */
  statusText: string;
  prepared: boolean;
  timedOut: boolean;
}

export interface PrepareCardController {
  start(): void;
  setLoadingUp(loadingUp: boolean): void;
  setInSession(inSession: boolean): void;
  getState(): PrepareCardUiState;
  dispose(): void;
}

export function formatPrepareStatus(fraction: number): string {
  const clamped = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  const pct = Math.round(clamped * 100);
  return `Preparing the tomb, ${pct}%`;
}

export function createPrepareCardController(opts: {
  prepare: PrepareApi;
  loadingUp: boolean;
  webdriver: boolean;
  timeoutMs?: number;
  onUpdate: (state: PrepareCardUiState) => void;
}): PrepareCardController {
  const timeoutMs = opts.timeoutMs ?? XR_PREPARE_TIMEOUT_MS;
  let loadingUp = opts.loadingUp;
  let inSession = false;
  let prepared = false;
  let allowed = false;
  let timedOut = false;
  let failed = false;
  let fraction = 0;
  let unsub: (() => void) | null = null;
  let unsubAllowed: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const computeState = (): PrepareCardUiState => {
    if (inSession) {
      return {
        disabled: false,
        buttonLabel: XR_EXIT_LABEL,
        statusText: '',
        prepared,
        timedOut,
      };
    }
    const earlyAllowed = Boolean(opts.prepare.isEarlyEnterVrAllowed?.());
    const readyToEnter = prepared || allowed || earlyAllowed || timedOut || failed || opts.webdriver;
    const disabled = loadingUp || !readyToEnter;
    const buttonLabel = !prepared && !failed && !earlyAllowed && (timedOut || allowed) ? XR_ENTER_STILL_PREPARING_LABEL : XR_ENTER_LABEL;
    const statusText = prepared || failed ? '' : formatPrepareStatus(Math.min(0.99, fraction));
    return { disabled, buttonLabel, statusText, prepared, timedOut };
  };

  const emit = () => {
    if (disposed) return;
    try {
      opts.onUpdate(computeState());
    } catch {
      // Never throw from UI sync callback
    }
  };

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const markPrepared = () => {
    prepared = true;
    allowed = true;
    fraction = 1;
    clearTimer();
    emit();
  };

  return {
    start(): void {
      if (disposed) return;
      try {
        prepared = Boolean(opts.prepare.isPrepared());
        if (prepared) {
          allowed = true;
          fraction = 1;
        } else if (opts.prepare.isEnterVrAllowed) {
          allowed = Boolean(opts.prepare.isEnterVrAllowed());
        }
      } catch {
        failed = true;
      }

      if (!prepared && !failed) {
        try {
          unsub = opts.prepare.onPrepareProgress((f) => {
            if (typeof f === 'number' && Number.isFinite(f)) {
              fraction = Math.min(1, Math.max(0, f));
            }
            if (safeIsPrepared(opts.prepare) || (!opts.prepare.onEnterVrAllowed && fraction >= 1)) {
              markPrepared();
            } else {
              emit();
            }
          });
        } catch {
          failed = true;
        }
      }

      if (!prepared && !failed && opts.prepare.onEnterVrAllowed) {
        try {
          unsubAllowed = opts.prepare.onEnterVrAllowed((ok) => {
            allowed = Boolean(ok);
            if (safeIsPrepared(opts.prepare)) {
              markPrepared();
            } else {
              emit();
            }
          });
        } catch {
          failed = true;
        }
      }

      if (!prepared && !failed && !opts.webdriver && !opts.prepare.onEnterVrAllowed) {
        timer = setTimeout(() => {
          timer = null;
          if (!prepared) {
            timedOut = true;
            emit();
          }
        }, timeoutMs);
      }

      emit();

      try {
        void Promise.resolve(opts.prepare.prepareAllAreas()).then(
          () => {
            markPrepared();
          },
          () => {
            failed = true;
            clearTimer();
            emit();
          },
        );
      } catch {
        failed = true;
        clearTimer();
        emit();
      }
    },
    setLoadingUp(up: boolean): void {
      loadingUp = up;
      emit();
    },
    setInSession(active: boolean): void {
      inSession = active;
      emit();
    },
    getState(): PrepareCardUiState {
      return computeState();
    },
    dispose(): void {
      disposed = true;
      clearTimer();
      try {
        unsub?.();
      } catch {
        // ignore
      }
      unsub = null;
      try {
        unsubAllowed?.();
      } catch {
        // ignore
      }
      unsubAllowed = null;
    },
  };
}

function safeIsPrepared(prepare: PrepareApi): boolean {
  try {
    return Boolean(prepare.isPrepared());
  } catch {
    return false;
  }
}
