// The world behind the casual mode's cards (the game's UI/Scenery/Scenery.cs): its sky, three layers (pictures painted by
// the game's code: tools/scenery.sh) with mist between them, and what floats in its air. It drifts slowly on its own and
// moves on as cards go by, the near layers more than the far ones.
const FOLDER = "../content/scenery/";
const FADE_SECONDS = 0.8;
const PASS_RATE = 9;
const RISE = 34;
const FRAME = 1 / 32;
// More pixels than these a CSS pixel are not worth their time on a background.
const MOST_PIXELS = 1.5;
const MOON = [0xe9, 0xe4, 0xc6];
const BULBS = [[0xff, 0xd9, 0x8a], [0xff, 0xa8, 0x9a], [0xb8, 0xe8, 0xdc], [0xe2, 0xc4, 0xff]];
const WHITE = [255, 255, 255];
const { PI, sin, cos, min, max, floor } = Math;
const TAU = 2 * PI;

const rgba = ([r, g, b], alpha) => `rgba(${r},${g},${b},${alpha})`;
const mix = (a, b, part) => a.map((v, i) => Math.round(v + (b[i] - v) * part));
const wrap = (value, room) => value - floor(value / room) * room;
/** A number from 0 to 1 for each thing and use of it, always the same. */
const pick = (thing, use) => wrap(sin(thing * 127.1 + use * 311.7 + 1) * 43758.5453, 1);

export class Scenery {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.worlds = [];
    this.time = 0;
    this.sinceFrame = 1;
    this.travel = 0;
    this.cards = 0;
    // The worlds shown: the last one over the ones before while it comes in.
    this.shown = [];
    this.glows = new Map();
    this.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    new ResizeObserver(() => this.resize()).observe(canvas);
  }

  async load() {
    const response = await fetch(`${FOLDER}worlds.json`);
    if (!response.ok) return;
    const data = await response.json();
    this.tile = data.tileWidth;
    this.worlds = data.worlds;
    if (this.wanted !== undefined) this.show(this.wanted);
  }

  /** The world of that number (they go round), once its pictures are here. */
  async show(number) {
    this.wanted = number;
    if (!this.worlds.length) return;
    const world = this.worlds[number % this.worlds.length];
    if (this.shown[this.shown.length - 1]?.world === world) return;
    world.pictures ??= Promise.all(world.layers.map((_, i) => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = `${FOLDER}${world.id}-${i}.webp`;
    })));
    try {
      const images = await world.pictures;
      if (this.wanted === number) this.shown.push({ world, images, alpha: this.still ? 1 : 0 });
    } catch (e) {
      // Without them the plain background stays.
      world.pictures = null;
    }
  }

  /** A card went by (1) or came back (-1). */
  pass(way) { this.cards += way; }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const pixels = min(window.devicePixelRatio || 1, MOST_PIXELS);
    this.canvas.width = Math.round(w * pixels);
    this.canvas.height = Math.round(h * pixels);
    this.wide = w >= h;
    // In the game's units: 480 across standing, 480 high lying.
    this.scale = (pixels * (this.wide ? max(h / 480, 1) : max(w / 480, 0.5))) || 1;
    this.width = this.canvas.width / this.scale;
    this.height = this.canvas.height / this.scale;
    this.sinceFrame = 1;
  }

  update(seconds) {
    this.sinceFrame += seconds;
    if (this.sinceFrame < FRAME || !this.width || !this.shown.length) return;
    const step = min(this.sinceFrame, 0.1);
    this.sinceFrame = 0;
    if (this.still) this.travel = this.cards;
    else {
      this.time += step;
      this.travel += (this.cards - this.travel) * (1 - Math.exp(-PASS_RATE * step));
    }
    const top = this.shown[this.shown.length - 1];
    top.alpha = min(1, top.alpha + step / FADE_SECONDS);
    if (top.alpha >= 1) this.shown = [top];
    const { ctx } = this;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    if (this.shown.length === 1 && top.alpha < 1) ctx.clearRect(0, 0, this.width, this.height);
    for (const shown of this.shown) {
      this.alpha = shown.alpha;
      this.drawWorld(shown);
    }
  }

  // -- Shapes --

  circle(x, y, radius, color, alpha) { this.ellipse(x, y, radius, radius, color, alpha); }
  ellipse(x, y, rx, ry, color, alpha) {
    const { ctx } = this;
    ctx.fillStyle = rgba(color, alpha * this.alpha);
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  line(x1, y1, x2, y2, width, color, alpha) {
    const { ctx } = this;
    ctx.strokeStyle = rgba(color, alpha * this.alpha);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  /** A soft light: strongest in its middle. */
  glow(x, y, rx, ry, color, alpha) {
    const key = color.join();
    let light = this.glows.get(key);
    if (!light) {
      light = document.createElement("canvas");
      light.width = light.height = 64;
      const ctx = light.getContext("2d"), shade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (let i = 0; i <= 8; i++) shade.addColorStop(i / 8, rgba(color, (1 - i / 8) ** 2));
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 64, 64);
      this.glows.set(key, light);
    }
    this.ctx.globalAlpha = max(0, min(1, alpha * this.alpha));
    this.ctx.drawImage(light, x - rx, y - ry, 2 * rx, 2 * ry);
    this.ctx.globalAlpha = 1;
  }

  // -- The world --

  drawWorld({ world, images }) {
    const { ctx, width, height, time, travel } = this;
    const away = min(1, Math.abs(this.cards - travel)), rise = RISE * sin(PI * away);
    const low = this.wide ? 0.8 : 1, line = height - world.layers[0].top * low;
    const horizon = line + 0.85 * world.layers[0].height;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    for (let i = 0; i <= 8; i++) sky.addColorStop(i / 8, rgba(mix(world.skyTop, world.skyLow, (i / 8) ** 2.2), this.alpha));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    this.drawStars(world, horizon * 0.72);
    this.drawSky(world, line);
    world.layers.forEach((layer, i) => {
      const top = height - layer.top * low - rise * (i / (world.layers.length - 1));
      if (i > 0) this.drawMist(world, top + 50, i);
      ctx.globalAlpha = this.alpha;
      for (let x = -wrap(travel * layer.step + time * layer.drift, this.tile); x < width; x += this.tile) ctx.drawImage(images[i], x, top, this.tile + 0.5, layer.height);
      ctx.fillStyle = rgba(layer.foot, 1);
      ctx.fillRect(0, top + layer.height - 1, width, max(0, height - top - layer.height + 1));
      ctx.globalAlpha = 1;
    });
    // Darker towards the foot, for the level over it to read.
    const dark = mix(world.layers[world.layers.length - 1].foot, [0, 0, 0], 0.2), veil = ctx.createLinearGradient(0, height - 130, 0, height);
    veil.addColorStop(0, rgba(dark, 0));
    veil.addColorStop(0.3, rgba(dark, 0.39 * this.alpha));
    veil.addColorStop(0.6, rgba(dark, 0.78 * this.alpha));
    ctx.fillStyle = veil;
    ctx.fillRect(0, height - 130, width, 130);
    ctx.lineCap = "round";
    this.drawMotes(world, low);
  }

  drawStars(world, bottom) {
    const room = this.width + 80;
    for (let i = 0; i < world.stars; i++) {
      const x = wrap(pick(i, 0) * room - this.travel * 6 - this.time * 0.3, room) - 40, y = -30 + (bottom + 30) * pick(i, 1) ** 1.3;
      const twinkle = 0.6 + 0.4 * sin(this.time * (0.7 + 1.6 * pick(i, 2)) + 40 * pick(i, 3));
      this.circle(x, y, 0.8 + 1.1 * pick(i, 4), WHITE, 0.5 * twinkle);
    }
  }

  drawSky(world, line) {
    const { ctx, width, height, wide } = this;
    const x = width * (wide ? 0.44 : 0.92), y = wide ? 92 : height * 0.145, radius = 24;
    if (world.sky === "Moon") {
      this.glow(x, y, radius * 4.2, radius * 4.2, MOON, 0.2);
      this.circle(x, y, radius, mix(world.skyTop, MOON, 0.5), 1);
      const crater = mix(world.skyTop, MOON, 0.4);
      this.circle(x - 8, y - 6, 5.5, crater, 1);
      this.circle(x + 7, y + 4, 7, crater, 1);
      this.circle(x - 6, y + 11, 3.5, crater, 1);
    } else if (world.sky === "Crescent") {
      this.glow(x, y, radius * 4.2, radius * 4.2, MOON, 0.2);
      // What another disc, up and to the left, leaves of the moon's.
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 2 * radius, y - 2 * radius, 4 * radius, 4 * radius);
      ctx.arc(x - 0.42 * radius, y - 0.21 * radius, 0.86 * radius, 0, TAU);
      ctx.clip("evenodd");
      this.circle(x, y, radius, mix(world.skyTop, MOON, 0.68), 1);
      ctx.restore();
    } else if (world.sky === "Sun") {
      // Half set behind the farthest layer (the sea).
      const at = width * (wide ? 0.3 : 0.5);
      this.glow(at, line + 26, 330, 210, [0xff, 0xb8, 0x7a], 0.55);
      this.circle(at, line + 26, 58, [0xff, 0xd9, 0x9a], 1);
    } else if (world.sky === "Planets") {
      const body = [0xc9, 0x7a, 0xa8], ring = [0xe8, 0xc8, 0xa0];
      const half = (from) => {
        ctx.strokeStyle = rgba(ring, 0.75 * this.alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x, y, 38, 9, -0.35, from, from + PI);
        ctx.stroke();
      };
      this.glow(x, y, 80, 80, body, 0.25);
      half(PI);
      this.circle(x, y, 21, mix(world.skyTop, body, 0.75), 1);
      this.ellipse(x - 4, y - 6, 15, 4, mix(world.skyTop, ring, 0.55), 1);
      half(0);
      this.circle(width * 0.09, height * (wide ? 0.62 : 0.27), 9, [0x5f, 0x9f, 0xc4], 0.8);
      this.circle(width * 0.7, 12, 5, [0xe0, 0xa0, 0x6a], 0.7);
    } else if (world.sky === "Lights") {
      this.drawLights(wide ? 66 : 70, 0);
      this.drawLights(wide ? 78 : 86, 1);
    }
  }

  /** A string of little lights from side to side, each glowing in its turn. */
  drawLights(y, row) {
    const span = 190, bulbs = 7, left = -wrap(this.travel * (12 + 8 * row) + row * 90, span) - span;
    for (let x = left; x < this.width + span; x += span) {
      const on = (part) => [x + part * span, y + 34 * 4 * part * (1 - part) + 1.5 * sin(this.time * 0.8 + part * 3 + row)];
      for (let i = 0; i < 12; i++) this.line(...on(i / 12), ...on((i + 1) / 12), 1.4, [0x1c, 0x10, 0x20], 0.8);
      for (let i = 0; i < bulbs; i++) {
        const [bx, by] = on((i + 0.5) / bulbs), light = 0.55 + 0.45 * sin(this.time * 1.3 + i * 2.1 + row * 1.7), color = BULBS[(i + row) % BULBS.length];
        this.glow(bx, by + 5, 17, 17, color, 0.5 * light);
        this.ellipse(bx, by + 5, 3, 4, mix(color, WHITE, 0.3 * light), 0.5 + 0.4 * light);
      }
    }
  }

  drawMist(world, y, layer) {
    const banks = 3, room = this.width + 700;
    for (let i = 0; i < banks; i++) {
      const bank = layer * 10 + i;
      const x = wrap(((i + pick(bank, 5)) / banks) * room - this.travel * 60 * layer - this.time * (5 + 4 * pick(bank, 6)), room) - 350;
      this.glow(x, y + 24 * pick(bank, 7), 300, 46, world.mist, world.id === "forest" ? 0.3 : 0.2);
    }
  }

  drawMotes(world, low) {
    const { width, height, time, travel } = this;
    for (let i = 0; i < world.moteCount; i++) {
      const phase = 60 * pick(i, 8), pace = 0.35 + 0.4 * pick(i, 9), near = 0.4 + 0.6 * pick(i, 11);
      const wander = sin(time * pace + phase), room = width + 120, color = world.moteColors[i % world.moteColors.length];
      const across = (step, sway, wind) => wrap(pick(i, 10) * room - travel * step * near - time * wind + sway * wander, room) - 60;
      const down = (speed) => wrap(pick(i, 12) * (height + 100) + time * speed * (0.6 + 0.8 * pick(i, 13)), height + 100) - 50;
      if (world.motes === "Fireflies") {
        const x = across(300, 26, 5), y = height - 95 - 270 * low * pick(i, 12) + 18 * sin(time * pace * 1.7 + phase * 2);
        const light = max(0, min(1, 0.45 + 0.8 * sin(time * (0.6 + 0.5 * pick(i, 13)) + phase))), side = 13 + 5 * pick(i, 14);
        this.glow(x, y, side, side, color, 0.4 * light);
        this.circle(x, y, 1.9, mix(color, WHITE, 0.4), 0.9 * light);
      } else if (world.motes === "Sprinkles") {
        const x = across(240, 10, 3), y = down(16), angle = time * (0.4 + pace) + phase, half = 3 + 2.5 * near;
        this.line(x - cos(angle) * half, y - sin(angle) * half, x + cos(angle) * half, y + sin(angle) * half, 2.4 + near, color, 0.35 + 0.3 * near);
      } else if (world.motes === "Fluff") {
        const x = across(230, 34, 6), y = down(-7) + 10 * sin(time * pace * 1.3 + phase), side = 3 + 6 * near;
        this.glow(x, y, side * 2.1, side * 2.1, color, 0.5);
        this.circle(x, y, side * 0.55, color, 0.4);
      } else if (world.motes === "Feathers") {
        const x = across(230, 46, 2), y = down(11), length = 9 + 9 * near;
        const angle = 0.9 * cos(time * pace + phase) + (i % 2 === 0 ? 0.3 : PI - 0.3), ax = cos(angle), ay = sin(angle);
        for (let barb = 0; barb < 5; barb++) {
          const root = length * (barb / 5 - 0.35), reach = length * 0.3 * sin((PI * (barb + 1)) / 6.5), rx = x + ax * root, ry = y + ay * root;
          for (const side of [1, -1]) this.line(rx, ry, rx + ax * length * 0.22 - side * ay * reach, ry + ay * length * 0.22 + side * ax * reach, 2.4, color, 0.5);
        }
        this.line(x - ax * length * 0.6, y - ay * length * 0.6, x + ax * length * 0.55, y + ay * length * 0.55, 1.2, color, 0.5);
      } else if (world.motes === "Bubbles") {
        const x = across(230, 22, 4), y = down(-13), side = 3 + 6 * near, { ctx } = this;
        this.circle(x, y, side, color, 0.14);
        ctx.strokeStyle = rgba(color, 0.42 * this.alpha);
        ctx.lineWidth = 1;
        ctx.stroke();
        this.circle(x - 0.35 * side, y - 0.4 * side, side * 0.18, WHITE, 0.6);
      } else if (world.motes === "Snow") {
        this.circle(across(250, 18, 5), down(26), 1.1 + 2.1 * near * near, color, 0.35 + 0.4 * near);
      } else if (world.motes === "Spores") {
        const x = across(240, 24, 2), y = down(-10), light = 0.55 + 0.45 * sin(time * (0.8 + pace) + phase);
        this.glow(x, y, 6 + 6 * near, 6 + 6 * near, color, 0.4 * light);
        this.circle(x, y, 1 + 0.9 * near, mix(color, WHITE, 0.4), 0.8 * light);
      } else if (world.motes === "Comets") {
        // Each crosses the sky now and then.
        const every = 7 + 5 * i, turn = (time + 3 * i) / every, part = ((turn - floor(turn)) * every) / 1.1;
        if (part > 1) continue;
        const go = floor(turn) * 7 + i, light = sin(PI * part), wx = -0.88, wy = 0.47;
        const x = pick(go, 1) * width + wx * 260 * part, y = (0.02 + 0.2 * pick(go, 2)) * height + wy * 260 * part;
        for (let tail = 0; tail < 6; tail++)
          this.line(x - wx * 12 * tail, y - wy * 12 * tail, x - wx * 12 * (tail + 1), y - wy * 12 * (tail + 1), 2.4 - 0.35 * tail, color, light * 0.7 * (1 - tail / 6));
        this.circle(x, y, 1.8, color, light);
      }
    }
  }
}
