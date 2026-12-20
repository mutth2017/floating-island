/** Hand-drawn icons of the phase 2 screens. Fixed drawings only, never text from the player. */
const DRAWINGS = {
  coin: `<circle cx="24" cy="24" r="19" fill="#f3b229" stroke="#a8660f" stroke-width="2.5"/>
    <circle cx="24" cy="24" r="13.5" fill="#ffd45c" stroke="#d48d17" stroke-width="2"/>
    <path d="M24 15l2.8 5.8 6.3.8-4.6 4.4 1.2 6.2-5.7-3.1-5.7 3.1 1.2-6.2-4.6-4.4 6.3-.8z" fill="#f3a91f"/>
    <path d="M12 18a14 14 0 0 1 8-7" fill="none" stroke="#fff3c4" stroke-width="3" stroke-linecap="round"/>`,
  gear: `<path d="M21 5h6l1.3 5.2 3.6 1.5 4.6-2.8 4.3 4.3-2.8 4.6 1.5 3.6L44.500 22.500v5l-5 1.300-1.500 3.600 2.800 4.600-4.300 4.300-4.600-2.800-3.600 1.500L27 45h-6l-1.300-5-3.600-1.500-4.600 2.800-4.300-4.300 2.800-4.600-1.500-3.600-5-1.300v-5l5-1.300 1.500-3.600-2.800-4.600 4.300-4.300 4.600 2.800 3.600-1.500z" fill="#b98a5c" stroke="#6b4226" stroke-width="2.500" stroke-linejoin="round"/>
    <circle cx="24" cy="25" r="7" fill="#fff5e0" stroke="#6b4226" stroke-width="2.500"/>`,
  island: `<ellipse cx="24" cy="37" rx="20" ry="7" fill="#6cc3ea" stroke="#3a86b0" stroke-width="2"/>
    <path d="M8 35c2-7 9-9 16-9s14 3 16 9c-4 4-28 4-32 0z" fill="#efd08a" stroke="#6b4226" stroke-width="2"/>
    <path d="M11 32c3-5 8-6 13-6s11 2 13 6c-5 3-21 3-26 0z" fill="#8dbd4c"/>
    <path d="M19 30v-9M32 31v-6" stroke="#7a4a26" stroke-width="4" stroke-linecap="round"/>
    <circle cx="19" cy="14" r="9" fill="#5f9f3a" stroke="#3d6b24" stroke-width="2"/>
    <circle cx="32" cy="21" r="6" fill="#74b347" stroke="#3d6b24" stroke-width="2"/>`,
  quests: `<path d="M12 8h24v29c0 4-3 6-6 6H13" fill="#fbe7bd" stroke="#6b4226" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M12 8c-4 0-6 2-6 5s2 4 6 4z" fill="#e2b877" stroke="#6b4226" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M12 17v20c0 4-2 6-1 6h19c-3-1-4-3-4-6z" fill="#f4d79f" stroke="#6b4226" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M17 15h9M16 23h6M16 29h5" stroke="#a9784a" stroke-width="2.500" stroke-linecap="round"/>
    <path d="M32 13c-4 0-6 3-6 6 0 4 6 10 6 10s6-6 6-10c0-3-2-6-6-6z" fill="#e0552b" stroke="#8c2f12" stroke-width="2"/><circle cx="32" cy="19" r="2.200" fill="#fff3dc"/>`,
  town: `<path d="M33 9h6v10h-6z" fill="#b98a5c" stroke="#6b4226" stroke-width="2"/>
    <path d="M9 23h30v19H9z" fill="#fdebc8" stroke="#6b4226" stroke-width="2.500"/>
    <path d="M24 5L4 24l4 3L24 12l16 15 4-3z" fill="#e0603a" stroke="#8c2f12" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M20 42V31c0-5 8-5 8 0v11z" fill="#a9683a" stroke="#6b4226" stroke-width="2"/>
    <path d="M21 18h6v6h-6z" fill="#8fd3ee" stroke="#6b4226" stroke-width="2"/>
    <circle cx="9" cy="40" r="4.500" fill="#74b347" stroke="#3d6b24" stroke-width="2"/><circle cx="39" cy="40" r="4.500" fill="#74b347" stroke="#3d6b24" stroke-width="2"/>`,
  egg: `<path d="M24 4c9 0 15 13 15 23 0 10-7 17-15 17S9 37 9 27C9 17 15 4 24 4z" fill="#fff0d2" stroke="#6b4226" stroke-width="2.500"/>
    <g fill="#dba35f"><circle cx="19" cy="15" r="3.500"/><circle cx="31" cy="21" r="4"/><circle cx="17" cy="29" r="4.500"/><circle cx="29" cy="36" r="3.500"/></g>`,
  week: `<rect x="6" y="9" width="36" height="34" rx="5" fill="#fff5e0" stroke="#6b4226" stroke-width="2.500"/>
    <path d="M6 19v-5c0-3 2-5 5-5h26c3 0 5 2 5 5v5z" fill="#e0603a" stroke="#6b4226" stroke-width="2.500"/>
    <path d="M15 5v8M33 5v8" stroke="#6b4226" stroke-width="3.500" stroke-linecap="round"/>
    <path d="M24 22l2.700 5.500 6 .9-4.300 4.200 1 6-5.400-2.800-5.400 2.800 1-6-4.300-4.200 6-.9z" fill="#f7b733" stroke="#b3700f" stroke-width="1.500" stroke-linejoin="round"/>`,
  map: `<path d="M5 12l12-5 14 5 12-5v29l-12 5-14-5-12 5z" fill="#fbe7bd" stroke="#6b4226" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M17 7v29M31 12v29" stroke="#d9b27a" stroke-width="2.500"/>
    <path d="M10 31c4-8 8-2 12-7s5-6 9-4" fill="none" stroke="#a9683a" stroke-width="2.500" stroke-dasharray="3 4" stroke-linecap="round"/>
    <path d="M33 16l6 6m0-6l-6 6" stroke="#d1431a" stroke-width="3" stroke-linecap="round"/>`,
  compass: `<circle cx="24" cy="24" r="19" fill="#c98f55" stroke="#6b4226" stroke-width="2.500"/>
    <circle cx="24" cy="24" r="13.500" fill="#fff5e0" stroke="#6b4226" stroke-width="2"/>
    <path d="M33 15l-6 12-6-6z" fill="#e0552b"/><path d="M15 33l6-12 6 6z" fill="#4c9bc9"/>`,
  star: `<path d="M16 28l-5 15 7-3 4 6 3-14zM32 28l5 15-7-3-4 6-3-14z" fill="#e0603a"/>
    <circle cx="24" cy="20" r="16" fill="#f7b733" stroke="#b3700f" stroke-width="2.500"/>
    <path d="M24 10l3 6.300 7 .9-5.100 4.800 1.300 6.900-6.200-3.400-6.200 3.400 1.300-6.900-5.100-4.800 7-.9z" fill="#fff3c4"/>`,
  gift: `<path d="M8 22h32v21H8z" fill="#ee8f9c" stroke="#8c3a44" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M5 14h38v9H5z" fill="#f7a9b3" stroke="#8c3a44" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M20 14h8v29h-8z" fill="#f7b733" stroke="#b3700f" stroke-width="2"/>
    <path d="M24 14C16 14 11 9 14 6s9 1 10 8c1-7 7-11 10-8s-2 8-10 8z" fill="#f7b733" stroke="#b3700f" stroke-width="2.500" stroke-linejoin="round"/>`,
} as const

export type IconName = keyof typeof DRAWINGS

export function icon(name: IconName, className = ''): HTMLElement {
  const el = document.createElement('span')
  el.className = `icon ${className}`.trim()
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = `<svg viewBox="0 0 48 48" focusable="false">${DRAWINGS[name]}</svg>`
  return el
}
