const fs = require('fs');
const path = require('path');
const HME = require('h264-mp4-encoder');

const width = 640;
const height = 360;
const fps = 30;
const duration = 6;
const tineXs = [278, 306, 334, 362];
const spaghettiColors = [
  [238, 180, 62],
  [246, 196, 82],
  [232, 164, 45],
  [250, 205, 96],
  [236, 176, 54],
  [244, 190, 72],
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function ease(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function setPixel(frame, x, y, color, alpha = 1) {
  if (x < 0 || x >= width || y < 0 || y >= height) {
    return;
  }
  const index = (y * width + x) * 4;
  const inverse = 1 - alpha;
  frame[index] = Math.round(color[0] * alpha + frame[index] * inverse);
  frame[index + 1] = Math.round(color[1] * alpha + frame[index + 1] * inverse);
  frame[index + 2] = Math.round(color[2] * alpha + frame[index + 2] * inverse);
  frame[index + 3] = 255;
}

function fillEllipse(frame, cx, cy, rx, ry, color) {
  const minX = Math.max(0, Math.floor(cx - rx));
  const maxX = Math.min(width - 1, Math.ceil(cx + rx));
  const minY = Math.max(0, Math.floor(cy - ry));
  const maxY = Math.min(height - 1, Math.ceil(cy + ry));
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        setPixel(frame, x, y, color);
      }
    }
  }
}

function drawSegment(frame, x1, y1, x2, y2, thickness, color) {
  const radius = thickness / 2;
  const minX = Math.max(0, Math.floor(Math.min(x1, x2) - radius));
  const maxX = Math.min(width - 1, Math.ceil(Math.max(x1, x2) + radius));
  const minY = Math.max(0, Math.floor(Math.min(y1, y2) - radius));
  const maxY = Math.min(height - 1, Math.ceil(Math.max(y1, y2) + radius));
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;
      let t = lengthSquared === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lengthSquared;
      t = clamp(t, 0, 1);
      const distance = Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
      if (distance <= radius) {
        setPixel(frame, x, y, color);
      }
    }
  }
}

function drawBackground(frame) {
  const top = [250, 246, 238];
  const bottom = [232, 220, 199];
  for (let y = 0; y < height; y += 1) {
    const t = y / (height - 1);
    const color = top.map((value, index) => Math.round(value + (bottom[index] - value) * t));
    for (let x = 0; x < width; x += 1) {
      setPixel(frame, x, y, color);
    }
  }
}

function drawPlate(frame) {
  fillEllipse(frame, 320, 318, 240, 42, [190, 180, 165]);
  fillEllipse(frame, 320, 296, 235, 58, [206, 216, 224]);
  fillEllipse(frame, 320, 292, 220, 48, [245, 250, 252]);
  fillEllipse(frame, 320, 290, 185, 36, [255, 255, 255]);
}

function drawFork(frame) {
  const dark = [107, 114, 128];
  const silver = [199, 206, 214];
  const light = [248, 250, 252];
  drawSegment(frame, 320, 35, 320, 170, 30, dark);
  drawSegment(frame, 320, 35, 320, 170, 24, silver);
  drawSegment(frame, 314, 42, 314, 162, 5, light);
  drawSegment(frame, 320, 160, 320, 205, 34, dark);
  drawSegment(frame, 320, 160, 320, 205, 28, silver);
  drawSegment(frame, 278, 205, 362, 205, 16, dark);
  drawSegment(frame, 278, 205, 362, 205, 11, silver);
  for (const x of tineXs) {
    drawSegment(frame, x, 205, x, 292, 14, dark);
    drawSegment(frame, x, 205, x, 292, 9, silver);
    drawSegment(frame, x - 2, 210, x - 2, 285, 2, light);
  }
}

function makeStrand(index, progress, time) {
  const points = [];
  const count = 72;
  const localProgress = ease(clamp(progress * 1.15 - index * 0.03, 0, 1));
  const startX = 80 + index * 20;
  const startY = 252 + index * 8;
  const endX = 560 - index * 14;
  const endY = 268 + index * 5;
  const controlX = 320 + Math.sin(index * 1.8) * 100;
  const controlY = 205 + index * 10;
  const turns = 2.1 + (index % 3) * 0.35;
  const radius = 14 + (index % 2) * 3;
  for (let j = 0; j < count; j += 1) {
    const u = j / (count - 1);
    const looseX = (1 - u) * (1 - u) * startX + 2 * (1 - u) * u * controlX + u * u * endX;
    const looseY = (1 - u) * (1 - u) * startY + 2 * (1 - u) * u * controlY + u * u * endY;
    const angle = index * 1.25 + u * turns * Math.PI * 2 + time * 0.15 * localProgress;
    const helixX = tineXs[index % tineXs.length] + Math.cos(angle) * radius;
    const helixY = 190 + u * 105 + Math.sin(angle) * 4;
    points.push({
      x: looseX + (helixX - looseX) * localProgress,
      y: looseY + (helixY - looseY) * localProgress,
      z: Math.sin(angle) * localProgress,
    });
  }
  return points;
}

function drawStrandSegment(frame, a, b, color, back) {
  const thickness = back ? 7 : 8;
  const outline = back ? [126, 82, 26] : [145, 91, 25];
  const mainColor = back ? color.map((value) => Math.round(value * 0.82)) : color;
  drawSegment(frame, a.x, a.y, b.x, b.y, thickness + 4, outline);
  drawSegment(frame, a.x, a.y, b.x, b.y, thickness, mainColor);
  if (!back) {
    drawSegment(frame, a.x - 1, a.y - 1, b.x - 1, b.y - 1, 1.5, [255, 232, 150]);
  }
}

function renderFrame(frameIndex) {
  const time = frameIndex / fps;
  const frame = new Uint8Array(width * height * 4);
  drawBackground(frame);
  drawPlate(frame);
  const progress = ease(clamp((time - 0.4) / 4.8, 0, 1));
  const strands = Array.from({ length: spaghettiColors.length }, (_, index) => makeStrand(index, progress, time));
  for (let strandIndex = 0; strandIndex < strands.length; strandIndex += 1) {
    const points = strands[strandIndex];
    for (let j = 0; j < points.length - 1; j += 1) {
      const a = points[j];
      const b = points[j + 1];
      if ((a.z + b.z) / 2 < 0) {
        drawStrandSegment(frame, a, b, spaghettiColors[strandIndex], true);
      }
    }
  }
  drawFork(frame);
  for (let strandIndex = 0; strandIndex < strands.length; strandIndex += 1) {
    const points = strands[strandIndex];
    for (let j = 0; j < points.length - 1; j += 1) {
      const a = points[j];
      const b = points[j + 1];
      if ((a.z + b.z) / 2 >= 0) {
        drawStrandSegment(frame, a, b, spaghettiColors[strandIndex], false);
      }
    }
  }
  return frame;
}

async function main() {
  const outputPath = path.resolve(process.argv[2] || 'spaghetti.mp4');
  const encoder = await HME.createH264MP4Encoder();
  encoder.width = width;
  encoder.height = height;
  encoder.frameRate = fps;
  encoder.kbps = 2000;
  encoder.speed = 5;
  encoder.groupOfPictures = 30;
  encoder.outputFilename = 'spaghetti.mp4';
  encoder.initialize();
  const totalFrames = fps * duration;
  for (let frameIndex = 0; frameIndex < totalFrames; frameIndex += 1) {
    encoder.addFrameRgba(renderFrame(frameIndex));
    if (frameIndex % 30 === 0) {
      console.log(`Frame ${frameIndex}/${totalFrames}`);
    }
  }
  encoder.finalize();
  const output = encoder.FS.readFile(encoder.outputFilename);
  fs.writeFileSync(outputPath, output);
  encoder.delete();
  console.log(`Created ${outputPath} (${output.length} bytes)`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { renderFrame, width, height, fps, duration };
