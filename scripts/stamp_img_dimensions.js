#!/usr/bin/env node

/**
 * Stamp intrinsic width/height on <img> tags.
 *
 * An <img> with no dimensions reserves no space, so the page reflows when the
 * photo arrives: that shift is the largest layout-instability source left on
 * these pages, and it is worst on a phone. `width` and `height` attributes
 * equal to the file's intrinsic size let the browser reserve the right box
 * before the bytes land; CSS still decides the rendered size, so nothing
 * moves visually.
 *
 *   node scripts/stamp_img_dimensions.js          # stamp pages
 *   node scripts/stamp_img_dimensions.js --check  # fail if any page is stale
 *
 * Skips images that are remote, inline, `srcset`-driven (the chosen candidate
 * has its own size) or SVG (a vector has no meaningful intrinsic pixel size).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'verification', 'reports', 'templates']);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
      walk(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith('.html')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function imageSize(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const head = Buffer.alloc(32);
    const n = fs.readSync(fd, head, 0, 32, 0);
    if (n < 10) return null;

    if (head.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      return { w: head.readUInt32BE(16), h: head.readUInt32BE(20) };
    }
    if (head.slice(0, 3).toString('ascii') === 'GIF') {
      return { w: head.readUInt16LE(6), h: head.readUInt16LE(8) };
    }
    if (head.slice(0, 4).toString('ascii') === 'RIFF' && head.slice(8, 12).toString('ascii') === 'WEBP') {
      const kind = head.slice(12, 16).toString('ascii');
      if (kind === 'VP8X') {
        return { w: 1 + head.readUIntLE(24, 3), h: 1 + head.readUIntLE(27, 3) };
      }
      if (kind === 'VP8L') {
        const bits = head.readUInt32LE(21);
        return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >> 14) & 0x3fff) };
      }
      if (kind === 'VP8 ') {
        return { w: head.readUInt16LE(26) & 0x3fff, h: head.readUInt16LE(28) & 0x3fff };
      }
      return null;
    }
    if (head[0] === 0xff && head[1] === 0xd8) {
      const buf = fs.readFileSync(file);
      let i = 2;
      while (i < buf.length - 9) {
        if (buf[i] !== 0xff) { i++; continue; }
        const marker = buf[i + 1];
        const len = buf.readUInt16BE(i + 2);
        const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
        if (isSof) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
        i += 2 + len;
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

function stripDims(tag) {
  return tag.replace(/\s+(width|height)="[^"]*"/gi, '');
}

function stampPage(file, write) {
  const html = fs.readFileSync(file, 'utf-8');
  let changed = 0;
  const out = html.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = /src="([^"]+)"/i.exec(tag);
    if (!src) return tag;
    const value = src[1];
    if (/^[a-z]+:|^\/\/|^#/i.test(value)) return tag;
    if (/\bsrcset=/i.test(tag)) return tag;
    if (/\.svgz?(\?|#|$)/i.test(value)) return tag;

    const target = path.resolve(path.dirname(file), value.split(/[?#]/)[0]);
    const size = imageSize(target);
    if (!size || !size.w || !size.h) return tag;

    const declared = /width="(\d+)"/i.exec(tag) && /height="(\d+)"/i.exec(tag);
    if (declared) {
      // An explicit dimension that disagrees with the file is a stretched
      // image; the numbers here describe the file, not the design.
      if (Number(declared[1]) !== size.w) return tag;
      return tag;
    }
    changed++;
    return stripDims(tag).replace(/^<img\b/i, `<img width="${size.w}" height="${size.h}"`);
  });
  if (changed && write) fs.writeFileSync(file, out);
  return changed;
}

const check = process.argv.includes('--check');
let files = 0;
let images = 0;
const stale = [];

for (const file of walk(ROOT)) {
  const changed = stampPage(file, !check);
  if (changed) { files++; images += changed; stale.push(path.relative(ROOT, file)); }
}

if (check) {
  if (files) {
    console.error(`${files} page(s) have images without dimensions:`);
    for (const f of stale.slice(0, 10)) console.error('  ' + f);
    console.error('Run: node scripts/stamp_img_dimensions.js');
    process.exit(1);
  }
  console.log('Image dimensions: every local <img> declares width and height.');
} else {
  console.log(`Stamped ${images} image dimension(s) across ${files} page(s).`);
}
