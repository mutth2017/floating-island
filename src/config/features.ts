/** Phase 2 is off unless the URL has ?phase2=1, or VITE_PHASE2=1 is set while running the dev server. */
export function isPhase2On(search: string, env: { DEV?: boolean; VITE_PHASE2?: string }): boolean {
  return new URLSearchParams(search).get('phase2') === '1' || (env.DEV === true && env.VITE_PHASE2 === '1')
}

export const features = {
  phase2: isPhase2On(typeof location === 'undefined' ? '' : location.search, import.meta.env),
}
