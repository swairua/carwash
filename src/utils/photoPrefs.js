const mem = {};
export function getSkipPhotoPref(key) { return !!mem[key]; }
export function setSkipPhotoPref(key, value) { mem[key] = !!value; }
