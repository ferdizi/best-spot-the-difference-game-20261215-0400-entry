// Scene painter: draws one rich procedural picture panel. The right
// panel applies the level's seeded difference mutations, so the two
// pictures are near-identical twins with a handful of fair changes.

function seededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function roundedRect(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function triangle(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function outline(ctx, width) {
  ctx.strokeStyle = "rgba(20,26,48,0.35)";
  ctx.lineWidth = width;
  ctx.stroke();
}

function paintBackdrop(ctx, level) {
  const sky = ctx.createLinearGradient(0, 0, 0, level.groundLine);
  sky.addColorStop(0, level.sky[0]);
  sky.addColorStop(0.62, level.sky[1]);
  sky.addColorStop(1, level.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 600, 600);
  // Distant hills / rooftops silhouette for depth.
  ctx.fillStyle = "rgba(20,30,60,0.28)";
  ctx.beginPath();
  ctx.moveTo(0, level.groundLine);
  for (let x = 0; x <= 600; x += 60) {
    ctx.lineTo(x, level.groundLine - 46 - 34 * Math.abs(Math.sin(x * 0.017 + level.name.length)));
  }
  ctx.lineTo(600, level.groundLine);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = level.ground;
  ctx.fillRect(0, level.groundLine, 600, 600 - level.groundLine);
  // Seeded texture: sparkles on water, pebbles, grass tufts, paving.
  const rand = seededRandom(level.name.length * 977 + 41);
  for (let i = 0; i < 150; i++) {
    const x = rand() * 600;
    const y = level.groundLine + 8 + rand() * (592 - level.groundLine);
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.16)";
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + rand() * 11, 1.6 + rand() * 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 46; i++) {
    const x = rand() * 600;
    const y = 14 + rand() * (level.groundLine - 40);
    ctx.fillStyle = "rgba(255,255,255,0.20)";
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + rand() * 5, 1.2 + rand() * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (level.theme === "harbor" || level.theme === "beach") {
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    for (let row = 0; row < 4; row++) {
      const y = level.groundLine + 26 + row * 44;
      ctx.beginPath();
      for (let x = 0; x <= 600; x += 24) {
        const yy = y + Math.sin(x * 0.05 + row * 2) * 4;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }
  if (level.theme === "harbor") {
    // Wooden dock along the bottom for the cat and barrels to sit on.
    ctx.fillStyle = "#8d5a2b";
    ctx.fillRect(0, 548, 600, 52);
    ctx.strokeStyle = "rgba(60,35,15,0.6)";
    ctx.lineWidth = 3;
    for (let x = 0; x <= 600; x += 54) {
      ctx.beginPath();
      ctx.moveTo(x, 548);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 548);
    ctx.lineTo(600, 548);
    ctx.stroke();
  }
  // Festive bunting strung across every sky: two sagging garlands of
  // bright pennants, identical in both twins, for poster density.
  const pennants = ["#ef476f", "#ffd166", "#06d6a0", "#4361ee", "#ff9770", "#c77dff"];
  for (const [baseY, sag] of [[26, 44], [64, 36]]) {
    ctx.strokeStyle = "rgba(20,26,48,0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 600; x += 20) {
      const y = baseY + Math.sin((x / 600) * Math.PI) * sag;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const x = 26 + i * 50;
      const y = baseY + Math.sin((x / 600) * Math.PI) * sag;
      triangle(ctx, x - 13, y, x + 13, y, x, y + 30, pennants[(i + baseY) % pennants.length]);
    }
  }
  // Foreground confetti dots along the bottom edge, seeded per scene.
  const fg = seededRandom(level.name.length * 331 + 7);
  for (let i = 0; i < 70; i++) {
    circle(ctx, fg() * 600, 566 + fg() * 30, 2.5 + fg() * 3.5, pennants[i % pennants.length]);
  }
  if (level.theme === "snow") {
    for (let i = 0; i < 130; i++) {
      circle(ctx, fg() * 600, fg() * 600, 2 + fg() * 3.4, "rgba(255,255,255,0.85)");
    }
  }
  if (level.theme === "desert") {
    ctx.strokeStyle = "rgba(160,100,40,0.5)";
    ctx.lineWidth = 4;
    for (let row = 0; row < 4; row++) {
      const y = level.groundLine + 34 + row * 42;
      ctx.beginPath();
      for (let x = 0; x <= 600; x += 24) {
        const yy = y + Math.sin(x * 0.04 + row * 1.7) * 7;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Oasis pond in front of the palms.
    ctx.fillStyle = "#48cae4";
    ctx.beginPath();
    ctx.ellipse(300, 470, 118, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // V3 density pass: a third garland, drifting sparkle motes through
  // the whole picture and a flower-and-grass fringe along the very
  // bottom, identical in both twins so the hunt stays fair.
  ctx.strokeStyle = "rgba(20,26,48,0.4)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= 600; x += 20) {
    const y = 104 + Math.sin((x / 600) * Math.PI) * 30;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const x = 26 + i * 50;
    const y = 104 + Math.sin((x / 600) * Math.PI) * 30;
    triangle(ctx, x - 11, y, x + 11, y, x, y + 24, pennants[(i + 3) % pennants.length]);
  }
  const motes = seededRandom(level.name.length * 733 + 19);
  for (let i = 0; i < 110; i++) {
    circle(ctx, motes() * 600, motes() * 600, 1.6 + motes() * 2.8, "rgba(255,255,255,0.5)");
  }
  for (let i = 0; i < 26; i++) {
    const x = 12 + i * 23 + motes() * 8;
    ctx.strokeStyle = "rgba(27,67,50,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 600);
    ctx.quadraticCurveTo(x + 3, 578, x + 7, 566 + motes() * 10);
    ctx.stroke();
    const fy = 564 + motes() * 10;
    circle(ctx, x + 7, fy, 5.5, pennants[i % pennants.length]);
    circle(ctx, x + 7, fy, 2.2, "#fff3b0");
  }
  if (level.theme === "market" || level.theme === "bakery" || level.theme === "city") {
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 3;
    for (let x = 30; x < 600; x += 72) {
      ctx.beginPath();
      ctx.moveTo(x, level.groundLine);
      ctx.lineTo(x - 26, 600);
      ctx.stroke();
    }
  }
}

function paintPattern(ctx, o, patterned) {
  if (!patterned) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.size * 0.55, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 5;
  for (let d = -o.size; d < o.size; d += 15) {
    ctx.beginPath();
    ctx.moveTo(o.x + d, o.y - o.size);
    ctx.lineTo(o.x + d + o.size * 0.7, o.y + o.size);
    ctx.stroke();
  }
  ctx.restore();
}

const PAINTERS = {
  sun(ctx, o) {
    ctx.strokeStyle = o.colour;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(o.x + Math.cos(a) * o.size * 0.62, o.y + Math.sin(a) * o.size * 0.62);
      ctx.lineTo(o.x + Math.cos(a) * o.size * 0.92, o.y + Math.sin(a) * o.size * 0.92);
      ctx.stroke();
    }
    circle(ctx, o.x, o.y, o.size * 0.56, o.colour);
    circle(ctx, o.x - o.size * 0.18, o.y - o.size * 0.1, 4.5, "#7a4a12");
    circle(ctx, o.x + o.size * 0.18, o.y - o.size * 0.1, 4.5, "#7a4a12");
    ctx.strokeStyle = "#7a4a12";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(o.x, o.y + o.size * 0.08, o.size * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  },
  moon(ctx, o) {
    circle(ctx, o.x, o.y, o.size * 0.68, "rgba(254,250,224,0.28)");
    circle(ctx, o.x, o.y, o.size * 0.56, o.colour);
    circle(ctx, o.x - o.size * 0.26, o.y + o.size * 0.2, 6, "rgba(190,170,100,0.55)");
    circle(ctx, o.x + o.size * 0.3, o.y + o.size * 0.3, 4.5, "rgba(190,170,100,0.55)");
    ctx.strokeStyle = "#8a7a3a";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(o.x - o.size * 0.18, o.y - o.size * 0.12, 6, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.x + o.size * 0.2, o.y - o.size * 0.12, 6, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.x, o.y + o.size * 0.14, o.size * 0.16, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  },
  cloud(ctx, o) {
    circle(ctx, o.x - o.size * 0.42, o.y + 4, o.size * 0.4, o.colour);
    circle(ctx, o.x, o.y - o.size * 0.16, o.size * 0.52, o.colour);
    circle(ctx, o.x + o.size * 0.44, o.y + 5, o.size * 0.38, o.colour);
    roundedRect(ctx, o.x - o.size * 0.72, o.y, o.size * 1.44, o.size * 0.42, o.size * 0.2, o.colour);
  },
  bird(ctx, o) {
    ctx.strokeStyle = o.colour;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(o.x - o.size * 0.42, o.y, o.size * 0.46, Math.PI * 1.12, Math.PI * 1.92);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.x + o.size * 0.42, o.y, o.size * 0.46, Math.PI * 1.08, Math.PI * 1.88);
    ctx.stroke();
    circle(ctx, o.x, o.y + 2, 4.5, o.colour);
  },
  star(ctx, o) {
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? o.size : o.size * 0.45;
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const px = o.x + Math.cos(a) * r;
      const py = o.y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  },
  lighthouse(ctx, o) {
    const w = o.size * 0.44;
    ctx.fillStyle = "#f8f9fa";
    ctx.beginPath();
    ctx.moveTo(o.x - w / 2, o.y + o.size * 0.72);
    ctx.lineTo(o.x - w * 0.34, o.y - o.size * 0.42);
    ctx.lineTo(o.x + w * 0.34, o.y - o.size * 0.42);
    ctx.lineTo(o.x + w / 2, o.y + o.size * 0.72);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 3);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = o.colour;
    ctx.fillRect(o.x - w, o.y - o.size * 0.18, w * 2, o.size * 0.26);
    ctx.fillRect(o.x - w, o.y + o.size * 0.3, w * 2, o.size * 0.26);
    ctx.restore();
    roundedRect(ctx, o.x - w * 0.42, o.y - o.size * 0.72, w * 0.84, o.size * 0.34, 5, "#ffd166");
    triangle(ctx, o.x - w * 0.58, o.y - o.size * 0.7, o.x + w * 0.58, o.y - o.size * 0.7, o.x, o.y - o.size * 1.02, o.colour);
    circle(ctx, o.x, o.y + o.size * 0.52, 7, "#24304d");
  },
  house(ctx, o) {
    const w = o.size * 1.25;
    const h = o.size * 0.95;
    roundedRect(ctx, o.x - w / 2, o.y - h / 2, w, h, 6, o.colour);
    outline(ctx, 3);
    triangle(ctx, o.x - w * 0.62, o.y - h / 2, o.x + w * 0.62, o.y - h / 2, o.x, o.y - h * 1.12, "#8d3b2f");
    roundedRect(ctx, o.x - 11, o.y + h * 0.08, 22, h * 0.42, 9, "#5a3a22");
    roundedRect(ctx, o.x - w * 0.36, o.y - h * 0.3, 20, 20, 4, "#fff3b0");
    roundedRect(ctx, o.x + w * 0.36 - 20, o.y - h * 0.3, 20, 20, 4, "#fff3b0");
    ctx.strokeStyle = "rgba(90,58,34,0.7)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(o.x - w * 0.36, o.y - h * 0.3, 20, 20);
    ctx.strokeRect(o.x + w * 0.36 - 20, o.y - h * 0.3, 20, 20);
  },
  building(ctx, o) {
    const w = o.size * 0.92;
    const h = o.size * 2.05;
    roundedRect(ctx, o.x - w / 2, o.y - h / 2, w, h, 5, o.colour);
    outline(ctx, 3);
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 3; col++) {
        const lit = (row * 3 + col + Math.round(o.x)) % 3 !== 0;
        roundedRect(ctx, o.x - w * 0.34 + col * w * 0.26, o.y - h * 0.42 + row * h * 0.145, w * 0.16, h * 0.085, 3, lit ? "#ffd166" : "#1c2541");
      }
    }
    roundedRect(ctx, o.x - 12, o.y + h * 0.36, 24, h * 0.14, 8, "#141a30");
  },
  boat(ctx, o) {
    ctx.strokeStyle = "#5a3a22";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - o.size * 0.95);
    ctx.lineTo(o.x, o.y + o.size * 0.2);
    ctx.stroke();
    triangle(ctx, o.x + 4, o.y - o.size * 0.92, o.x + 4, o.y + o.size * 0.12, o.x + o.size * 0.62, o.y + o.size * 0.12, "#ffffff");
    triangle(ctx, o.x - 4, o.y - o.size * 0.78, o.x - 4, o.y + o.size * 0.12, o.x - o.size * 0.5, o.y + o.size * 0.12, "#ffe5ec");
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    ctx.moveTo(o.x - o.size * 0.78, o.y + o.size * 0.18);
    ctx.lineTo(o.x + o.size * 0.78, o.y + o.size * 0.18);
    ctx.lineTo(o.x + o.size * 0.52, o.y + o.size * 0.58);
    ctx.lineTo(o.x - o.size * 0.52, o.y + o.size * 0.58);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 3);
    circle(ctx, o.x - o.size * 0.3, o.y + o.size * 0.37, 6, "#ffffff");
    circle(ctx, o.x + o.size * 0.28, o.y + o.size * 0.37, 6, "#ffffff");
  },
  flag(ctx, o) {
    ctx.strokeStyle = "#5a3a22";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(o.x - o.size * 0.5, o.y - o.size * 0.8);
    ctx.lineTo(o.x - o.size * 0.5, o.y + o.size * 0.9);
    ctx.stroke();
    triangle(ctx, o.x - o.size * 0.5, o.y - o.size * 0.8, o.x - o.size * 0.5, o.y - o.size * 0.1, o.x + o.size * 0.85, o.y - o.size * 0.45, o.colour);
  },
  lantern(ctx, o) {
    ctx.strokeStyle = "rgba(30,30,50,0.65)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - o.size * 1.25);
    ctx.lineTo(o.x, o.y - o.size * 0.72);
    ctx.stroke();
    circle(ctx, o.x, o.y, o.size * 0.78, "rgba(255,209,102,0.30)");
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    ctx.ellipse(o.x, o.y, o.size * 0.55, o.size * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx, 2.5);
    ctx.strokeStyle = "rgba(120,60,20,0.55)";
    ctx.lineWidth = 2.5;
    for (const dx of [-0.3, 0, 0.3]) {
      ctx.beginPath();
      ctx.ellipse(o.x, o.y, Math.abs(dx) * o.size + 2, o.size * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    roundedRect(ctx, o.x - 8, o.y - o.size * 0.86, 16, 8, 3, "#8d3b2f");
    roundedRect(ctx, o.x - 8, o.y + o.size * 0.76, 16, 8, 3, "#8d3b2f");
  },
  lamp(ctx, o) {
    ctx.strokeStyle = "#141a30";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.size * 1.15);
    ctx.lineTo(o.x, o.y - o.size * 0.55);
    ctx.stroke();
    circle(ctx, o.x, o.y - o.size * 0.72, o.size * 0.72, "rgba(255,209,102,0.32)");
    circle(ctx, o.x, o.y - o.size * 0.72, o.size * 0.4, o.colour);
    outline(ctx, 3);
  },
  barrel(ctx, o) {
    roundedRect(ctx, o.x - o.size * 0.52, o.y - o.size * 0.66, o.size * 1.04, o.size * 1.32, 9, o.colour);
    outline(ctx, 3);
    ctx.strokeStyle = "rgba(60,35,15,0.65)";
    ctx.lineWidth = 4;
    for (const dy of [-0.34, 0.02, 0.38]) {
      ctx.beginPath();
      ctx.moveTo(o.x - o.size * 0.52, o.y + dy * o.size);
      ctx.lineTo(o.x + o.size * 0.52, o.y + dy * o.size);
      ctx.stroke();
    }
  },
  cat(ctx, o) {
    circle(ctx, o.x, o.y + o.size * 0.28, o.size * 0.52, o.colour);
    circle(ctx, o.x, o.y - o.size * 0.42, o.size * 0.44, o.colour);
    triangle(ctx, o.x - o.size * 0.4, o.y - o.size * 0.68, o.x - o.size * 0.12, o.y - o.size * 0.72, o.x - o.size * 0.34, o.y - o.size * 1.08, o.colour);
    triangle(ctx, o.x + o.size * 0.4, o.y - o.size * 0.68, o.x + o.size * 0.12, o.y - o.size * 0.72, o.x + o.size * 0.34, o.y - o.size * 1.08, o.colour);
    circle(ctx, o.x - o.size * 0.17, o.y - o.size * 0.46, 3.6, "#ffffff");
    circle(ctx, o.x + o.size * 0.17, o.y - o.size * 0.46, 3.6, "#ffffff");
    ctx.strokeStyle = o.colour;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(o.x + o.size * 0.62, o.y + o.size * 0.34, o.size * 0.42, Math.PI * 0.1, Math.PI * 1.05);
    ctx.stroke();
  },
  fish(ctx, o) {
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    ctx.ellipse(o.x, o.y, o.size * 0.78, o.size * 0.42, -0.25, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx, 2.5);
    triangle(ctx, o.x - o.size * 0.62, o.y + 3, o.x - o.size * 1.08, o.y - o.size * 0.42, o.x - o.size * 1.02, o.y + o.size * 0.46, o.colour);
    circle(ctx, o.x + o.size * 0.42, o.y - 4, 4, "#24304d");
  },
  flower(ctx, o) {
    ctx.strokeStyle = "#2d6a4f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.size * 0.4);
    ctx.lineTo(o.x, o.y + o.size * 1.25);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      circle(ctx, o.x + Math.cos(a) * o.size * 0.5, o.y + Math.sin(a) * o.size * 0.5, o.size * 0.42, o.colour);
    }
    circle(ctx, o.x, o.y, o.size * 0.36, "#ffd166");
  },
  sign(ctx, o) {
    ctx.fillStyle = "#6f4518";
    ctx.fillRect(o.x - 4, o.y, 8, o.size * 1.15);
    roundedRect(ctx, o.x - o.size * 0.95, o.y - o.size * 0.72, o.size * 1.9, o.size * 0.82, 7, o.colour);
    outline(ctx, 3);
    ctx.fillStyle = "#fff3b0";
    ctx.font = `bold ${Math.round(o.size * 0.52)}px Verdana, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★ ★", o.x, o.y - o.size * 0.3);
  },
  balloon(ctx, o) {
    ctx.strokeStyle = "rgba(30,30,50,0.6)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.size * 0.85);
    ctx.quadraticCurveTo(o.x + 9, o.y + o.size * 1.35, o.x - 4, o.y + o.size * 1.9);
    ctx.stroke();
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    ctx.ellipse(o.x, o.y, o.size * 0.66, o.size * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx, 2.5);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.ellipse(o.x - o.size * 0.24, o.y - o.size * 0.3, o.size * 0.16, o.size * 0.3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    triangle(ctx, o.x - 6, o.y + o.size * 0.8, o.x + 6, o.y + o.size * 0.8, o.x, o.y + o.size * 1.0, o.colour);
  },
  stall(ctx, o) {
    roundedRect(ctx, o.x - o.size * 0.72, o.y - o.size * 0.05, o.size * 1.44, o.size * 0.95, 6, "#8d5a2b");
    outline(ctx, 3);
    for (let i = 0; i < 5; i++) {
      const fx = o.x - o.size * 0.58 + i * o.size * 0.29;
      circle(ctx, fx, o.y + o.size * 0.22, o.size * 0.13, ["#ff5964", "#ffd166", "#06d6a0", "#ff9770", "#c77dff"][i]);
      circle(ctx, fx + 7, o.y + o.size * 0.48, o.size * 0.12, ["#ffd166", "#06d6a0", "#ff5964", "#c77dff", "#ff9770"][i]);
    }
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    ctx.moveTo(o.x - o.size * 0.92, o.y - o.size * 0.28);
    ctx.lineTo(o.x, o.y - o.size * 1.02);
    ctx.lineTo(o.x + o.size * 0.92, o.y - o.size * 0.28);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 3);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let x = -o.size; x < o.size; x += o.size * 0.34) {
      ctx.fillRect(o.x + x, o.y - o.size * 1.1, o.size * 0.17, o.size * 0.95);
    }
    ctx.restore();
    ctx.strokeStyle = "#6f4518";
    ctx.lineWidth = 6;
    for (const dx of [-0.66, 0.66]) {
      ctx.beginPath();
      ctx.moveTo(o.x + dx * o.size, o.y - o.size * 0.3);
      ctx.lineTo(o.x + dx * o.size, o.y + o.size * 0.9);
      ctx.stroke();
    }
  },
  tree(ctx, o) {
    ctx.fillStyle = "#6f4518";
    ctx.fillRect(o.x - 7, o.y + o.size * 0.18, 14, o.size * 0.85);
    circle(ctx, o.x, o.y - o.size * 0.42, o.size * 0.58, o.colour);
    circle(ctx, o.x - o.size * 0.42, o.y - o.size * 0.05, o.size * 0.42, o.colour);
    circle(ctx, o.x + o.size * 0.42, o.y - o.size * 0.05, o.size * 0.42, o.colour);
    circle(ctx, o.x, o.y + o.size * 0.12, o.size * 0.46, o.colour);
    for (const [dx, dy] of [[-0.3, -0.5], [0.24, -0.66], [0.4, -0.05], [-0.44, 0.08], [0.02, -0.18]]) {
      circle(ctx, o.x + dx * o.size, o.y + dy * o.size, 5.5, "#ff5964");
    }
  },
  tent(ctx, o) {
    triangle(ctx, o.x - o.size, o.y + o.size * 0.72, o.x + o.size, o.y + o.size * 0.72, o.x, o.y - o.size * 0.78, o.colour);
    outline(ctx, 3);
    triangle(ctx, o.x - o.size * 0.34, o.y + o.size * 0.72, o.x + o.size * 0.34, o.y + o.size * 0.72, o.x, o.y - o.size * 0.18, "#5a3a22");
    ctx.strokeStyle = "#8d3b2f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - o.size * 0.78);
    ctx.lineTo(o.x, o.y - o.size * 1.08);
    ctx.stroke();
    triangle(ctx, o.x, o.y - o.size * 1.08, o.x, o.y - o.size * 0.84, o.x + o.size * 0.34, o.y - o.size * 0.96, "#e63946");
  },
  mushroom(ctx, o) {
    roundedRect(ctx, o.x - o.size * 0.3, o.y, o.size * 0.6, o.size * 0.85, 8, "#fff1d6");
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    ctx.arc(o.x, o.y + 4, o.size * 0.78, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 3);
    circle(ctx, o.x - o.size * 0.34, o.y - o.size * 0.3, 6, "#ffffff");
    circle(ctx, o.x + o.size * 0.2, o.y - o.size * 0.48, 7, "#ffffff");
    circle(ctx, o.x + o.size * 0.48, o.y - o.size * 0.16, 5, "#ffffff");
  },
  umbrella(ctx, o) {
    ctx.strokeStyle = "#5a3a22";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - o.size * 0.1);
    ctx.lineTo(o.x + o.size * 0.24, o.y + o.size * 1.05);
    ctx.stroke();
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.size, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 3);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let x = -o.size; x < o.size; x += o.size * 0.42) {
      ctx.beginPath();
      ctx.moveTo(o.x + x, o.y + 4);
      ctx.lineTo(o.x, o.y - o.size);
      ctx.lineTo(o.x + x + o.size * 0.21, o.y + 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },
  shell(ctx, o) {
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    ctx.arc(o.x, o.y + o.size * 0.3, o.size * 0.72, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 3);
    ctx.strokeStyle = "rgba(160,80,60,0.65)";
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(o.x, o.y + o.size * 0.32);
      ctx.lineTo(o.x + i * o.size * 0.3, o.y - o.size * 0.42 + Math.abs(i) * 5);
      ctx.stroke();
    }
  },
  crab(ctx, o) {
    ctx.strokeStyle = o.colour;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 3; leg++) {
        ctx.beginPath();
        ctx.moveTo(o.x + side * o.size * 0.5, o.y + leg * 7);
        ctx.lineTo(o.x + side * o.size * 1.05, o.y + 12 + leg * 8);
        ctx.stroke();
      }
      circle(ctx, o.x + side * o.size * 0.88, o.y - o.size * 0.42, o.size * 0.34, o.colour);
    }
    ctx.fillStyle = o.colour;
    ctx.beginPath();
    ctx.ellipse(o.x, o.y, o.size * 0.66, o.size * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, o.x - 9, o.y - o.size * 0.52, 6, "#ffffff");
    circle(ctx, o.x + 9, o.y - o.size * 0.52, 6, "#ffffff");
    circle(ctx, o.x - 9, o.y - o.size * 0.52, 3, "#24304d");
    circle(ctx, o.x + 9, o.y - o.size * 0.52, 3, "#24304d");
  },
  cake(ctx, o) {
    roundedRect(ctx, o.x - o.size * 0.72, o.y + o.size * 0.06, o.size * 1.44, o.size * 0.62, 7, "#fff1d6");
    outline(ctx, 3);
    roundedRect(ctx, o.x - o.size * 0.56, o.y - o.size * 0.42, o.size * 1.12, o.size * 0.52, 7, o.colour);
    outline(ctx, 3);
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 5; i++) {
      circle(ctx, o.x - o.size * 0.44 + i * o.size * 0.22, o.y - o.size * 0.42, o.size * 0.13, "#ffffff");
    }
    circle(ctx, o.x, o.y - o.size * 0.66, o.size * 0.18, "#e63946");
    ctx.strokeStyle = "#2d6a4f";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - o.size * 0.8);
    ctx.quadraticCurveTo(o.x + 8, o.y - o.size * 0.98, o.x + 14, o.y - o.size * 0.92);
    ctx.stroke();
    ctx.strokeStyle = "#8d5a2b";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(o.x - o.size * 0.85, o.y + o.size * 0.72);
    ctx.lineTo(o.x + o.size * 0.85, o.y + o.size * 0.72);
    ctx.stroke();
  },
  snowman(ctx, o) {
    circle(ctx, o.x, o.y + o.size * 0.42, o.size * 0.58, "#ffffff");
    outline(ctx, 3);
    circle(ctx, o.x, o.y - o.size * 0.38, o.size * 0.42, "#ffffff");
    outline(ctx, 3);
    roundedRect(ctx, o.x - o.size * 0.42, o.y - o.size * 0.92, o.size * 0.84, o.size * 0.2, 5, "#24304d");
    roundedRect(ctx, o.x - o.size * 0.28, o.y - o.size * 1.3, o.size * 0.56, o.size * 0.44, 5, "#24304d");
    roundedRect(ctx, o.x - o.size * 0.28, o.y - o.size * 0.98, o.size * 0.56, o.size * 0.14, 4, o.colour);
    // Scarf in the object's colour: the seeded difference recolours it.
    roundedRect(ctx, o.x - o.size * 0.4, o.y - o.size * 0.08, o.size * 0.8, o.size * 0.2, 8, o.colour);
    roundedRect(ctx, o.x + o.size * 0.14, o.y + o.size * 0.08, o.size * 0.22, o.size * 0.52, 7, o.colour);
    circle(ctx, o.x - o.size * 0.15, o.y - o.size * 0.46, 3.6, "#24304d");
    circle(ctx, o.x + o.size * 0.15, o.y - o.size * 0.46, 3.6, "#24304d");
    triangle(ctx, o.x, o.y - o.size * 0.38, o.x, o.y - o.size * 0.26, o.x + o.size * 0.34, o.y - o.size * 0.32, "#e2703a");
    circle(ctx, o.x, o.y + o.size * 0.34, 4.5, "#24304d");
    circle(ctx, o.x, o.y + o.size * 0.58, 4.5, "#24304d");
    ctx.strokeStyle = "#6f4518";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(o.x - o.size * 0.5, o.y + o.size * 0.2);
    ctx.lineTo(o.x - o.size * 0.95, o.y - o.size * 0.22);
    ctx.moveTo(o.x + o.size * 0.5, o.y + o.size * 0.2);
    ctx.lineTo(o.x + o.size * 0.95, o.y - o.size * 0.3);
    ctx.stroke();
  },
  gift(ctx, o) {
    roundedRect(ctx, o.x - o.size * 0.62, o.y - o.size * 0.3, o.size * 1.24, o.size * 0.95, 6, o.colour);
    outline(ctx, 3);
    roundedRect(ctx, o.x - o.size * 0.72, o.y - o.size * 0.62, o.size * 1.44, o.size * 0.36, 6, o.colour);
    outline(ctx, 3);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(o.x - o.size * 0.13, o.y - o.size * 0.62, o.size * 0.26, o.size * 1.27);
    circle(ctx, o.x - o.size * 0.24, o.y - o.size * 0.78, o.size * 0.2, "#ffd166");
    circle(ctx, o.x + o.size * 0.24, o.y - o.size * 0.78, o.size * 0.2, "#ffd166");
    circle(ctx, o.x, o.y - o.size * 0.72, o.size * 0.14, "#e2703a");
  },
  cactus(ctx, o) {
    ctx.fillStyle = o.colour;
    roundedRect(ctx, o.x - o.size * 0.26, o.y - o.size * 0.95, o.size * 0.52, o.size * 1.9, o.size * 0.26, o.colour);
    outline(ctx, 3);
    roundedRect(ctx, o.x - o.size * 0.78, o.y - o.size * 0.5, o.size * 0.34, o.size * 0.78, o.size * 0.17, o.colour);
    roundedRect(ctx, o.x + o.size * 0.44, o.y - o.size * 0.72, o.size * 0.34, o.size * 0.92, o.size * 0.17, o.colour);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    for (const dx of [-0.12, 0.12]) {
      ctx.beginPath();
      ctx.moveTo(o.x + dx * o.size, o.y - o.size * 0.8);
      ctx.lineTo(o.x + dx * o.size, o.y + o.size * 0.8);
      ctx.stroke();
    }
    circle(ctx, o.x, o.y - o.size * 1.02, o.size * 0.2, "#ff70a6");
    circle(ctx, o.x, o.y - o.size * 1.02, o.size * 0.09, "#ffd166");
  },
  pyramid(ctx, o) {
    triangle(ctx, o.x - o.size, o.y + o.size * 0.72, o.x + o.size, o.y + o.size * 0.72, o.x, o.y - o.size * 0.85, o.colour);
    outline(ctx, 3);
    triangle(ctx, o.x, o.y - o.size * 0.85, o.x + o.size, o.y + o.size * 0.72, o.x, o.y + o.size * 0.72, "rgba(120,70,30,0.35)");
    ctx.strokeStyle = "rgba(120,70,30,0.55)";
    ctx.lineWidth = 3;
    for (let row = 1; row <= 3; row++) {
      const y = o.y - o.size * 0.85 + row * o.size * 0.4;
      const half = o.size * (row * 0.26);
      ctx.beginPath();
      ctx.moveTo(o.x - half, y);
      ctx.lineTo(o.x + half, y);
      ctx.stroke();
    }
    triangle(ctx, o.x - o.size * 0.16, o.y + o.size * 0.72, o.x + o.size * 0.16, o.y + o.size * 0.72, o.x, o.y + o.size * 0.28, "#5a3a22");
  },
};

export function paintScenePanel(ctx, level, variant, px, py, pw, ph) {
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(pw / 600, ph / 600);
  ctx.beginPath();
  ctx.rect(0, 0, 600, 600);
  ctx.clip();
  paintBackdrop(ctx, level);
  const mutations = new Map();
  if (variant === "right") {
    for (const diff of level.differences) mutations.set(diff.index, diff);
  }
  level.objects.forEach((base, index) => {
    const diff = mutations.get(index);
    if (diff && diff.kind === "missing") return;
    const o = { ...base };
    if (diff && diff.kind === "colour") o.colour = diff.to;
    if (diff && diff.kind === "size") o.size = base.size * diff.factor;
    const painter = PAINTERS[o.kind];
    if (painter) painter(ctx, o);
    if (diff && diff.kind === "pattern") paintPattern(ctx, o, true);
  });
  ctx.restore();
}
