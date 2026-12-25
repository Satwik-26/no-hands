// Kapi the capybara on a bike. help 3 to 0 is how much support is still bolted on.
const wheel = (x, y, r, spokes = 8) => `<g class="spin"><circle cx="${x}" cy="${y}" r="${r}" fill="var(--art-ink)"/><circle cx="${x}" cy="${y}" r="${r * .74}" fill="var(--art-tyre)"/>${Array.from({ length: spokes / 2 }, (_, i) => { const a = i * Math.PI / (spokes / 2), c = Math.cos(a) * r * .74, d = Math.sin(a) * r * .74; return `<path d="M${x - c} ${y - d}L${x + c} ${y + d}" stroke="var(--art-ink)" stroke-width="1.6"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${r * .16}" fill="var(--art-ink)"/></g>`;

const head = mood => `
  <path d="M116 62C112 38 124 22 144 22h26c12 0 19 8 19 20v11c0 12-8 19-20 19h-34c-10 0-17-3-19-10Z" fill="#a8683c"/>
  <path d="M166 22h4c12 0 19 8 19 20v11c0 12-8 19-20 19h-10c8-14 11-34 7-50Z" fill="#7d4a2b"/>
  <circle cx="183" cy="37" r="2.6" fill="#2b1608"/>
  ${mood === 'sad' ? '<path d="M172 61q6-5 12 0" stroke="#2b1608" stroke-width="3" fill="none" stroke-linecap="round"/>' : mood === 'wow' ? '<ellipse cx="177" cy="59" rx="6" ry="7" fill="#2b1608"/><path d="M172 62q5-5 10 0-2 4-5 4t-5-4Z" fill="#ff7d6b"/>' : '<path d="M169 57q8 7 16-1" stroke="#2b1608" stroke-width="3" fill="none" stroke-linecap="round"/>'}
  ${mood === 'wow' ? '<path d="M143 45q6-8 12 0" stroke="#2b1608" stroke-width="4" fill="none" stroke-linecap="round"/>' : `<g class="blink"><circle cx="149" cy="43" r="5.5" fill="#2b1608"/><circle cx="151" cy="41" r="1.9" fill="#fff"/></g>${mood === 'sad' ? '<path d="M141 34l12-4" stroke="#2b1608" stroke-width="3" stroke-linecap="round"/>' : ''}`}
  <ellipse cx="153" cy="57" rx="6" ry="3.6" fill="#e58a63" opacity=".8"/>
  <circle cx="121" cy="38" r="8" fill="#7d4a2b"/><circle cx="122" cy="39" r="4" fill="#d98c62"/>
  <path d="M116 31C117 10 131 0 146 0c16 0 27 11 28 27-18-4-39-3-58 4Z" fill="var(--art-hat)"/>
  <path d="M128 8c-6 5-9 12-10 21l9-3c0-7 1-13 5-20ZM147 1c-3 7-4 15-3 23h9c0-9-1-16-4-23Z" fill="#fff" opacity=".85"/>
  <path d="M113 33c19-8 42-9 63-4l1 5c-21-5-43-4-63 4Z" fill="var(--art-ink)"/>`;

export function kapi({ help = 0, mood = 'happy', up = false } = {}) {
  return `<svg class="kapi${up ? ' up' : ''}" viewBox="0 -14 214 200" aria-hidden="true">
  <ellipse cx="110" cy="174" rx="96" ry="7" fill="#000" opacity=".18"/>
  ${wheel(54, 140, 33)}${wheel(166, 140, 33)}
  <g fill="none" stroke="var(--art-bike)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M54 140h48L86 98M54 140l34-38h62l-48 38M150 98l16 42M150 98l-4-22"/><path d="M146 76h16" stroke="var(--art-ink)"/></g>
  ${help > 0 ? `<g class="${help === 1 ? 'loose' : ''}"><path d="M54 140l-14 22" stroke="var(--art-ink)" stroke-width="5"/>${wheel(38, help === 1 ? 156 : 162, 11, 4)}</g>` : ''}
  ${help > 2 ? `<path d="M166 140l14 22" stroke="var(--art-ink)" stroke-width="5"/>${wheel(184, 162, 11, 4)}` : ''}
  <circle cx="102" cy="140" r="9" fill="var(--art-ink)"/>
  <g class="bob">
  <path d="M70 94h30l-4 7H76Z" fill="var(--art-ink)"/>
  ${up ? '<g class="wave"><path d="M128 72L196 4" stroke="#7d4a2b" stroke-width="13" stroke-linecap="round"/></g>' : ''}
  <path d="M52 82c-3-22 14-40 42-42 24-1 40 9 40 28 0 20-16 31-44 31-22 0-36-4-38-17Z" fill="#a8683c"/>
  <path d="M52 82c2 13 16 17 38 17 28 0 44-11 44-31-14 14-52 22-82 14Z" fill="#8a532f"/>
  <path d="M88 90q26 4 18 26l-4 20h12" stroke="#7d4a2b" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  ${head(mood)}
  ${up ? '<g class="wave b"><path d="M104 66L78 0" stroke="#a8683c" stroke-width="13" stroke-linecap="round"/></g>' : '<path d="M116 74q14 16 36 3" stroke="#a8683c" stroke-width="13" fill="none" stroke-linecap="round"/>'}
  </g></svg>`;
}
export const face = mood => `<svg class="face" viewBox="106 -4 90 82" aria-hidden="true">${head(mood)}</svg>`;

export const scene = `<svg class="scene" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <circle cx="880" cy="215" r="150" fill="var(--sun)"/>
  <path d="M0 300C160 220 270 250 400 290S690 210 850 262s240 6 350-22v180H0Z" fill="var(--hill2)"/>
  <path d="M0 345c190-62 330-8 520-22s300-62 430-24 170 16 250-6v127H0Z" fill="var(--hill1)"/>
  <g fill="var(--hill1)"><path d="M96 316v-62h6v62ZM76 262q23-52 46 0-23 12-46 0ZM1080 300v-54h6v54ZM1063 252q20-46 40 0-20 10-40 0ZM1124 304v-40h5v40ZM1110 268q16-36 33 0-16 8-33 0Z"/></g>
  <rect y="356" width="1200" height="64" fill="var(--road)"/>
  <path class="dash" d="M-80 390H1290" stroke="var(--sky)" stroke-width="6" stroke-dasharray="44 36"/></svg>`;

// Skill marker: a wheel whose tyre fills up a quarter per step.
export function badge(step, solo, due) {
  const arc = i => { const a = (i * 90 - 84) * Math.PI / 180, b = (i * 90 - 6) * Math.PI / 180, p = t => `${50 + 41 * Math.cos(t)} ${50 + 41 * Math.sin(t)}`; return `<path d="M${p(a)}A41 41 0 0 1 ${p(b)}" stroke="${i < step ? 'var(--hot)' : 'var(--rim)'}"/>`; };
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="var(--node)"/><g fill="none" stroke-width="11">${solo ? '<circle cx="50" cy="50" r="41" stroke="var(--hot)"/>' : [0, 1, 2, 3].map(arc).join('')}</g>
  <circle cx="50" cy="50" r="31" fill="${solo ? 'var(--sky)' : 'var(--hub)'}"/>${solo ? '<path d="M35 51l11 11 20-23" fill="none" stroke="#241b4b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' : due ? '<path d="M50 33v18l11 8" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' : step ? '' : '<circle cx="50" cy="50" r="6" fill="var(--rim)"/>'}</svg>`;
}
