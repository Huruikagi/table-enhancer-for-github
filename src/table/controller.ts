/**
 * Owns DOM-independent table state transitions and subscriber notifications.
 * Browser effects and DOM projection belong to the mount runtime.
 */
import {
  createInitialTableViewState,
  type FreezeOptions,
  reduceTableViewState,
  type TableViewAction,
  type TableViewState,
} from "./state";

export type TableStateListener = (state: TableViewState, previousState: TableViewState) => void;

export type TableController = {
  readonly limits: FreezeOptions;
  getState: () => TableViewState;
  dispatch: (action: TableViewAction) => void;
  applyDefaultFreeze: (value: FreezeOptions) => void;
  beginFreezeDefaultRemoval: () => (value: FreezeOptions) => void;
  subscribe: (listener: TableStateListener) => () => void;
  destroy: () => void;
};

export function createTableController(limits: FreezeOptions): TableController {
  const listeners = new Set<TableStateListener>();
  let state = createInitialTableViewState();
  let isDestroyed = false;
  let freezeRevision = 0;

  const applyAction = (action: TableViewAction): void => {
    if (isDestroyed) {
      return;
    }

    const previousState = state;
    state = reduceTableViewState(state, action, limits);

    for (const listener of listeners) {
      listener(state, previousState);
    }
  };

  const applyFreezeAtRevision = (value: FreezeOptions, revision: number): void => {
    if (revision === freezeRevision) applyAction({ type: "freezeChanged", value });
  };

  return {
    limits,
    getState: () => state,
    dispatch: (action) => {
      if (action.type === "freezeChanged" || action.type === "reset") freezeRevision++;
      applyAction(action);
    },
    applyDefaultFreeze: (value) => applyFreezeAtRevision(value, 0),
    beginFreezeDefaultRemoval: () => {
      const revision = ++freezeRevision;
      return (value) => applyFreezeAtRevision(value, revision);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    destroy: () => {
      isDestroyed = true;
      listeners.clear();
    },
  };
}
