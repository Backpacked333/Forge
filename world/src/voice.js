// What the narrator says, by scene and by the line on screen when it is said.
// The key is the line itself, so a line that changes loses its voice instead of
// getting the wrong one; tests/voice.mjs lists any that no longer match.
// Each entry is [recording in assets/voice, the words].
export const voice={
};
export const spoken=(id,line)=>voice[id]?.[line];
