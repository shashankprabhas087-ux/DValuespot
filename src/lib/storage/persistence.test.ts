import { beforeEach, describe, expect, it } from "vitest";
import {
  createEmptyPersistedState,
  loadPersistedState,
  savePersistedState,
  STORAGE_KEY,
  validatePersistedState,
} from "./persistence";

describe("persistence validation and recovery", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("validates well-formed persisted state and rejects incompatible versions/corrupt shapes", () => {
    const empty = createEmptyPersistedState();
    expect(validatePersistedState(empty)).toEqual(empty);
    expect(validatePersistedState(null)).toBeNull();
    expect(validatePersistedState({ ...empty, schemaVersion: 99 })).toBeNull();
    expect(validatePersistedState({ ...empty, users: "bad" })).toBeNull();
  });

  it("restores valid state and safely recovers from corrupt JSON in localStorage", () => {
    const valid = { ...createEmptyPersistedState(), sessionUserId: "usr-1" };
    savePersistedState(valid);
    const loaded = loadPersistedState();
    expect(loaded.corruptRecovered).toBe(false);
    expect(loaded.state.sessionUserId).toBe("usr-1");

    window.localStorage.setItem(STORAGE_KEY, "{not valid json!!!");
    const recovered = loadPersistedState();
    expect(recovered.corruptRecovered).toBe(true);
    expect(recovered.state.sessionUserId).toBeNull();
  });
});
