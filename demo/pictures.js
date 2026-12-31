/** Flat product drawings, so the demo has pictures without borrowing anybody's photos. */
const INK = '#20242c'
const WHITE = '#ffffff'

const rect = (x, y, w, h, r, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`
const circle = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`
const line = (d, stroke, width) => path(d, 'none', `stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`)
/** The shop's mark: a capital gamma. */
const mark = (x, y, size, fill) => path(`M${x} ${y}h${size * 0.7}v${size * 0.22}h${-size * 0.46}v${size * 0.78}h${-size * 0.24}z`, fill)

const SHIRT = 'M300 130 L190 180 L130 300 L205 335 L235 285 L235 490 L565 490 L565 285 L595 335 L670 300 L610 180 L500 130 C480 180 320 180 300 130z'

// each drawing sits on an 800 x 600 background; c is the product colour, d its darker shade
const DRAWINGS = {
  tshirt: (c, d) => path(SHIRT, c) + line('M300 130 C320 180 480 180 500 130', d, 14) + mark(372, 250, 90, WHITE),
  hoodie: (c, d) =>
    path('M300 150 L190 195 L120 440 L200 465 L235 340 L235 510 L565 510 L565 340 L600 465 L680 440 L610 195 L500 150z', c) +
    path('M290 160 C290 60 510 60 510 160 C480 230 320 230 290 160z', d) + path('M330 155 C340 100 460 100 470 155 C450 195 350 195 330 155z', INK) +
    line('M365 200 V290 M435 200 V290', WHITE, 8) + path('M310 390 H490 L525 480 H275z', d) + mark(385, 310, 50, WHITE),
  cap: (c, d) =>
    path('M210 360 C210 180 330 140 420 140 C530 140 610 220 610 360z', c) + path('M560 330 C660 330 730 370 740 415 C640 385 500 380 210 385 V345z', d) +
    circle(415, 138, 14, d) + line('M415 150 C370 200 350 270 350 345', d, 5) + mark(425, 220, 85, WHITE),
  socks: (c, d) => {
    const sock = `${path('M0 0 H110 V230 C110 270 200 270 215 320 C225 370 190 390 150 390 H60 C20 390 0 360 0 320z', c)}${rect(-6, -10, 122, 50, 10, d)}${rect(0, 80, 110, 22, 0, WHITE)}${rect(0, 125, 110, 22, 0, WHITE)}`
    return `<g transform="translate(200 110)">${sock}</g><g transform="translate(400 110)">${sock}</g>`
  },
  mug: (c, d) => line('M520 230 C640 220 640 400 515 390', d, 38) + rect(250, 160, 280, 310, 36, c) + rect(250, 160, 280, 36, 18, d) + mark(350, 260, 110, WHITE),
  bottle: (c, d) => rect(350, 70, 100, 70, 16, INK) + rect(362, 130, 76, 34, 0, d) + path('M310 230 C310 180 360 165 362 160 H438 C440 165 490 180 490 230 V500 C490 520 475 535 455 535 H345 C325 535 310 520 310 500z', c) + rect(310, 420, 180, 24, 0, d) + mark(370, 270, 90, WHITE),
  tumbler: (c, d) => rect(280, 100, 240, 48, 18, INK) + line('M440 100 L465 40', d, 16) + path('M295 148 H505 L475 520 C474 530 465 535 455 535 H345 C335 535 326 530 325 520z', c) + path('M306 280 H494 L486 380 H314z', d) + mark(372, 295, 70, WHITE),
  glasses: (c, d) => {
    const glass = `${path('M0 0 H170 L150 290 C149 305 140 310 128 310 H42 C30 310 21 305 20 290z', WHITE, 'opacity=".75"')}${path('M9 120 H161 L150 280 C149 292 142 298 128 298 H42 C28 298 21 292 20 280z', c)}${line('M30 30 L42 230', WHITE, 9)}`
    return `<g transform="translate(200 150)">${glass}</g><g transform="translate(430 150)">${glass}</g>${circle(515, 330, 16, d)}${circle(290, 360, 16, d)}`
  },
  tote: (c, d) => line('M320 240 C320 90 480 90 480 240', d, 24) + path('M230 220 H570 L600 520 H200z', c) + mark(355, 300, 130, d),
  backpack: (c, d) => line('M345 130 C345 70 455 70 455 130', INK, 22) + path('M250 240 C250 140 320 115 400 115 C480 115 550 140 550 240 V500 C550 522 535 535 515 535 H285 C265 535 250 522 250 500z', c) + rect(222, 330, 40, 150, 18, d) + rect(538, 330, 40, 150, 18, d) + rect(290, 330, 220, 165, 26, d) + line('M315 370 H485', WHITE, 9) + line('M290 250 C340 220 460 220 510 250', d, 9) + mark(380, 165, 50, WHITE),
  sleeve: (c, d) => rect(200, 130, 400, 60, 12, '#b9c0ca') + rect(170, 170, 460, 310, 30, c) + line('M200 215 H600', d, 10) + circle(585, 215, 14, WHITE) + mark(360, 275, 110, WHITE),
  pouch: (c, d) => rect(200, 200, 400, 250, 34, c) + rect(200, 235, 400, 30, 0, d) + line('M215 250 H585', WHITE, 6) + rect(570, 242, 20, 80, 10, INK) + mark(365, 310, 90, WHITE),
  notebook: (c, d) => rect(285, 95, 270, 420, 12, WHITE) + rect(265, 85, 270, 420, 14, c) + rect(265, 85, 46, 420, 14, d) + rect(480, 85, 18, 420, 0, INK) + mark(360, 220, 110, WHITE),
  pens: (c, d) => [[270, c], [350, d], [430, INK], [510, c]].map(([x, fill]) => rect(x - 18, 170, 36, 290, 8, fill) + rect(x - 18, 120, 36, 70, 14, d) + rect(x + 10, 130, 10, 100, 5, WHITE) + path(`M${x - 18} 460 H${x + 18} L${x + 4} 510 H${x - 4}z`, '#c9ced6')).join(''),
  calendar: (c, d) => path('M170 500 L220 150 H580 L630 500z', d) + rect(205, 140, 390, 320, 14, WHITE) + rect(205, 140, 390, 80, 14, c) + [270, 350, 450, 530].map((x) => rect(x - 6, 115, 12, 50, 6, INK)).join('') + [0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4, 5].map((k) => rect(235 + k * 57, 245 + r * 50, 38, 32, 6, r === 1 && k === 3 ? c : '#e4e7ec')).join('')).join(''),
  stickers: (c, d) => circle(290, 230, 100, WHITE) + circle(290, 230, 86, c) + mark(258, 185, 90, WHITE) + `<g transform="rotate(-10 510 220)">${rect(410, 150, 200, 140, 30, WHITE)}${rect(422, 162, 176, 116, 22, d)}${line('M460 220 H560', WHITE, 14)}</g>` + `<g transform="rotate(8 400 420)">${rect(290, 340, 220, 150, 75, WHITE)}${rect(303, 353, 194, 124, 62, INK)}${mark(378, 380, 70, c)}</g>`,
  earbuds: (c, d) => [280, 520].map((x, i) => rect(x - 20 + (i ? -24 : 24), 120, 38, 170, 19, d) + circle(x, 150, 58, c) + circle(x + (i ? 24 : -24), 150, 26, INK)).join('') + rect(270, 330, 260, 190, 62, c) + line('M272 405 H528', d, 8) + circle(400, 445, 9, WHITE),
  powerbank: (c, d) => rect(290, 90, 220, 430, 40, c) + rect(290, 90, 220, 70, 36, d) + rect(345, 112, 44, 18, 6, INK) + rect(411, 112, 44, 18, 6, INK) + mark(360, 240, 110, WHITE) + [0, 1, 2, 3].map((k) => circle(355 + k * 30, 460, 9, k < 3 ? WHITE : d)).join(''),
  cable: (c, d) => line('M250 420 C130 420 130 170 300 170 C500 170 560 440 400 440 C260 440 300 260 470 260 C560 260 560 330 560 400', c, 24) + rect(242, 385, 90, 66, 14, d) + rect(330, 398, 46, 40, 6, '#b9c0ca') + rect(527, 390, 66, 90, 14, d) + rect(540, 478, 40, 46, 6, '#b9c0ca'),
  stand: (c, d) => path('M300 500 L370 250 H430 L500 500z', d) + rect(250, 490, 300, 36, 18, c) + `<g transform="rotate(-4 400 270)">${rect(300, 70, 200, 370, 28, INK)}${rect(314, 92, 172, 326, 14, '#eef1f5')}${mark(360, 200, 100, c)}</g>` + rect(290, 425, 220, 30, 15, c),
}

/** One product picture as SVG text. Drawn small enough to survive the wide crop of the shop cards. */
function picture(kind, colour, shade, background) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">${rect(0, 0, 800, 600, 0, background)}<g transform="translate(400 300) scale(.7) translate(-400 -310)"><ellipse cx="400" cy="535" rx="240" ry="20" fill="${INK}" opacity=".12"/>${DRAWINGS[kind](colour, shade)}</g></svg>`
}

module.exports = { picture }
