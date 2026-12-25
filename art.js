// Kapi the capybara on a bike. help 3 to 0 is how much support is still bolted on.
const wheel = (x, y, r, spokes = 8) => `<g class="spin"><circle cx="${x}" cy="${y}" r="${r}" fill="var(--art-ink)"/><circle cx="${x}" cy="${y}" r="${r * .74}" fill="var(--art-tyre)"/>${Array.from({ length: spokes / 2 }, (_, i) => { const a = i * Math.PI / (spokes / 2), c = Math.cos(a) * r * .74, d = Math.sin(a) * r * .74; return `<path d="M${x - c} ${y - d}L${x + c} ${y + d}" stroke="var(--art-ink)" stroke-width="1.6"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${r * .16}" fill="var(--art-ink)"/></g>`;

// The skull, then the darker blunt snout, the face, the ear, and a helmet that follows the skull with a strap around the ear.
const head = mood => `
  <path d="M110 50C108 30 120 15 140 14L181 21C195 23 202 30 202 41V55C202 67 194 74 181 74L136 77C120 77 111 66 110 50Z" fill="#a8683c"/>
  <path d="M173 19.6L181 21C195 23 202 30 202 41V55C202 67 194 74 181 74L166 75C178 59 181 38 173 19.6Z" fill="#7d4a2b"/>
  <ellipse cx="192" cy="34" rx="3.4" ry="2.4" transform="rotate(35 192 34)" fill="#2b1608"/>
  ${mood === 'sad' ? '<path d="M180 64q7-6 14-1" stroke="#2b1608" stroke-width="3" fill="none" stroke-linecap="round"/>' : mood === 'wow' ? '<ellipse cx="187" cy="59" rx="6" ry="7" fill="#2b1608"/><path d="M182 62q5-5 10 0-2 4-5 4t-5-4Z" fill="#ff7d6b"/>' : '<path d="M175 58q11 8 22-1" stroke="#2b1608" stroke-width="3" fill="none" stroke-linecap="round"/>'}
  ${mood === 'wow' ? '<path d="M151 39q6-8 12 0" stroke="#2b1608" stroke-width="4" fill="none" stroke-linecap="round"/>' : `<g class="blink"><circle cx="157" cy="37" r="5" fill="#2b1608"/><circle cx="158.8" cy="35.2" r="1.7" fill="#fff"/></g>${mood === 'sad' ? '<path d="M150 29l11-3" stroke="#2b1608" stroke-width="3" stroke-linecap="round"/>' : ''}`}
  <ellipse cx="156" cy="52" rx="6" ry="3.6" fill="#e58a63" opacity=".8"/>
  <path d="M114 36L131 58 143 26M131 58L141 77" stroke="var(--art-ink)" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
  <ellipse cx="127.5" cy="38" rx="7.5" ry="9" transform="rotate(-14 127.5 38)" fill="#7d4a2b"/><ellipse cx="128.5" cy="40" rx="3.6" ry="5" transform="rotate(-14 128.5 40)" fill="#e09a70"/>
  <path d="M105 41C99 14 116-6 141-7 160-7 172 4 174 22 158 20 146 21 136 25 124 29 114 36 105 41Z" fill="var(--art-hat)"/>
  <path d="M113 22C117 8 128 0 141-1M126 21C132 11 146 7 161 10" stroke="#fff" stroke-width="5.5" fill="none" stroke-linecap="round" opacity=".88"/>
  <path d="M105 40C114 35 124 29 136 25 147 21 159 20 175 22" stroke="var(--art-ink)" stroke-width="5" fill="none" stroke-linecap="round"/>`;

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
  ${up ? '<g class="wave"><path d="M134 64L207 -7" stroke="#7d4a2b" stroke-width="13" stroke-linecap="round"/></g>' : ''}
  <path d="M52 82c-3-22 14-40 42-42 24-1 40 9 40 28 0 20-16 31-44 31-22 0-36-4-38-17Z" fill="#a8683c"/>
  <path d="M52 82c2 13 16 17 38 17 28 0 44-11 44-31-14 14-52 22-82 14Z" fill="#8a532f"/>
  <path d="M88 90q26 4 18 26l-4 20h12" stroke="#7d4a2b" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <g transform="translate(2 -7)">${head(mood)}</g>
  ${up ? '<g class="wave b"><path d="M104 66L78 0" stroke="#a8683c" stroke-width="13" stroke-linecap="round"/></g>' : '<path d="M116 74q14 16 36 3" stroke="#a8683c" stroke-width="13" fill="none" stroke-linecap="round"/>'}
  </g></svg>`;
}
export const face = mood => `<svg class="face" viewBox="99 -11 107 92" aria-hidden="true">${head(mood)}</svg>`;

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
