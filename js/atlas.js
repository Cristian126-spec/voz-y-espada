export class AssetAtlas {
  constructor() {
    this.entries = new Map();
    this.images = new Map();
    this.loadingPromises = new Map();
  }
  async init(onProgress) {
    const res = await fetch('./assets/manifest.json?v=1');
    const data = await res.json();
    const core = [];
    for (const item of data.assets) {
      this.entries.set(item.id, item);
      if (!item.id.startsWith('portrait_') && !item.id.startsWith('bg_')) {
        core.push(item);
      }
    }
    let done = 0;
    const total = Math.max(1, core.length);
    await Promise.all(
      core.map((item) =>
        this.loadAsset(item.id).finally(() => {
          done++;
          if (onProgress) onProgress(done / total);
        })
      )
    );
  }
  loadAsset(id) {
    if (this.images.has(id)) return Promise.resolve(this.images.get(id));
    if (this.loadingPromises.has(id)) return this.loadingPromises.get(id);
    const entry = this.entries.get(id);
    if (!entry) return Promise.resolve(null);
    const p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { this.images.set(id, img); resolve(img); };
      img.onerror = () => { this.images.set(id, null); resolve(null); };
      img.src = `./${entry.path}?v=1`;
    });
    this.loadingPromises.set(id, p);
    return p;
  }
  getEntry(id) { return this.entries.get(id) || null; }
  getUrl(id) { const e = this.entries.get(id); return e ? `./${e.path}?v=1` : ''; }
  draw(ctx, id, frameIndex, x, y, scale = 1, flipX = false) {
    const entry = this.entries.get(id);
    const img = this.images.get(id);
    if (!entry || !img) {
      ctx.save();
      ctx.fillStyle = '#d4af37';
      ctx.strokeStyle = '#1a2b4c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - 16 * scale, 10 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }
    const fw = entry.frameWidth;
    const fh = entry.frameHeight;
    const f = Math.max(0, Math.min(entry.frames - 1, frameIndex | 0));
    const dw = fw * scale;
    const dh = fh * scale;
    const ax = entry.anchor[0] * dw;
    const ay = entry.anchor[1] * dh;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, f * fw, 0, fw, fh, -ax, -ay, dw, dh);
    ctx.restore();
  }
}
