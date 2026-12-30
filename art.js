// Původní postavičky: zelenina z dožínkové estrády.
(function () {
  const V = [
    { n: 'Rajče', b: '#e2452f', d: '#b52f1f', p: 'M60 28C22 26 8 52 10 82c2 30 24 44 50 44s48-14 50-44C112 52 98 26 60 28Z', top: '<path d="M60 32c-6-10-18-10-24-6 8 2 10 8 24 10 14-2 16-8 24-10-6-4-18-4-24 6Z" fill="#4c9a3f"/><path d="M60 30c0-8 2-12 6-16" stroke="#3b7a31" stroke-width="5" fill="none" stroke-linecap="round"/>' },
    { n: 'Mrkev', b: '#f08a2c', d: '#c96a16', p: 'M30 36c14-10 46-10 60 0 10 8 8 34 0 56-6 18-18 34-30 34S36 110 30 92c-8-22-10-48 0-56Z', top: '<path d="M60 32C44 26 40 12 42 4c10 4 14 10 16 18 0-10 0-16 4-22 6 8 6 14 4 22 4-8 10-12 18-14 0 12-8 20-24 24Z" fill="#5aa846"/>' },
    { n: 'Lilek', b: '#6d3f8f', d: '#4f2b6b', p: 'M60 26c-16 0-24 12-26 28-2 14-18 22-18 42 0 20 20 30 44 30s44-10 44-30c0-20-16-28-18-42-2-16-10-28-26-28Z', top: '<path d="M36 40c4-12 14-16 24-16s20 4 24 16c-8-2-10 4-14 4s-6-4-10-4-6 4-10 4-6-6-14-4Z" fill="#4c9a3f"/><path d="M60 26c0-8-2-12-6-16" stroke="#3b7a31" stroke-width="6" fill="none" stroke-linecap="round"/>' },
    { n: 'Kukuřice', b: '#f4cb3a', d: '#cf9f17', p: 'M60 16c24 0 32 30 32 58 0 32-12 52-32 52S28 106 28 74c0-28 8-58 32-58Z', top: '<path d="M30 60C10 76 10 108 34 126c10 2 16-2 18-6C36 106 30 84 30 60ZM90 60c20 16 20 48-4 66-10 2-16-2-18-6 16-14 22-36 22-60Z" fill="#6cb24f"/><path d="M52 18c-2-8-8-10-12-10M60 16c0-8 2-12 4-14M68 18c4-6 10-8 14-6" stroke="#c98a3a" stroke-width="4" fill="none" stroke-linecap="round"/>' },
    { n: 'Brokolice', b: '#8cc152', d: '#6a9a38', p: 'M36 52h48c-4 16 0 28 4 48 4 18-10 26-28 26s-32-8-28-26c4-20 8-32 4-48Z', top: '<g fill="#2f8a4a"><circle cx="32" cy="42" r="18"/><circle cx="60" cy="28" r="24"/><circle cx="88" cy="42" r="18"/><circle cx="46" cy="46" r="14"/><circle cx="74" cy="46" r="14"/></g><g fill="#3da65c"><circle cx="54" cy="20" r="6"/><circle cx="30" cy="36" r="5"/><circle cx="84" cy="36" r="5"/></g>' },
    { n: 'Cibule', b: '#efd9b4', d: '#cfa869', p: 'M60 18c4 16 50 26 50 64 0 30-24 44-50 44S10 112 10 82c0-38 46-48 50-64Z', top: '<path d="M60 20c-2-8-8-14-12-16M60 20c0-8 2-14 4-18M60 20c4-6 8-10 14-10" stroke="#9aa84a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M30 60c-8 16-8 40 2 54M90 60c8 16 8 40-2 54" stroke="#cfa869" stroke-width="3" fill="none"/>' },
    { n: 'Hřib', b: '#f3e4c8', d: '#cdb58c', p: 'M38 56h44c0 14 14 26 14 44 0 18-16 26-36 26s-36-8-36-26c0-18 14-30 14-44Z', top: '<path d="M60 10c34 0 52 20 52 38 0 10-22 14-52 14S8 58 8 48C8 30 26 10 60 10Z" fill="#8a4b2a"/><ellipse cx="42" cy="26" rx="12" ry="6" fill="#a9643d"/>' },
    { n: 'Paprika', b: '#3fa35b', d: '#2c7a42', p: 'M60 32c10-10 46-10 46 26 0 34-14 68-28 68-8 0-10-6-18-6s-10 6-18 6c-14 0-28-34-28-68 0-36 36-36 46-26Z', top: '<path d="M60 36c0-12 2-20 12-26" stroke="#7a9a3a" stroke-width="8" fill="none" stroke-linecap="round"/>' }
  ];
  function veg(i, mood) {
    const v = V[i] || V[0], dead = mood === 'dead';
    const b = dead ? '#4b4744' : v.b, d = dead ? '#2f2c2a' : v.d;
    const eye = (x, t) => dead ? `<path d="M${x - 6} 74l12 12M${x + 6} 74l-12 12" stroke="#f7ecd4" stroke-width="4" stroke-linecap="round"/>`
      : mood === 'win' ? `<path d="M${x - 8} 82q8-12 16 0" stroke="#2a1c18" stroke-width="4" fill="none" stroke-linecap="round"/>`
      : `<g class="eye"><circle cx="${x}" cy="80" r="${t}" fill="#fff"/><circle class="pup" cx="${x + (mood === 'scared' ? 0 : 2)}" cy="${mood === 'scared' ? 80 : 82}" r="${mood === 'scared' ? 3 : 5}" fill="#2a1c18"/></g>`;
    const mouth = dead ? '<path d="M50 106q10-8 20 0" stroke="#f7ecd4" stroke-width="4" fill="none" stroke-linecap="round"/>'
      : mood === 'scared' ? '<ellipse cx="60" cy="106" rx="8" ry="9" fill="#2a1c18"/>'
      : mood === 'win' ? '<path d="M44 98h32c0 12-6 18-16 18s-16-6-16-18Z" fill="#2a1c18"/><path d="M52 112q8-6 16 0-8 5-16 0Z" fill="#e8707a"/>'
      : `<path d="M${48 + i % 3} 102q12 ${6 + i % 4 * 2} 24-${i % 3}" stroke="#2a1c18" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    return `<svg viewBox="0 -2 120 140" aria-hidden="true"><path d="M44 122v12M76 122v12" stroke="${d}" stroke-width="7" stroke-linecap="round"/><path d="M18 92Q2 ${mood === 'scared' || mood === 'win' ? '80 6 60' : '100 8 114'}M102 92q16 ${mood === 'scared' || mood === 'win' ? '-12 12-32' : '8 10 22'}" stroke="${d}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="${v.p}" fill="${b}" stroke="${d}" stroke-width="3"/>${dead ? `<g style="filter:grayscale(1) brightness(.45)">${v.top}</g>` : v.top}${eye(45, 11 + i % 3)}${eye(75, 12 - i % 3)}${mouth}</svg>`;
  }
  const HEX = { red: '#e2452f', yellow: '#f4cb3a', blue: '#3b8fe0', green: '#4fb463', pink: '#f08ab8', white: '#f7ecd4', orange: '#f08a2c', violet: '#9a62c9' };
  const CZ = { red: 'červený', yellow: 'žlutý', blue: 'modrý', green: 'zelený', pink: 'růžový', white: 'bílý', orange: 'oranžový', violet: 'fialový' };
  function bomb(wires, live) {
    const n = wires.length, W = 420, gap = 320 / Math.max(1, n - 1);
    const ws = wires.map((w, i) => {
      const x = n === 1 ? 210 : 50 + gap * i, k = i % 2 ? 14 : -14, h = HEX[w.c];
      const path = w.cut ? `<path d="M${x} 62c${k} 14 ${k} 22 ${k + 4} 34M${x} 178c${-k} -14 ${-k} -22 ${-k - 4} -34" stroke="${h}" opacity=".45"/>` : `<path d="M${x} 62c${k * 2} 40 ${-k * 2} 76 0 116" stroke="${h}"/>`;
      return `<g class="wire${w.cut ? ' cut' : ''}" ${live && !w.cut ? `data-cut="${i}" role="button" tabindex="0" aria-label="Přestřihnout ${CZ[w.c]} drát"` : ''}><rect x="${x - gap / 2 + (n > 4 ? 0 : 0)}" y="50" width="${Math.min(gap, 90)}" height="140" fill="transparent" transform="translate(${gap > 90 ? (gap - 90) / 2 : 0} 0)"/><g fill="none" stroke-width="10" stroke-linecap="round">${path}</g></g>`;
    }).join('');
    return `<svg class="bomb" viewBox="0 0 ${W} 240"><rect x="16" y="14" width="388" height="52" rx="14" fill="#2b2320"/><rect x="16" y="174" width="388" height="52" rx="14" fill="#2b2320"/><g fill="#c9a24a">${wires.map((w, i) => { const x = n === 1 ? 210 : 50 + gap * i; return `<circle cx="${x}" cy="60" r="8"/><circle cx="${x}" cy="180" r="8"/>`; }).join('')}</g><text x="210" y="44" text-anchor="middle" class="btx">POZOR, VÝBUŠNÉ ZELÍ</text><circle class="led" cx="384" cy="36" r="6"/>${ws}</svg>`;
  }
  globalThis.ART = { veg, bomb, V, HEX, CZ };
})();
