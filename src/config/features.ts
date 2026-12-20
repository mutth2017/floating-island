/** Phase 2 is on for everyone. ?phase2=0 shows the phase 1 game again; nothing saved is lost either way. */
export function isPhase2On(search: string): boolean {
  return new URLSearchParams(search).get('phase2') !== '0'
}

export const features = {
  phase2: isPhase2On(typeof location === 'undefined' ? '' : location.search),
}
