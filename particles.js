(() => {
  'use strict';

  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const scatterButton = document.querySelector('#scatter');
  const playbackButton = document.querySelector('#playback');
  const guide = document.querySelector('#guide');
  const greeting = document.querySelector('#greeting');
  const hint = document.querySelector('#hint');
  const TAU = Math.PI * 2;
  const period = 12;

  if (!ctx) {
    document.querySelector('.tools').hidden = true;
    document.querySelector('#guide-toggle').hidden = true;
    const fallback = document.createElement('a');
    fallback.className = 'fallback';
    fallback.href = 'winter-tree.gif';
    fallback.style.color = 'inherit';
    fallback.textContent = '查看循环动图';
    canvas.after(fallback);
    return;
  }

  function randomGenerator(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  const random = randomGenerator(81221);
  const foliageColors = ['#174b37', '#226648', '#367c51', '#4ca269', '#79bf81', '#b0d89c'];
  const lightColors = ['#ffe9ad', '#ffc575', '#f5d58f', '#c7ffe0', '#f09d67'];
  const palettes = ['#ffeab6', '#f6b75c', '#a6f4d1', '#ff91ac', '#f05a83', '#918aff'];
  const morphForms = [
    {
      name: 'heart', seed: 63548,
      outline: Array.from({ length: 192 }, (_, i) => {
        const t = i * TAU / 192;
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        return { x: .89 * Math.sin(t) ** 3, y: (y + 2.5) * .048 };
      }),
      dots: ['#73304e', '#943655', '#b74063', '#da5878', '#f27d95', '#ffb7b8'],
      lights: ['#ffe9ad', '#ffc5bd', '#ffa0b7', '#ffc5d5', '#fa718b'],
      rimGlows: [3, 4], lightGlow: 3, haze: '#9a2a5059',
    },
    {
      name: 'star', seed: 34691,
      outline: Array.from({ length: 10 }, (_, i) => {
        const angle = Math.PI / 2 + i * TAU / 10;
        const radius = i % 2 === 0 ? .91 : .40;
        return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
      }),
      dots: ['#70441e', '#91602a', '#b2813a', '#dba44d', '#f4c06b', '#ffe5a8'],
      lights: ['#fff4cb', '#ffdb93', '#ffbf69', '#ffe8ad', '#ffc879'],
      rimGlows: [0, 1], lightGlow: 0, haze: '#9a662f60',
    },
  ];
  const foliage = [];
  const garland = [];
  const lights = [];
  const ribbon = [];
  const snow = [];

  const treeRadius = height => .94 * (1 - height) ** .88;

  function point(radius, angle, height, size, color) {
    return {
      radius, angle, height, size, color,
      phase: random() * TAU,
      speed: 1 + Math.floor(random() * 3),
      drift: .22 + random() * 1.5,
      lift: random() - .39,
    };
  }

  function leaf(radius, angle, height) {
    const color = Math.floor(random() ** 1.6 * foliageColors.length);
    foliage.push(point(radius, angle, height, .34 + random() ** 2.6 * 1.05, color));
  }

  for (let i = 0; i < 3850; i++) {
    const height = random() ** 1.56;
    const tier = (height * 10.2 + .24) % 1;
    const radius = treeRadius(height) * (.68 + .32 * (1 - tier) ** .7);
    leaf(radius * random() ** .43, random() * TAU, .04 + height * 1.58);
  }

  // Fanning branches break the cone's edge into tiers while leaving gaps for the back lights.
  for (let tier = 0; tier < 10; tier++) {
    const height = .08 + tier * .086;
    const branchCount = 13 - Math.floor(tier / 2);
    const tierAngle = random() * TAU;
    for (let branch = 0; branch < branchCount; branch++) {
      const angle = tierAngle + TAU * branch / branchCount + (random() - .5) * .24;
      const length = treeRadius(height) * (.82 + random() * .24);
      for (let needle = 0; needle < 21; needle++) {
        const along = random() ** .56;
        const spread = (random() - .5) * .42 * (1 - along * .7);
        const vertical = .04 + height * 1.58 - .083 * along * length + spread * .3;
        leaf(length * along, angle + spread, vertical);
      }
    }
  }

  function garlandAngle(height) {
    return .65 + height * TAU * 4.65;
  }

  for (let i = 0; i <= 294; i++) {
    const t = i / 294;
    const radius = treeRadius(t) + .042;
    const angle = garlandAngle(t);
    const height = .045 + t * 1.58;
    ribbon.push({ radius, angle, height });
    if (i % 2 === 0) {
      garland.push(point(radius + .012, angle, height, .75 + random() * .75, 0));
    }
  }

  for (let i = 0; i < 970; i++) {
    const t = random() ** 1.2;
    const angle = garlandAngle(t) + (random() - .5) * .7;
    const radius = treeRadius(t) + (random() - .2) * .072;
    garland.push(point(radius, angle, .045 + 1.58 * t + (random() - .5) * .048,
      .24 + random() ** 2.4 * 1.1, random() < .67 ? 1 : 0));
  }

  for (let i = 0; i < 380; i++) {
    const t = random() ** 1.36;
    const radius = treeRadius(t) * (.55 + random() * .47);
    lights.push(point(radius, random() * TAU, .038 + t * 1.59,
      .64 + random() ** 2.7 * 2.2, Math.floor(random() * lightColors.length)));
  }

  for (let i = 0; i < 270; i++) {
    snow.push({
      x: random(), y: random(), phase: random() * TAU,
      size: .23 + random() ** 4 * 2, speed: 1 + Math.floor(random() * 2),
      color: random() < .47 ? 0 : 2,
    });
  }

  for (const form of morphForms) {
    form.weight = 0;
    form.heading = 0;
    const sample = randomGenerator(form.seed);
    let perimeter = 0;
    let area = 0;
    const edges = form.outline.map(({ x, y }, i, outline) => {
      const next = outline[(i + 1) % outline.length];
      const dx = next.x - x;
      const dy = next.y - y;
      perimeter += Math.hypot(dx, dy);
      area += Math.abs(x * next.y - y * next.x) * .5;
      return { x, y, dx, dy, perimeter, area };
    });

    for (const [particles, rimShare] of [[foliage, .22], [garland, .66], [lights, .30]]) {
      for (const particle of particles) {
        const rim = sample() < rimShare;
        const distance = sample() * (rim ? perimeter : area);
        // Weight the rim by arc length and the interior by triangle area to avoid bright seams.
        const edge = edges.find(segment => distance < (rim ? segment.perimeter : segment.area));
        const along = sample();
        const radius = rim ? .91 + sample() * .09 : Math.sqrt(sample());
        particle[form.name] = {
          x: (edge.x + edge.dx * along) * radius,
          y: (edge.y + edge.dy * along) * radius,
          z: (sample() - .5) * (.08 + .46 * Math.sqrt(1 - radius * radius)),
        };
      }
    }
  }

  function glowSprite(color) {
    const image = document.createElement('canvas');
    image.width = image.height = 64;
    const brush = image.getContext('2d');
    const glow = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, '#fff9e9f0');
    glow.addColorStop(.11, `${color}e8`);
    glow.addColorStop(.21, `${color}6f`);
    glow.addColorStop(.52, `${color}19`);
    glow.addColorStop(1, `${color}00`);
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 64, 64);
    return image;
  }

  const glows = palettes.map(glowSprite);
  const [heart, star] = morphForms;
  const effects = createSkyEffects(ctx, sparkle, haze);
  const galaxy = {
    name: 'galaxy', weight: 0, heading: 0, spread: 1, target: 1,
    dots: ['#699ef8', '#7a70ee', '#85ccff', '#aa8aff', '#e7ceff', '#fff3c4'],
    lights: ['#ffdfba', '#d398ff', '#a0aaff', '#b8fff7', '#91a3ff'],
    rimGlows: [5, 2], lightGlow: 5, haze: '#4d389271',
  };
  const message = {
    name: 'message', weight: 0, heading: 0,
    dots: ['#ffbd76', '#fff3cb', '#ffd498', '#ffe7b9', '#fff3c0', '#ffb59e'],
    lights: lightColors, rimGlows: [1, 0], lightGlow: 0, haze: '#82482c4a',
  };
  morphForms.push(galaxy, message);
  const particles = [...foliage, ...garland, ...lights];
  for (const particle of particles) {
    const radius = random() ** 1.35;
    const latitude = random() * 2 - 1;
    particle.galaxy = {
      radius, angle: Math.floor(random() * 3) * TAU / 3 + radius * 5.4 + (random() - .5) * (.4 + random() ** 3 * 4),
      lift: (random() - .5) * (.09 + .32 * (1 - radius) ** 5),
      ballY: latitude * .44, ballRadius: Math.sqrt(1 - latitude ** 2) * .44,
    };
  }

  function greetingText() {
    return greeting.value.trim() || '圣诞快乐';
  }

  function sampleMessage() {
    const text = greetingText();
    if (text === message.text) return;
    const mask = document.createElement('canvas');
    const brush = mask.getContext('2d', { willReadFrequently: true });
    const font = 'bold 96px "Microsoft YaHei", sans-serif';
    brush.font = font;
    const characters = Array.from(text);
    const mid = Math.ceil(characters.length / 2);
    const lines = brush.measureText(text).width > 800
      ? [characters.slice(0, mid).join('').trim(), characters.slice(mid).join('').trim()] : [text];
    mask.width = Math.ceil(Math.max(...lines.map(line => brush.measureText(line).width))) + 12;
    mask.height = 136 * lines.length;
    brush.font = font;
    brush.textBaseline = 'middle';
    brush.textAlign = 'center';
    brush.fillStyle = '#ffc975';
    lines.forEach((line, i) => brush.fillText(line, mask.width / 2, 68 + 136 * i));
    const pixels = brush.getImageData(0, 0, mask.width, mask.height).data;
    const ink = [];
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 100) ink.push(i / 4);
    }
    if (!ink.length) return;
    message.text = text;
    message.mask = mask;
    message.aspect = mask.width / mask.height;
    // Stratify each layer across all the strokes, even on a long greeting.
    for (const group of [foliage, garland, lights]) {
      group.forEach((particle, i) => {
        const pixel = ink[Math.floor((i + random()) * ink.length / group.length)];
        particle.message = {
          x: (pixel % mask.width) / mask.width - .5,
          y: .5 - Math.floor(pixel / mask.width) / mask.height,
        };
      });
    }
  }
  sampleMessage();
  const backdrop = document.createElement('canvas');
  let width;
  let height;
  let centerX;
  let baseline;
  let scale;
  let viewYaw = -.57;
  let pitch = -.075;
  let handYawRate = 0;
  let handPitchRate = 0;
  const follow = { x: 0, y: 0, targetX: 0, targetY: 0, lastX: undefined, lastY: undefined };
  let followLimitX;
  let followLimitY;
  let starLift;
  let starHold = 0;
  let trackingStar = false;
  let celebration;
  let inkWeight = 0;
  let formFit;
  let activeForm;
  let sceneTime = 0;
  let scatter = 0;
  let treeWeight = 1;
  let targetShape = 'tree';
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let previousTime;
  let frameId;

  function haze(brush, x, y, radiusX, radiusY, color, angle = 0) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(angle);
    brush.scale(radiusX, radiusY);
    const light = brush.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, color);
    light.addColorStop(.53, `${color.slice(0, 7)}${Math.round(parseInt(color.slice(7), 16) * .30).toString(16).padStart(2, '0')}`);
    light.addColorStop(1, `${color.slice(0, 7)}00`);
    brush.fillStyle = light;
    brush.fillRect(-1, -1, 2, 2);
    brush.restore();
  }

  function buildBackdrop(ratio) {
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    const brush = backdrop.getContext('2d', { alpha: false });
    brush.scale(ratio, ratio);
    const sky = brush.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#020812');
    sky.addColorStop(.60, '#061513');
    sky.addColorStop(1, '#020807');
    brush.fillStyle = sky;
    brush.fillRect(0, 0, width, height);

    haze(brush, centerX, baseline - scale * .81, width * .51, scale * 1.38, '#104339a3');
    haze(brush, centerX + scale * .27, baseline - scale * 1.10, width * .48, scale * .28, '#1b4a4a57', -.23);
    haze(brush, centerX - scale * .37, baseline - scale * .47, width * .42, scale * .12, '#3b735744', .12);
    haze(brush, centerX, baseline + scale * .035, scale * 1.54, scale * .14, '#51826877');
    haze(brush, centerX, baseline + scale * .062, scale * .67, scale * .13, '#aa8b425c');

    const grain = randomGenerator(38813);
    for (let i = 0; i < 16000; i++) {
      const x = grain() * width;
      const y = grain() * height;
      brush.globalAlpha = grain() * .09;
      brush.fillStyle = i % 2 === 0 ? '#9ab5a3' : '#000505';
      brush.fillRect(x, y, .55 + grain() * .75, .68);
    }

    for (let i = 0; i < 960; i++) {
      const distance = grain() ** .7 * scale * 1.52;
      const angle = grain() * TAU;
      const x = centerX + distance * Math.cos(angle);
      const y = baseline + scale * .048 + distance * .195 * Math.sin(angle);
      const front = Math.sin(angle) > 0;
      brush.fillStyle = i % 4 === 0 ? '#f7c272' : '#8abb9b';
      brush.globalAlpha = grain() ** 1.5 * (front ? .57 : .25);
      brush.fillRect(x, y, .45 + grain() * 1.55, .36 + grain() * .65);
    }
    brush.globalAlpha = 1;

    const vignette = brush.createRadialGradient(centerX, height * .48, scale * .48, centerX, height * .48, Math.hypot(width, height) * .52);
    vignette.addColorStop(0, '#00000000');
    vignette.addColorStop(.64, '#00040215');
    vignette.addColorStop(1, '#000402de');
    brush.fillStyle = vignette;
    brush.fillRect(0, 0, width, height);
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    centerX = width * .5;
    scale = Math.min(height * .395, width * .46);
    baseline = height * .51 + scale * .79;
    formFit = Math.min(1, width / (3 * Math.max(1, scale)), height / (3.4 * Math.max(1, scale)));
    followLimitX = Math.max(0, .48 - 1.06 * scale * formFit / Math.max(1, width));
    followLimitY = Math.max(0, .43 - 1.06 * scale * formFit / Math.max(1, height));
    starLift = .87 * scale / height;
    follow.x = clampOffset(follow.x, followLimitX);
    follow.y = limitY(follow.y);
    follow.targetX = clampOffset(follow.targetX, followLimitX);
    follow.targetY = limitY(follow.targetY);
    buildBackdrop(ratio);
    draw();
  }

  const projected = { x: 0, y: 0, zoom: 1, depth: 0 };
  const visibleForms = [];
  let yaw;
  let pitchSin;
  let pitchCos;
  let formShiftX;
  let formShiftY;

  function project(radius, angle, y) {
    const theta = angle + yaw;
    projectPosition(radius * Math.cos(theta), radius * Math.sin(theta), y);
  }

  function projectPosition(x, z, y) {
    const relativeY = y - .79;
    const depth = z * pitchCos + relativeY * pitchSin;
    const zoom = 4.2 / (4.2 - depth);
    projected.x = centerX + x * scale * zoom;
    projected.y = baseline - (.79 + (relativeY * pitchCos - z * pitchSin) * zoom) * scale;
    projected.zoom = zoom;
    projected.depth = depth;
  }

  function projectParticle(particle, phase) {
    let x = 0;
    let y = 0;
    let z = 0;
    if (treeWeight > 0) {
      const breath = Math.sin(phase * particle.speed + particle.phase);
      const radius = particle.radius + scatter * (particle.drift + breath * .13);
      const angle = particle.angle + scatter * (.7 + Math.cos(particle.phase) * .75) + yaw;
      x = radius * Math.cos(angle) * treeWeight;
      z = radius * Math.sin(angle) * treeWeight;
      y = (particle.height + scatter * (particle.lift * 1.62 + breath * .21)) * treeWeight;
    }
    for (const form of visibleForms) {
      const point = particle[form.name];
      if (form === message) {
        x += point.x * message.size * form.weight;
        y += (.79 + point.y * message.size / message.aspect) * form.weight;
        continue;
      }
      if (form === galaxy) {
        const disk = galaxy.spread;
        const theta = point.angle + sceneTime * (.17 + .34 / (1 + point.radius * 6)) + viewYaw;
        const radius = point.radius * form.scale * disk + point.ballRadius * (1 - disk);
        const across = radius * Math.cos(theta);
        const depth = radius * Math.sin(theta);
        const up = point.lift * disk + point.ballY * (1 - disk);
        const rise = depth * .41 + up * .912;
        x += (across * .974 - rise * .226) * form.weight;
        y += (.79 + across * .226 + rise * .974) * form.weight;
        z += (depth * .912 - up * .41) * form.weight;
        continue;
      }
      x += (point.x * form.yawCos - point.z * form.yawSin) * form.scale * form.weight;
      z += (point.x * form.yawSin + point.z * form.yawCos) * formFit * form.weight;
      y += (.88 + point.y * form.scale) * form.weight;
    }
    projectPosition(x, z, y);
    projected.x += formShiftX;
    projected.y -= formShiftY;
    effects.warp(projected, particle);
  }

  function sparkle(x, y, palette, size, alpha) {
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(glows[palette], x - size * .5, y - size * .5, size, size);
  }

  function drawSnow(phase) {
    for (const particle of snow) {
      const y = ((particle.y + phase / TAU * particle.speed) % 1) * height;
      const x = width * particle.x + Math.sin(phase + particle.phase) * scale * .1;
      const visibility = Math.sin(Math.PI * y / height) ** 2;
      const twinkle = .52 + .48 * Math.sin(phase * 2 + particle.phase) ** 4;
      const golden = celebration?.lit;
      sparkle(x, y, golden ? 1 : particle.color, 2.2 + particle.size * (golden ? 8 : 5.4),
        visibility * twinkle * (golden ? 1 : .56));
    }
  }

  function drawRibbon(phase) {
    const opacity = (1 - scatter) ** 4 * treeWeight ** 3 * (1 - effects.gravity) ** 4;
    if (opacity < .01) return;

    let lastX;
    let lastY;
    for (let i = 0; i < ribbon.length; i++) {
      const knot = ribbon[i];
      project(knot.radius + scatter * .44, knot.angle + scatter * .7, knot.height + scatter * .15);
      if (i > 0) {
        const shine = .59 + .41 * Math.cos(i * .069 - 3 * phase) ** 2;
        const facing = Math.sin(knot.angle + yaw);
        ctx.globalAlpha = opacity * shine * (facing > 0 ? .58 + facing * .27 : .15);
        ctx.strokeStyle = facing > 0 ? '#ffc465' : '#b27940';
        ctx.lineWidth = .47 + Math.max(0, facing) * .45;
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(projected.x, projected.y);
        ctx.stroke();
      }
      lastX = projected.x;
      lastY = projected.y;
    }
  }

  function drawTreeTopper(phase) {
    if (treeWeight === 0) return;
    project(0, 0, 1.75 + scatter * .22);
    const { x, y } = projected;
    const radius = scale * (.116 + Math.sin(phase * 2) * .007);
    const alpha = (1 - scatter * .65) * treeWeight * (1 - effects.gravity) ** 4;
    sparkle(x, y, 1, radius * 9, alpha * .54);
    sparkle(x, y, 0, radius * 4, alpha);

    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const theta = i * TAU / 16 - Math.PI / 2;
      const length = i % 8 === 0 ? 1 : i % 4 === 0 ? .78 : i % 2 === 0 ? .34 : .15;
      const tipX = x + Math.cos(theta) * radius * length;
      const tipY = y + Math.sin(theta) * radius * length;
      if (i === 0) ctx.moveTo(tipX, tipY);
      else ctx.lineTo(tipX, tipY);
    }
    ctx.closePath();
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, '#fffcf1');
    light.addColorStop(.32, '#fff0ba');
    light.addColorStop(.72, '#ffca77b8');
    light.addColorStop(1, '#ffbb6700');
    ctx.fillStyle = light;
    ctx.fill();
  }

  function animateForm(form, phase) {
    if (form === galaxy) {
      form.scale = Math.min(1.54, width * .42 / scale);
      form.brightness = .98;
    } else if (form === message) {
      form.size = Math.min(width * .83 / scale, message.aspect * .86, 3.6);
      form.scale = 1;
      form.brightness = .8;
    } else if (form.name === 'heart') {
      const cycle = (phase / TAU * 8) % 1;
      const first = (cycle - .23) / .085;
      const second = (cycle - .42) / .105;
      const beat = Math.exp(-first * first) + .52 * Math.exp(-second * second);
      form.scale = formFit * (1 + beat * .077);
      form.brightness = .70 + beat * .46;
    } else {
      const approach = Math.max(0, follow.y / starLift);
      form.scale = formFit * (1 + Math.sin(phase * 4) * .018) * (1 - approach) + .13 * approach;
      form.sweep = ((phase / TAU * 5) % 1) * 2.6 - 1.3;
      form.brightness = .86;
    }
  }

  function formGlow(form, particle) {
    if (form.name !== 'star') return form.brightness;
    const point = particle.star;
    const distance = (point.x * .74 + point.y * .56 - form.sweep) * 4.7;
    return .62 + .87 * Math.exp(-distance * distance);
  }

  function starPath(x, y, radius) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5 - Math.PI / 2;
      const r = radius * (i % 2 ? .44 : 1);
      ctx.lineTo(x + r * Math.cos(angle), y + r * Math.sin(angle));
    }
    ctx.closePath();
  }

  function drawUnlitTree(weight) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#82cfac';
    ctx.globalAlpha = weight * .29;
    for (let i = 0; i < foliage.length; i += 2) {
      const p = foliage[i];
      project(p.radius, p.angle, p.height);
      ctx.fillRect(projected.x, projected.y, 1.25, 1.25);
    }
    for (let i = 0; i < garland.length; i += 3) {
      const p = garland[i];
      project(p.radius, p.angle, p.height);
      sparkle(projected.x, projected.y, 0, 6, weight * .26);
    }
    if (!celebration) {
      const y = baseline - 1.75 * scale;
      const r = scale * .146;
      sparkle(centerX, y, 1, r * 4, weight * .34);
      ctx.globalAlpha = weight * .83;
      ctx.strokeStyle = '#ffe5a6';
      ctx.lineWidth = 1.3;
      starPath(centerX, y, r);
      ctx.stroke();
      if (starHold > 0) {
        ctx.globalAlpha = 1;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(centerX, y, r * 1.37, -Math.PI / 2, starHold * TAU - Math.PI / 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCelebration() {
    const elapsed = celebration.elapsed;
    if (elapsed < .32) return;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff0b6';
    starPath(centerX, baseline - scale * 1.75, scale * .126);
    ctx.fill();
    if (!celebration.lit) {
      const y = baseline - (1.75 - (elapsed - .32) * 1.15) * scale;
      const span = Math.max(.12, (y - baseline) / (scale * 1.85) + 1.12);
      haze(ctx, centerX, y, scale * span, scale * .13, '#ffcf639c');
      for (const p of lights) {
        project(p.radius, p.angle, p.height);
        if (Math.abs(projected.y - y) < scale * .12) sparkle(projected.x, projected.y, 0, 22, .82);
      }
      return;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, elapsed - 2, 8 - elapsed));
    ctx.fillStyle = '#ffe1a2';
    ctx.shadowColor = '#fbaa52';
    ctx.shadowBlur = 16;
    ctx.font = `${Math.min(40, Math.max(22, scale * .116))}px "Songti SC", SimSun, serif`;
    ctx.textAlign = 'center';
    const tall = height > 1.28 * width;
    const greetingY = tall ? Math.max(96, (baseline - scale * 1.75) * .65) : height * .91;
    const space = tall ? width * .84 : Math.max(width * .36, width - 590);
    ctx.fillText(greetingText(), centerX, greetingY, Math.min(space, scale * 2.45));
    ctx.restore();
  }

  function draw() {
    const phase = sceneTime * TAU / period;
    yaw = viewYaw + phase;
    const tilt = celebration ? 0 : pitch * Math.max(0, 1 - star.weight - message.weight);
    pitchSin = Math.sin(tilt);
    pitchCos = Math.cos(tilt);
    const detail = Math.max(.73, Math.min(1.46, scale / 240));
    ctx.globalAlpha = 1;
    ctx.drawImage(backdrop, 0, 0, width, height);
    effects.drawSky(sceneTime, width, height, scale);
    if (star.weight > .01 || (celebration && !celebration.lit)) drawUnlitTree(celebration ? 1 : star.weight);
    if (galaxy.weight > 0) {
      ctx.globalAlpha = galaxy.weight;
      ctx.fillStyle = '#030118a8';
      ctx.fillRect(0, 0, width, height);
      haze(ctx, centerX, height * .51, scale * 1.3, scale * .39, '#5e48ac99', -.23);
      sparkle(centerX, height * .51, 5, scale * (.4 + galaxy.spread * .59), galaxy.weight);
      sparkle(centerX, height * .51, 0, scale * .45, galaxy.weight * galaxy.spread);
    }
    let formWeight = 0;
    visibleForms.length = 0;
    for (const form of morphForms) {
      if (form.weight === 0) continue;
      visibleForms.push(form);
      const angle = viewYaw - form.heading;
      form.yawSin = Math.sin(angle);
      form.yawCos = Math.cos(angle);
      animateForm(form, phase);
      formWeight += form.weight;
      if (form === message) {
        const w = message.size * scale;
        const h = w / message.aspect;
        ctx.globalAlpha = message.weight ** 6 * .2 * (1 - effects.gravity);
        ctx.drawImage(message.mask, centerX - w / 2, height * .51 - h / 2, w, h);
      }
      ctx.globalAlpha = Math.min(1, form.weight * form.brightness);
      const moving = form === heart || form === star;
      haze(ctx, centerX + (moving ? follow.x * width : 0), height * .51 - (moving ? scale * .09 + follow.y * height : 0),
        scale * form.scale * 1.32, scale * form.scale * 1.06, form.haze);
    }
    treeWeight = Math.max(0, 1 - formWeight);
    formShiftX = follow.x * width * (heart.weight + star.weight);
    formShiftY = follow.y * height * (heart.weight + star.weight);
    drawSnow(phase);

    ctx.globalCompositeOperation = 'lighter';
    if (inkWeight < 1) drawParticles(phase, detail);
    if (celebration) drawCelebration();
    effects.drawForeground();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawParticles(phase, detail) {
    const lighting = celebration && celebration.elapsed >= .32 && !celebration.lit;
    if (lighting) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, baseline - (1.75 - (celebration.elapsed - .32) * 1.15) * scale);
      ctx.clip();
    }
    for (const leafParticle of foliage) {
      projectParticle(leafParticle, phase);
      const size = leafParticle.size * projected.zoom * detail;
      const alpha = .56 + Math.min(.4, Math.max(0, projected.depth + .25) * .42);
      paintParticle(leafParticle, size, alpha, foliageColors, 'dots');
    }

    drawRibbon(phase);
    for (const particle of garland) {
      projectParticle(particle, phase);
      const twinkle = .46 + .54 * Math.sin(phase * particle.speed + particle.phase) ** 4;
      const facing = Math.sin(particle.angle + yaw);
      const alpha = twinkle * (facing > 0 ? .93 : .41);
      const size = (1.5 + particle.size * 5) * detail * projected.zoom;
      if (treeWeight > 0) sparkle(projected.x, projected.y, particle.color, size, alpha * treeWeight);
      for (const form of visibleForms) {
        sparkle(projected.x, projected.y, form.rimGlows[particle.color], size,
          twinkle * form.weight * .84 * formGlow(form, particle));
      }
    }

    for (const light of lights) {
      projectParticle(light, phase);
      const twinkle = .26 + .74 * Math.cos(phase * light.speed + light.phase) ** 6;
      const brilliancy = projected.depth > 0 ? 1 : .54;
      const { x, y, zoom } = projected;
      const size = light.size * zoom * detail;
      const alpha = twinkle * brilliancy;
      const glowSize = 3.8 + size * 8;
      if (treeWeight > 0) sparkle(x, y, light.color === 3 ? 2 : 1, glowSize, alpha * .81 * treeWeight);
      for (const form of visibleForms) {
        sparkle(x, y, light.color === 0 ? 1 : form.lightGlow, glowSize,
          alpha * .81 * form.weight * formGlow(form, light));
      }
      paintParticle(light, size * .8, alpha, lightColors, 'lights');
    }

    drawTreeTopper(phase);
    if (lighting) ctx.restore();
    if (inkWeight > 0) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = inkWeight;
      ctx.drawImage(backdrop, 0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
    }
  }

  function paintParticle(particle, size, alpha, treeColors, formPalette) {
    const x = projected.x - size * .5;
    const y = projected.y - size * .5;
    if (treeWeight > 0) {
      ctx.globalAlpha = alpha * treeWeight;
      ctx.fillStyle = treeColors[particle.color];
      ctx.fillRect(x, y, size, size);
    }
    for (const form of visibleForms) {
      ctx.globalAlpha = alpha * form.weight;
      ctx.fillStyle = form[formPalette][particle.color];
      ctx.fillRect(x, y, size, size);
    }
  }

  function scheduleDraw() {
    if (frameId === undefined) frameId = requestAnimationFrame(animate);
  }

  function easeValue(current, target, amount) {
    const next = current + (target - current) * amount;
    return Math.abs(target - next) < .001 ? target : next;
  }

  function updateCelebration(dt) {
    if (!celebration) {
      const distance = Math.hypot(follow.x * width, (starLift - follow.y) * height);
      const near = trackingStar && activeForm === star && distance < Math.max(26, scale * .145);
      starHold = near ? starHold + dt : 0;
      if (starHold < 1) return;
      celebration = { elapsed: 0, lit: false };
      follow.targetX = 0;
      follow.targetY = starLift;
      pitch = 0;
      hint.textContent = '';
    }
    celebration.elapsed += dt;
    if (celebration.elapsed >= .32 && activeForm === star) {
      for (const form of morphForms) form.weight = 0;
      scatter = 0;
      setShape('tree');
    }
    if (celebration.elapsed >= 2.12 && !celebration.lit) {
      celebration.lit = true;
      effects.fireworks();
    }
    if (celebration.elapsed >= 8) celebration = undefined;
  }

  function animate(now) {
    frameId = undefined;
    const dt = previousTime === undefined ? 0 : Math.min(.05, (now - previousTime) * .001);
    previousTime = now;
    if (playing) {
      sceneTime += dt;
      updateCelebration(dt);
    }
    if (handYawRate || handPitchRate) rotate(handYawRate * dt, handPitchRate * dt);
    const targetScatter = Number(targetShape === 'scatter');
    const advance = 1 - Math.exp(-4.5 * dt);
    scatter = easeValue(scatter, targetScatter, advance);
    const inkTarget = Number(targetShape === 'ink');
    inkWeight = easeValue(inkWeight, inkTarget, advance * 1.5);
    galaxy.spread = easeValue(galaxy.spread, galaxy.target, advance * 1.6);
    let morphing = scatter !== targetScatter || inkWeight !== inkTarget || galaxy.spread !== galaxy.target;
    for (const form of morphForms) {
      const target = Number(targetShape === form.name);
      form.weight = easeValue(form.weight, target, advance);
      morphing ||= form.weight !== target;
    }
    const followAdvance = 1 - Math.exp(-28 * dt);
    follow.x = easeValue(follow.x, follow.targetX, followAdvance);
    follow.y = easeValue(follow.y, follow.targetY, followAdvance);
    if (!heart.weight && !star.weight && activeForm !== heart && activeForm !== star) {
      follow.x = follow.targetX = 0;
      follow.y = follow.targetY = 0;
    }
    if (playing && (activeForm === heart || activeForm === star)) {
      effects.trace(.5 + follow.x, .51 - .09 * scale / height - follow.y, targetShape);
    }
    draw();
    if (playing || morphing || follow.x !== follow.targetX || follow.y !== follow.targetY) scheduleDraw();
    if (frameId === undefined) previousTime = undefined;
  }

  const hints = {
    heart: '移动手掌或拖动爱心，留下星尘',
    star: '把星星移到树顶，停留一秒',
    galaxy: '双手开合，或左右拖动调节大小',
    ink: '移动食指或按住画面写字',
  };

  function setShape(shape) {
    if (shape === 'message') sampleMessage();
    if (targetShape === shape) return;
    trackingStar = false;
    starHold = 0;
    effects.trace();
    const form = morphForms.find(item => item.name === shape);
    if (form?.weight === 0) form.heading = viewYaw;
    activeForm = form;
    follow.lastX = follow.lastY = undefined;
    handYawRate = handPitchRate = 0;
    targetShape = shape;
    follow.targetY = limitY(follow.targetY);
    hint.textContent = hints[shape] || '';
    canvas.style.cursor = shape === 'ink' ? 'crosshair' : '';
    scatterButton.textContent = shape === 'scatter' ? '聚合' : '散开';
    scheduleDraw();
  }

  function steeringRate(offset, gain) {
    return Math.sign(offset) * Math.max(0, Math.min(.5, Math.abs(offset)) - .065) * gain;
  }

  function clampOffset(value, limit) {
    return Math.max(-limit, Math.min(limit, value));
  }

  function limitY(y) {
    return Math.max(-followLimitY, Math.min(activeForm === star ? starLift : followLimitY, y));
  }

  function setHandPosition(x, y) {
    if (x === undefined) {
      handYawRate = handPitchRate = 0;
      follow.lastX = follow.lastY = undefined;
      follow.targetX = follow.x;
      follow.targetY = follow.y;
      return;
    }
    if (!activeForm) {
      handYawRate = steeringRate(x, 4.6);
      handPitchRate = steeringRate(y, 2.6);
      if (handYawRate || handPitchRate) scheduleDraw();
      return;
    }
    if (follow.lastX === undefined) {
      follow.lastX = x;
      follow.lastY = y;
      return;
    }
    // Move by changes in the mirrored palm position so a steady hand cannot steer the shape.
    const dx = x - follow.lastX;
    const dy = y - follow.lastY;
    if (Math.abs(dx) >= .012) {
      follow.targetX = clampOffset(follow.targetX + dx * .72, followLimitX);
      follow.lastX = x;
    }
    if (Math.abs(dy) >= .012) {
      follow.targetY = limitY(follow.targetY + dy * (activeForm === star ? 1.5 : .65));
      follow.lastY = y;
    }
    if (follow.x !== follow.targetX || follow.y !== follow.targetY) scheduleDraw();
  }

  let wave;
  let cameraVortex = false;
  let pendingGesture;
  function onGesture(gesture, hand, changed) {
    if (gesture !== 'scatter') wave = undefined;
    if (gesture !== 'ink' && targetShape === 'ink' && !pointer) effects.trace();
    if (gesture !== null && gesture !== 'vortex' && cameraVortex) {
      effects.vortex(false);
      cameraVortex = false;
    }
    if (celebration || pointer) {
      if (changed) pendingGesture = gesture;
      return;
    }
    if (!hand) {
      trackingStar = false;
      setHandPosition();
      return;
    }
    if (changed || pendingGesture === gesture) {
      setHandPosition();
      if (gesture === 'fireworks') effects.fireworks();
      else if (gesture === 'vortex') {
        if (targetShape === 'ink') setShape('tree');
        effects.vortex(true);
        cameraVortex = true;
      } else if (gesture !== 'hand') setShape(gesture);
      scheduleDraw();
    }
    pendingGesture = undefined;
    trackingStar = gesture === 'star';
    if (gesture === 'galaxy' && activeForm === galaxy) {
      galaxy.target = Math.max(0, Math.min(1, (hand.spread - .19) / .4));
      scheduleDraw();
    } else if (gesture === 'ink' && targetShape === 'ink') {
      effects.trace(hand.tipX, hand.tipY, 'ink');
      scheduleDraw();
    } else if (['scatter', 'tree', 'heart', 'star', 'hand'].includes(gesture) &&
      (targetShape === gesture || (gesture === 'hand' && !activeForm && targetShape !== 'ink'))) {
      setHandPosition(hand.x, hand.y);
      if (gesture === 'scatter') {
        if (!wave || hand.now - wave.now > 550) wave = hand;
        if (Math.abs(hand.x - wave.x) > .22) {
          effects.aurora(Math.sign(hand.x - wave.x));
          wave = hand;
        }
      }
    }
  }

  function chooseEffect(action) {
    celebration = undefined;
    pendingGesture = undefined;
    trackingStar = false;
    starHold = 0;
    setHandPosition();
    if (action === 'fireworks') effects.fireworks();
    else if (action === 'aurora') effects.aurora(1);
    else if (action === 'vortex') {
      if (targetShape === 'ink') setShape('tree');
      effects.vortex(true, true);
    } else {
      if (action === 'galaxy') galaxy.target = 1;
      setShape(action);
    }
    scheduleDraw();
  }

  guide.addEventListener('beforetoggle', () => {
    for (const button of guide.querySelectorAll('[data-action]')) {
      button.setAttribute('aria-pressed', button.dataset.action === targetShape);
    }
  });
  guide.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    chooseEffect(button.dataset.action);
    guide.hidePopover();
  });
  greeting.addEventListener('input', () => {
    if (targetShape === 'message') sampleMessage();
    scheduleDraw();
  });
  greeting.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      chooseEffect('message');
      guide.hidePopover();
    }
  });
  scatterButton.addEventListener('click', () => chooseEffect(targetShape === 'scatter' ? 'tree' : 'scatter'));
  setupCameraControls(onGesture);

  playbackButton.textContent = playing ? '暂停' : '播放';
  playbackButton.addEventListener('click', () => {
    playing = !playing;
    playbackButton.textContent = playing ? '暂停' : '播放';
    scheduleDraw();
  });

  function rotate(horizontal, vertical) {
    viewYaw = (viewYaw + horizontal) % TAU;
    pitch = Math.max(-.55, Math.min(.55, pitch + vertical));
    scheduleDraw();
  }

  let pointer;
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || celebration) return;
    setHandPosition();
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    if (targetShape === 'ink') {
      effects.trace();
      effects.trace(pointer.x / width, pointer.y / height, 'ink');
    }
    trackingStar = activeForm === star;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    if (celebration) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (targetShape === 'ink') {
      effects.trace(event.clientX / width, event.clientY / height, 'ink');
    } else if (activeForm === heart || activeForm === star) {
      follow.targetX = clampOffset(follow.targetX + dx / width, followLimitX);
      follow.targetY = limitY(follow.targetY - dy / height);
    } else if (activeForm === galaxy) {
      galaxy.target = Math.max(0, Math.min(1, galaxy.target + 1.8 * dx / width));
    } else rotate(dx * .008, dy * .005);
    scheduleDraw();
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (pointer?.id !== event.pointerId) return;
    pointer = undefined;
    if (targetShape === 'ink') effects.trace();
  });

  const direction = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.09], ArrowDown: [0, .09] };
  canvas.addEventListener('keydown', event => {
    if (!Object.hasOwn(direction, event.key)) return;
    event.preventDefault();
    rotate(...direction[event.key]);
  });

  window.addEventListener('resize', resize);
  resize();
  if (playing) scheduleDraw();
})();
