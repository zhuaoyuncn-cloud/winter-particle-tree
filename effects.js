'use strict';

function createSkyEffects(ctx, sparkle, haze) {
  const tau = Math.PI * 2;
  const clamp = v => Math.min(1, Math.max(0, v));
  let width, height, scale, time = 0;
  const dust = [];
  const rockets = [];
  let auroraStart = -Infinity;
  let direction = 1;
  let pull = 0;
  let sucking = false;
  let pullStart = 0;
  let release = -Infinity;
  let automaticRelease = Infinity;
  let blast = 0;
  let lastStroke;

  // Scatter sparks along the entire segment, including gaps between camera samples.
  function trace(x, y, kind) {
    if (kind && lastStroke?.kind === kind) {
      const dx = x - lastStroke.x;
      const dy = y - lastStroke.y;
      const distance = Math.hypot(dx * width, dy * height);
      const pen = kind === 'ink';
      if (distance < (pen ? 2 : .6)) return;
      const count = Math.min(250, Math.ceil(distance * (pen ? 1.65 : .95)));
      const spread = pen ? 4 : scale * Math.min(.23, .08 + distance / 600);
      const speed = distance / Math.max(.016, time - lastStroke.time);
      const tail = pen ? 0 : Math.min(.95 * scale, speed * .42);
      for (let i = 0; i < count; i++) {
        const f = (i + Math.random()) / count;
        const angle = Math.random() * tau;
        const r = spread * Math.random() ** 2;
        const lag = Math.random();
        dust.push({
          x: x - dx * f + Math.cos(angle) * r / width,
          y: y - dy * f + Math.sin(angle) * r / height,
          vx: -dx * width / distance * lag * tail, vy: -dy * height / distance * lag * tail,
          born: time, life: pen ? 6 + Math.random() * 2 : .56 + Math.random() * .68,
          color: pen ? (i % 3 ? 2 : 5) : Math.random() < .3 ? 0 : kind === 'heart' ? 3 : 1,
          size: 4 + Math.random() ** 2 * (pen ? 11 : 19), angle, pen,
        });
      }
      if (dust.length > 5500) dust.splice(0, dust.length - 5500);
    }
    lastStroke = kind && { x, y, kind, time };
  }

  function drawTrails() {
    let alive = 0;
    for (const p of dust) {
      const t = (time - p.born) / p.life;
      if (t >= 1) continue;
      dust[alive++] = p;
      const drift = p.pen ? t ** 5 * 28 : t * 19;
      const lag = t * (2 - t);
      sparkle(p.x * width + drift * Math.cos(p.angle) + lag * p.vx, p.y * height + drift * Math.sin(p.angle) + lag * p.vy,
        p.color, p.size * (1 - t * .55), (1 - t ** 2) * (.65 + .28 * Math.sin(time * 6 + p.angle)));
    }
    dust.length = alive;
    if (lastStroke?.kind === 'ink') {
      sparkle(lastStroke.x * width, lastStroke.y * height, 2, 34, .88);
    }
  }

  function fireworks() {
    const colors = [3, 2, 0, 5, 1];
    const offset = Math.floor(Math.random() * colors.length);
    for (let i = 0; i < colors.length; i++) {
      const color = colors[(i + offset) % colors.length];
      rockets.push({
        born: time + i * .34, color,
        x: [.25, .74, .45, .16, .84][i] + Math.random() * .08 - .04,
        y: .16 + Math.random() * .21,
        sparks: Array.from({ length: 126 }, (_, j) => {
          const a = j * 2.4;
          const speed = (.36 + Math.random() * .26) * (j % 3 ? 1 : .54);
          return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 1.1 + Math.random() * .85,
            color: j % 3 ? color : 0 };
        }),
      });
    }
    if (rockets.length > 20) rockets.splice(0, rockets.length - 20);
  }

  function drawFireworks() {
    while (rockets.length && time - rockets[0].born > 2.75) rockets.shift();
    for (const rocket of rockets) {
      const t = time - rocket.born - .78;
      const x = rocket.x * width;
      const y = rocket.y * height;
      if (t < 0) {
        for (let i = 0; i < 18; i++) {
          const f = 1 + (t - i * .009) / .78;
          if (f < 0) break;
          sparkle(x + (1 - f) * (width * .5 - x) * .38, y + (height - y) * (1 - f) ** 1.6,
            rocket.color, 15 - i * .6, 1 - i / 18);
        }
        continue;
      }
      sparkle(x, y, rocket.color, scale * .58, Math.max(0, 1 - t * 3));
      // Air drag slows the radial expansion while gravity bends the embers down.
      const flight = (1 - Math.exp(-1.8 * t)) * scale;
      const fall = t * t * .14 * scale;
      for (const p of rocket.sparks) {
        if (t >= p.life) continue;
        const alpha = (1 - (t / p.life) ** 2);
        const sx = x + p.vx * flight;
        const sy = y + p.vy * flight + fall;
        const trail = scale * .065 * Math.exp(-1.8 * t);
        sparkle(sx - p.vx * trail, sy - p.vy * trail - .065 * fall, p.color, 7, alpha * .55);
        sparkle(sx, sy, p.color, 5 + alpha * 7, alpha);
      }
    }
  }

  const veil = document.createElement('canvas');
  veil.width = 2;
  veil.height = 256;
  const brush = veil.getContext('2d');
  const curtain = brush.createLinearGradient(0, 0, 0, 256);
  curtain.addColorStop(0, '#5438ff00');
  curtain.addColorStop(.53, '#795fff69');
  curtain.addColorStop(.8, '#508effab');
  curtain.addColorStop(.96, '#68f9f8cb');
  curtain.addColorStop(1, '#55fbe500');
  brush.fillStyle = curtain;
  brush.fillRect(0, 0, 2, 256);

  function aurora(sign) {
    if (time - auroraStart > 1.4) {
      auroraStart = time;
      direction = sign;
    }
  }

  function drawSky(now, w, h, unit) {
    width = w;
    height = h;
    scale = unit;
    const dt = now - time;
    time = now;
    if (time >= automaticRelease) vortex(false);
    pull = clamp(pull + (sucking ? dt * .88 : -dt * 2.6));
    const age = time - release;
    blast = age < 1.35 ? Math.sin(Math.PI * Math.sqrt(age / 1.35)) ** 2 : 0;
    const t = time - auroraStart;
    if (t > 8) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fade = clamp((8 - t) * .5);
    const step = Math.max(2, Math.ceil(width / 750));
    for (let i = 0; i < 2; i++) {
      for (let x = 0; x < width; x += step) {
        const u = direction > 0 ? x / width : 1 - x / width;
        const a = u * 9 + i * 3 + t * .65;
        const edge = (.27 + .11 * i + .074 * Math.sin(a) + .023 * Math.cos(a * 2.7 + t)) * height;
        const length = (.38 + .13 * Math.sin(a * 1.6) + .04 * Math.sin(a * 21)) * height;
        const opacity = (.26 + .19 * Math.sin(a * 1.26) ** 2 + .08 * Math.sin(a * 34));
        ctx.globalAlpha = opacity * fade * clamp(t * 2.6 - u * 2);
        ctx.drawImage(veil, x, edge - length, step, length);
      }
    }
    ctx.restore();
  }

  function vortex(active, timed = false) {
    if (sucking === active) return;
    sucking = active;
    automaticRelease = timed ? time + 2.5 : Infinity;
    if (!active) release = time;
    else {
      pullStart = time;
      release = -Infinity;
    }
  }

  // Deform the original projected particles so they return to their current shape after release.
  function warp(point, particle) {
    if (!pull && !blast) return;
    const x = point.x - width * .5;
    const y = point.y - height * .5;
    const orbit = ((sucking ? time : release) - pullStart) * 1.9 % tau;
    const spin = pull * (5 + orbit + particle.drift + 2 / (.4 + Math.hypot(x, y) / scale));
    const r = 1 - pull * (.94 - .05 * Math.sin(particle.phase));
    const kick = blast * particle.drift * scale * .86;
    point.x = width * .5 + r * (x * Math.cos(spin) - y * Math.sin(spin)) + kick * Math.cos(particle.phase);
    point.y = height * .5 + r * (x * Math.sin(spin) + y * Math.cos(spin)) + kick * Math.sin(particle.phase);
  }

  function drawVortex() {
    if (!pull) return;
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-.25);
    const radius = scale * .22 * pull;
    ctx.globalAlpha = pull;
    haze(ctx, 0, 0, radius * 5, radius * 2.8, '#773ad6ba');
    for (let i = 0; i < 750; i++) {
      const angle = i * 2.4 + time * (2.5 - i / 550) + .09 * Math.sin(i * 27);
      const r = radius * (1.06 + 2.7 * (i / 750) ** 2 + .08 * Math.sin(i * 31));
      sparkle(Math.cos(angle) * r, Math.sin(angle) * r * .4, i % 3 ? 5 : 1, 5 + radius * .18, (1 - i / 750) * pull);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.min(1, pull * 2);
    ctx.fillStyle = '#02010b';
    ctx.strokeStyle = '#ffdca6';
    ctx.lineWidth = 1.5;
    ctx.shadowBlur = 14;
    ctx.shadowColor = '#ff9364';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawForeground() {
    drawVortex();
    drawTrails();
    drawFireworks();
  }

  return { trace, fireworks, aurora, drawSky, drawForeground, vortex, warp,
    get gravity() { return Math.max(pull, blast); },
  };
}
