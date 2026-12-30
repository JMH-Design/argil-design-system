// <ds-glass>: a light seen through a row of half-round glass rods. See components/Glass.astro.
// A browser allows only a few WebGL canvases on a page, so one hidden canvas draws for all of them, and each copies its own.
const VERTEX = 'attribute vec2 a; varying vec2 v; void main() { v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const FRAGMENT = `
precision highp float;
varying vec2 v;
uniform vec2 size, at;
uniform vec3 ground, light, shade;
uniform float rods;
float glow(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - .5; }
void main() {
  // Across one rod, from -1 to 1. Its surface leans more toward its sides, and glass that leans bends what's behind it
  // sideways: hardly in the middle, a lot at the edges. That's what repeats the light, squeezed, in every rod.
  float x = v.x * rods, rod = floor(x), lean = fract(x) * 2. - 1.;
  float bent = (rod + .5 + 1.15 * lean / sqrt(1. - .86 * lean * lean)) / rods;
  float wide = size.x / size.y;
  vec2 p = vec2(bent * wide, v.y);
  vec2 c = vec2(at.x * wide, at.y);
  float a = glow(p, c, vec2(.30, .34) * max(1., wide * .7));
  float b = glow(p, c + vec2(-.34, .20), vec2(.34, .24) * max(1., wide * .7));
  // The bottom belongs to the words.
  float clear = smoothstep(.30, .62, v.y);
  vec3 color = mix(ground, shade, b * .8 * clear);
  color = mix(color, light, a * .85 * clear);
  float lit = max(a, b) * clear;
  color *= 1. - .22 * lit * lean * lean;
  color += grain(gl_FragCoord.xy) * .03 * smoothstep(0., .2, lit);
  gl_FragColor = vec4(color, 1.);
}`;

interface Look { width: number; height: number; at: [number, number]; rods: number; colors: Record<'ground' | 'light' | 'shade', number[]> }
type Renderer = (look: Look) => HTMLCanvasElement | undefined;
let shared: Renderer | null | undefined;

const makeRenderer = (): Renderer | null => {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = { size: at('size'), at: at('at'), rods: at('rods'), ground: at('ground'), light: at('light'), shade: at('shade') };
  return (look) => {
    if (gl.isContextLost()) { shared = undefined; return; }
    if (canvas.width !== look.width || canvas.height !== look.height) { canvas.width = look.width; canvas.height = look.height; }
    gl.viewport(0, 0, look.width, look.height);
    gl.uniform2f(u.size, look.width, look.height); gl.uniform2f(u.at, ...look.at); gl.uniform1f(u.rods, look.rods);
    for (const name of ['ground', 'light', 'shade'] as const) gl.uniform3fv(u[name], look.colors[name]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas;
  };
};

/** Any CSS color as three numbers, by painting it and looking. */
let pot: CanvasRenderingContext2D | null | undefined;
const mixed = (css: string) => {
  pot ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  if (!pot) return [0, 0, 0];
  pot.fillStyle = css; pot.fillRect(0, 0, 1, 1);
  return [...pot.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => n / 255);
};

export class DsGlass extends HTMLElement {
  #off?: AbortController;
  #seen?: IntersectionObserver;
  #size?: ResizeObserver;
  #frame = 0;
  #colors?: Look['colors'];

  connectedCallback() {
    this.#off = new AbortController();
    const { signal } = this.#off, still = matchMedia('(prefers-reduced-motion: reduce)');
    const soon = () => { this.#frame ||= requestAnimationFrame(() => { this.#frame = 0; this.#draw(still.matches); }); };
    let scrolling: AbortController | undefined;
    // It draws only while it's on screen, and only when something moved.
    this.#seen = new IntersectionObserver(([entry]) => {
      scrolling?.abort();
      if (!entry?.isIntersecting) return;
      scrolling = new AbortController();
      addEventListener('scroll', () => { if (!still.matches) soon(); }, { passive: true, signal: scrolling.signal });
      soon();
    }, { rootMargin: '100px' });
    this.#seen.observe(this);
    this.#size = new ResizeObserver(soon);
    this.#size.observe(this);
    still.addEventListener('change', soon, { signal });
    signal.addEventListener('abort', () => scrolling?.abort());
  }

  disconnectedCallback() { this.#off?.abort(); this.#seen?.disconnect(); this.#size?.disconnect(); cancelAnimationFrame(this.#frame); this.#frame = 0; }

  /** Reads its colors again, after your script changes them. */
  refresh() { this.#colors = undefined; this.#draw(matchMedia('(prefers-reduced-motion: reduce)').matches); }

  #draw(still: boolean) {
    const canvas = this.querySelector<HTMLCanvasElement>('.ds-glass-canvas'), width = this.clientWidth, height = this.clientHeight;
    if (!canvas || !width || !height) return;
    shared = shared === undefined ? makeRenderer() : shared;
    if (!this.#colors) { const s = getComputedStyle(canvas); this.#colors = { ground: mixed(s.backgroundColor), light: mixed(s.color), shade: mixed(s.outlineColor) }; }
    // 0 as it comes in at the bottom of the window, 1 as it leaves at the top.
    const top = this.getBoundingClientRect().top, through = still ? .5 : Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight + height)));
    const across = .2 + .6 * through, sharp = Math.min(devicePixelRatio || 1, 1.5);
    const drawn = shared?.({
      width: Math.round(width * sharp), height: Math.round(height * sharp), colors: this.#colors,
      at: [this.dataset['direction'] === 'left' ? 1 - across : across, .86 - .16 * through],
      rods: Math.max(4, Math.round(width / (parseFloat(getComputedStyle(this).getPropertyValue('--rod')) || 34))),
    });
    if (!drawn) return;   // the plain CSS one stays
    if (canvas.width !== drawn.width || canvas.height !== drawn.height) { canvas.width = drawn.width; canvas.height = drawn.height; }
    canvas.getContext('2d')?.drawImage(drawn, 0, 0);
    this.dataset['drawn'] = '';
  }
}

if (!customElements.get('ds-glass')) customElements.define('ds-glass', DsGlass);

declare global { interface HTMLElementTagNameMap { 'ds-glass': DsGlass } }
