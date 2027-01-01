/** Renders the rock core pictures. Small path tracer in stone.glsl, run in Chrome. Run: node tools/stone/render.mjs <name> <out.png> [scale] [samples] */
import { chromium } from '../../../booking-agent/node_modules/playwright-core/index.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
const [name, out, scale = '1', samples = '64'] = process.argv.slice(2)
const light = [0.80, 0.785, 0.755], dark = [0.018, 0.017, 0.016]
const strip = (kind, WET) => ({ w: 2400, h: 132, SCENE: 10 + kind, WET, BG: dark, CP: [kind * 40, 20, 0], CT: [kind * 40, 0, 0], ORTHO: 1.96, WHOLE: 1, DUST: WET ? 0 : 0.5, EXP: 1.15 })
const shots = {
  hero: { w: 2400, h: 1350, SCENE: 0, WET: 0, BG: light, CP: [-5.6, 6.0, 9.6], CT: [0.3, 2.05, 0], FOV: 1.75, APER: 0.07, FOCUS: 10.6, EXP: 1.14 },
  ...Object.fromEntries([['dry', 0], ['wet', 1]].map(([n, WET]) => [n, { w: 2400, h: 1200, SCENE: 0, WET, BG: dark, CP: [9.3, 3.9, 6.4], CT: [13.4, 0.15, 0], FOV: 1.5, APER: 0.06, FOCUS: 7.4, DUST: WET ? 0 : 0.5, EXP: WET ? 1.9 : 1.5 }])),
  box: { w: 2400, h: 1350, SCENE: 1, WET: 0, BG: dark, CP: [0, 24, 0.01], CT: [0, 0, 0], FOV: 1.75, APER: 0, FOCUS: 24 },
  ...Object.fromEntries([0, 1, 2, 3, 4].flatMap((k) => [[`dry${k}`, strip(k, 0)], [`wet${k}`, strip(k, 1)]])),
}
const s = { FOV: 1, APER: 0, FOCUS: 1, ROLL: 0, ORTHO: 0, WHOLE: 0, DUST: 0, EXP: 1, MASK: 0, ...shots[name], ...JSON.parse(process.env.SHOT ?? '{}') }
const W = Math.round(s.w * scale), H = Math.round(s.h * scale)
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); p.on('console', (m) => console.log(m.text()))
const t = Date.now()
const url = await p.evaluate(async ({ frag, s, W, H, N }) => {
  const T = 200, c = document.createElement('canvas'); c.width = c.height = T
  const g = c.getContext('webgl2', { preserveDrawingBuffer: true }); g.getExtension('EXT_color_buffer_float'); g.getExtension('EXT_float_blend')
  const mk = (ty, src) => { const x = g.createShader(ty); g.shaderSource(x, src); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x }
  const pr = g.createProgram(); g.attachShader(pr, mk(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}')); g.attachShader(pr, mk(g.FRAGMENT_SHADER, frag)); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(pr)); g.useProgram(pr)
  const u = (n) => g.getUniformLocation(pr, n)
  g.uniform2f(u('R'), W, H); g.uniform1i(u('SCENE'), s.SCENE); for (const k of ['WET', 'FOV', 'APER', 'FOCUS', 'ROLL', 'ORTHO', 'WHOLE', 'DUST', 'EXP', 'MASK']) g.uniform1f(u(k), s[k]); for (const k of ['BG', 'CP', 'CT']) g.uniform3fv(u(k), s[k])
  const tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, T, T); const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tx, 0)
  g.viewport(0, 0, T, T); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.bindVertexArray(g.createVertexArray())
  const big = document.createElement('canvas'); big.width = W; big.height = H; const q = big.getContext('2d'), px = new Float32Array(T * T * 4)
  const aces = (x) => { if (s.MASK) return x ** 2.2; x *= 0.92; return Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14))) }
  for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) {
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform2f(u('OFF'), x, y)
    for (let f = 0; f < N; f++) { g.uniform1i(u('F'), f); g.drawArrays(g.TRIANGLES, 0, 3); if (f % 2) { g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, new Float32Array(4)) } }
    g.readPixels(0, 0, T, T, g.RGBA, g.FLOAT, px)
    if (g.isContextLost()) throw Error('The graphics card dropped the job. Close heavy apps and run it again.')
    const im = q.createImageData(T, T); for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const a = (j * T + i) * 4, z = ((T - 1 - j) * T + i) * 4; for (let k = 0; k < 3; k++) im.data[z + k] = 255 * Math.pow(aces(px[a + k] / N), 1 / 2.2) + Math.random() - 0.5; im.data[z + 3] = 255 }
    q.putImageData(im, x, H - y - T); await new Promise((r) => setTimeout(r))
  }
  return big.toDataURL('image/png')
}, { frag: readFileSync(new URL('./stone.glsl', import.meta.url), 'utf8'), s, W, H, N: +samples })
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(name, W, H, `${((Date.now() - t) / 1000).toFixed(0)}s`)
await b.close()
