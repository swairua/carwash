import LZString from "lz-string";

// StrictMode calls state initializers twice. Cache the first decoded link so
// the second call still gets the data even after the hash has been cleared.
let pendingHashState = null;

export const encodeState = (state) =>
  LZString.compressToEncodedURIComponent(JSON.stringify(state));

export const decodeState = (hash = "") => {
  const match = hash.match(/(?:^#|&)data=([^&]+)/);
  if (!match) return null;
  try {
    const json = LZString.decompressFromEncodedURIComponent(match[1]);
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
};

export const buildShareUrl = (state) => {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#data=${encodeState(state)}`;
};

export const readHashState = () => {
  if (pendingHashState !== null) return pendingHashState;
  const state = decodeState(window.location.hash);
  if (state) {
    pendingHashState = state;
    clearHash();
  }
  return state;
};

export const clearHash = () => {
  if (window.location.hash) {
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`
    );
  }
};

export const resetPendingHash = () => {
  pendingHashState = null;
};
