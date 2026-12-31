// A separate, non-personal landscape for the locked screen. Paint at the
// intended pixel pitch once, then let the compositor drift the snow above it.
export function shore(canvas) {
  function draw() {
    const aspect = innerWidth / Math.max(1, innerHeight)
    const portrait = aspect < 0.96
    const h = portrait ? 504 : 360
    const w = Math.round(Math.min(1100, Math.max(238, h * aspect)))
    const water = Math.round(h * 0.598)
    canvas.height = h
    canvas.width = w
    const c = canvas.getContext('2d')
    if (!c) return
    let seed = 1219
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const rand = (n) => Math.floor(r() * n)
    const q = Math.round
    function box(x, y, a, b, color) {
      c.fillStyle = color
      c.fillRect(q(x), q(y), q(a), q(b))
    }
    function oval(x, y, rx, ry, color) {
      for (let j = -ry; j <= ry; j++) {
        const extent = q(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))))
        box(x - extent, y + j, extent * 2 + 1, 1, color)
      }
    }
    function line(x, y, a, b, color, size = 1) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x - a), Math.abs(y - b))))
      for (let j = 0; j <= n; j++)
        box(x + ((a - x) * j) / n, y + ((b - y) * j) / n, size, size, color)
    }
    function sky(y, depth, points) {
      const g = c.createLinearGradient(0, y, 0, y + depth)
      points.forEach(([stop, color]) => g.addColorStop(stop, color))
      box(0, y, w, depth, g)
    }
    function glow(x, y, radius, inks) {
      const g = c.createRadialGradient(x, y, 0, x, y, radius)
      inks.forEach((color, i) => g.addColorStop(i / (inks.length - 1), color))
      box(x - radius, y - radius, radius * 2, radius * 2, g)
    }
    function star(x, y, size, ink) {
      box(x - size, y, size * 2 + 1, 1, ink)
      box(x, y - size - 1, 1, size * 2 + 3, ink)
      box(x, y, 1, 1, '#fff8cd')
    }
    sky(0, water, [
      [0, '#0e1033'],
      [0.38, '#27205b'],
      [0.7, '#534084'],
      [0.87, '#a35894'],
      [1, '#f59489'],
    ])
    for (let i = 0; i < w * 0.74; i++) {
      const x = rand(w),
        y = rand(water * 0.82)
      if (i % 23 === 0) {
        glow(x, y, 7, ['#ffd89946', '#f9b9ff00'])
        star(x, y, (i % 3) + 1, '#ffe9babb')
      } else box(x, y, 1, 1, r() < 0.5 ? '#ffebc882' : '#c3c6ff6f')
    }
    const moon = q(w * (portrait ? 0.72 : 0.799)),
      my = q(h * (portrait ? 0.133 : 0.18))
    glow(moon, my, 64, ['#ffce87a9', '#ca89b536', '#9f6ad600'])
    for (let j = -13; j <= 13; j++) {
      const radius = q(Math.sqrt(169 - j * j))
      for (let k = -radius; k <= radius; k++)
        if ((k + 5) ** 2 + (j + 5) ** 2 > 13 ** 2)
          box(moon + k, my + j, 1, 1, j === 13 ? '#ffb780' : '#ffebbd')
    }
    // Long bands of cloud, broken into short steps on their lit side.
    for (let i = 0; i < 38; i++) {
      const x = rand(w),
        y = water - 15 - rand(86),
        len = 22 + rand(100)
      const ink = y < water - 50 ? '#8071c22c' : '#f395b149'
      const thickness = 2 + rand(7)
      for (let a = 0; a < len; a += 2) {
        const edge = q(Math.sin((a / len) * Math.PI) * (3 + Math.sin(a * 0.12) * 2))
        const b = q(y - a * 0.065 + Math.sin(0.14 * a))
        box(x + a, b - edge, 2, edge + 1, ink)
        if (a % 6 === 0) box(x + a, b + 2 + rand(thickness), rand(7) + 1, 1, '#ffb29932')
      }
    }
    function pine(x, y, height, ink, snow) {
      box(x, y - height, 2, height, ink)
      const branches = Math.max(4, q(height / 5))
      for (let k = 1; k <= branches; k++) {
        const center = y - height + q((k * height) / (branches + 1))
        const reach = q((k * height * 0.23) / branches)
        for (let side of [-1, 1]) {
          let bump = 0
          for (let a = 0; a <= reach; a++) {
            if (a % 3 === 0) bump = rand(3)
            const yy = center + q(a * 0.45) + bump
            box(x + a * side, yy, 1, Math.max(1, q(3 + height * 0.065 - a * 0.23)), ink)
            if (snow && a % 8 !== 7) {
              box(x + a * side, yy - 2, 1, 3, snow)
              if (a % 3 !== 0) box(x + a * side, yy - 2, 1, 1, '#d3d5ff96')
            }
          }
        }
      }
    }
    for (let layer = 0; layer < 3; layer++) {
      const ink = ['#63508c', '#473974', '#2a2758'][layer]
      let noise = 0
      for (let x = 0; x < w; x++) {
        noise = 0.93 * noise + (r() - 0.5) * 2.8
        const rise = 15 + 11 * Math.cos((x - 30 * layer) / 51) + 9 * Math.sin(x / 79 + layer)
        const y = q(water - 13 + (layer - 1) * 11 - rise * (1 - layer * 0.24) + noise)
        box(x, y, 1, water - y + 2, ink)
        if (layer === 1 && r() < 0.17) pine(x, y + 3, 4 + rand(10), ink)
      }
    }
    sky(water, h - water, [
      [0, '#85578c'],
      [0.16, '#4e3979'],
      [0.48, '#292757'],
      [1, '#141a3b'],
    ])
    // Opposite shore, cottages and irregular columns of reflected lamplight.
    for (let x = -5; x < w;) {
      const size = 9 + rand(18),
        high = 5 + rand(13)
      const y = water - high - 2 - rand(6)
      const ink = r() < 0.5 ? '#252147' : '#32274c'
      box(x, y, size, water - y, ink)
      for (let a = 0; a < size + 4; a++) {
        const slope = q(Math.min(a, size + 3 - a) * 0.64)
        box(x + a - 2, y - slope, 1, slope + 2, '#191a3f')
        box(x + a - 2, y - slope, 1, 2, a < size / 2 ? '#9c8cb8' : '#6d6996')
      }
      box(x + 3, y - 8, 2, 6, '#33254d')
      for (let j = y + 3; j < water - 2; j += 5)
        for (let k = x + 2; k < x + size - 2; k += 5) {
          if (r() < 0.4) continue
          box(k, j, 2, 3, r() < 0.65 ? '#fac68b' : '#df8485')
          box(k, j, 1, 1, '#fff1c8')
          if (r() < 0.3) glow(k, j, 8, ['#ffb66185', '#ed766000'])
        }
      if (r() < 0.42) pine(x + size - 2, water, 11 + rand(24), '#171b3d')
      for (let a = 0; a < 51; a++) {
        const d = r() ** 2 * 64
        box(
          x + size / 2 + (r() - 0.5) * (3 + 0.24 * d),
          water + 3 + d,
          1 + rand(6),
          1,
          r() > 0.45 ? '#ffb78d59' : '#ff89a339',
        )
      }
      x += size + rand(7)
    }
    box(0, water - 1, w, 2, '#151636')
    for (let i = 0; i < w * 2; i++) {
      const y = r() ** 1.25 * 104
      box(rand(w), water + 2 + y, 2 + rand(8 + y * 0.1), 1, r() < 0.5 ? '#120f393d' : '#f7baff2e')
    }
    for (let i = 0; i < 165; i++) {
      const d = r() ** 1.2 * 76
      box(
        moon - 6 + (r() - 0.5) * (9 + 0.5 * d),
        water + 4 + d,
        1 + rand(8),
        1,
        r() < 0.27 ? '#ffe9b991' : '#ffbf934b',
      )
    }
    // Violet snow in the foreground with a warm pool at the lamppost.
    const floor = q(h * 0.82)
    const lamp = q(w * (portrait ? 0.088 : 0.095))
    for (let x = 0; x < w; x++) {
      const y = q(
        floor -
          4 +
          15 * Math.sin((3.1 * x) / w) -
          20 * Math.abs(0.5 - x / w) +
          2 * Math.sin(x * 0.095),
      )
      box(x, y, 1, h - y, '#272552')
      box(x, y, 1, 7 + rand(4), '#71699f')
      box(x, y + 1, 1, 2, '#a6a0d4')
    }
    for (let i = 0; i < w * 2; i++) {
      const x = rand(w),
        y = floor + 11 + rand(h - floor - 10)
      box(x, y, 1 + rand(9), 1, r() < 0.5 ? '#68659f6b' : '#0e113c61')
    }
    const rail = q(h * 0.842)
    for (let j = 0; j < 2; j++) {
      const y = rail - 24 + j * 16
      box(0, y, w, 4, '#141330')
      box(0, y - 1, w, 2, '#7f78b5')
      if (!j) box(0, y - 2, w, 1, '#ccc4e7')
    }
    for (let x = 4; x < w; x += 17) {
      box(x, rail - 23, 2, 23, '#171635')
      if ((x - 4) % 68 === 0) {
        box(x - 2, rail - 30, 6, 32, '#13132d')
        box(x - 2, rail - 29, 1, 28, '#665c8c')
        oval(x, rail - 30, 4, 3, '#211b3c')
        oval(x, rail - 32, 4, 2, '#aea5d2')
      }
    }
    for (let i = 0; i < 16; i++) {
      const y = floor + 16 + i * 3
      const x = lamp + 40 + i * 6 + (i % 2 ? 7 : 0)
      oval(x, y, 6, 1, '#86759b')
      oval(x, y - 1, 5, 1, '#312446')
    }
    // Foreground fir trees leave the middle open for the title.
    const edge = w - q((portrait ? 0.032 : 0.073) * w)
    pine(edge - 45, floor + 8, 118, '#1c1b42', '#535886')
    pine(w - 7, floor + 27, 234, '#101532', '#5d669d')
    pine(3, floor + 14, 175, '#151634', '#50517c')
    if (!portrait) pine(edge + 8, floor + 26, 166, '#161438', '#626398')
    // On a portrait screen keep the lantern above the bench but below the form.
    const ly = floor - (portrait ? 60 : 136)
    oval(lamp + 20, floor + 17, 88, 11, '#64517a')
    oval(lamp + 13, floor + 15, 54, 6, '#b07583')
    glow(lamp + 10, floor, 92, ['#ffbd6eb8', '#ed786227', '#e7806700'])
    // Slatted bench with a snow ledge and curved cast iron arms.
    const bx = lamp + 13,
      by = floor - 22,
      span = portrait ? 68 : 96
    oval(bx + span / 2, by + 37, q(span * 0.61), 5, '#2d1f45ae')
    for (const x of [bx + 4, bx + span - 7]) {
      box(x, by - 1, 4, 41, '#201934')
      box(x, by + 20, 1, 15, '#af7780')
      box(x - 2, by + 37, 8, 3, '#19142e')
    }
    for (let j = 0; j < 4; j++) {
      const y = by + j * 6
      box(bx, y, span, 6, '#2b1930')
      box(bx + 1, y + 1, span - 2, 4, '#82404b')
      box(bx + 1, y + 1, span - 3, 1, '#dc8860')
      for (let i = 0; i < 14; i++)
        box(bx + rand(span - 9), y + 2 + rand(2), 2 + rand(7), 1, '#49203465')
      for (let x of [bx + 5, bx + span - 6]) box(x, y + 2, 2, 1, '#e9ad78')
    }
    box(bx - 1, by - 2, span + 2, 3, '#cbc2d3')
    box(bx, by - 2, span * 0.53, 1, '#ffebc3')
    box(bx - 1, by + 23, span + 3, 5, '#2e172d')
    box(bx - 1, by + 22, span + 3, 3, '#dea284')
    box(bx + 1, by + 22, span - 1, 1, '#fff1d2')
    for (const x of [bx + 1, bx + span - 4]) {
      oval(x, by + 17, 5, 5, '#241736')
      oval(x, by + 17, 3, 3, '#ab635a')
      box(x - 1, by + 18, 3, 19, '#211731')
      box(x - 2, by + 36, 7, 3, '#1b142c')
    }
    // Frosted lantern, cast iron crown and two-step stone footing.
    box(lamp - 2, ly + 8, 6, floor - ly, '#211532')
    box(lamp + 2, ly + 8, 1, floor - ly - 8, '#df9770')
    for (const y of [ly + 15, ly + 21, floor - 18, floor - 6]) {
      box(lamp - 4, y, 10, 5, '#382039')
      box(lamp - 4, y, 10, 1, '#d68864')
    }
    box(lamp - 6, floor - 3, 14, 12, '#20152b')
    box(lamp - 9, floor + 9, 20, 6, '#16152b')
    glow(lamp, ly, 78, ['#ffe7a9ef', '#ff995380', '#f75a531d', '#ee5d5a00'])
    for (let j = -11; j <= 10; j++) {
      const a = q(10 - (j + 11) * 0.158)
      box(lamp - a, ly + j, 2 * a + 1, 1, '#311837')
      if (j < 9) box(lamp - a + 2, ly + j, 2 * a - 3, 1, j < 4 ? '#fff5b9' : '#ffcc6d')
    }
    box(lamp - 3, ly - 11, 1, 20, '#9b5535')
    box(lamp + 4, ly - 11, 1, 20, '#c17539')
    for (let j = 0; j < 10; j++) {
      const size = 13 - j
      box(lamp - size, ly - 12 - j, 2 * size + 1, 1, '#341d39')
      box(lamp - size, ly - 13 - j, 3, 1, '#ffdfa8')
    }
    box(lamp - 2, ly - 25, 5, 7, '#29132e')
    oval(lamp, ly - 25, 3, 2, '#e4bb9e')
    glow(lamp, ly, 30, ['#fff0a59c', '#ffbe554a', '#ff875400'])
    // Sagging lights across the corners, reflected in tiny snow crystals.
    for (const side of [-1, 1]) {
      const length = q(w * (portrait ? 0.31 : 0.24))
      let prev = -8
      for (let i = 0; i < length; i++) {
        const x = side === 1 ? w - i - 1 : i
        const y = q(6 + 30 * Math.sin(Math.PI * (i / length + 0.18)) - i * 0.065)
        line(x + side, prev, x, y, '#120f2d', 2)
        if (i % 17 === 7) {
          const d = 4 + rand(5)
          box(x, y, 1, d, '#191533')
          glow(x, y + d, 11, ['#fff4adbd', '#ff963c4d', '#ff8a3300'])
          box(x - 1, y + d - 1, 3, 4, '#ffb462')
          box(x, y + d - 1, 1, 3, '#fff5cc')
        }
        prev = y
      }
    }
    for (let i = 0; i < 18; i++) star(rand(w), floor + rand(48), 1, '#fff1d34a')
  }
  draw()
  let prev = innerWidth
  const onResize = () => {
    if (!canvas.isConnected) return window.removeEventListener('resize', onResize)
    if (prev !== innerWidth) {
      prev = innerWidth
      draw()
    }
  }
  window.addEventListener('resize', onResize)
  return () => window.removeEventListener('resize', onResize)
}
