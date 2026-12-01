export interface TimestampedClipChunk<T = Blob> {
  readonly data: T;
  readonly timestamp: number;
}

export class ClipRingBuffer<T = Blob> {
  private readonly maxAgeMs: number;
  private chunks: TimestampedClipChunk<T>[] = [];

  constructor(maxAgeMs = 15000) {
    this.maxAgeMs = maxAgeMs;
  }

  public push(data: T, timestamp = Date.now()): void {
    this.chunks.push({ data, timestamp });
    this.prune(timestamp);
  }

  public prune(now = Date.now()): void {
    const cutoff = now - this.maxAgeMs;
    let keepIdx = 0;
    while (keepIdx < this.chunks.length && this.chunks[keepIdx].timestamp < cutoff) {
      keepIdx++;
    }
    if (keepIdx > 0) {
      this.chunks = this.chunks.slice(keepIdx);
    }
  }

  public snapshot(now = Date.now()): T[] {
    this.prune(now);
    return this.chunks.map((c) => c.data);
  }

  public clear(): void {
    this.chunks = [];
  }

  public get length(): number {
    return this.chunks.length;
  }
}

export const VIRAL_CLIP_WATERMARK = "JUGÁ GRATIS EN TRUCO3D.VERCEL.APP";

class ViralClipRecorderService {
  private readonly ring = new ClipRingBuffer<Blob>(15000);
  private recorder: MediaRecorder | null = null;
  private attachedCanvas: HTMLCanvasElement | null = null;
  private mimeType = "video/webm";

  public attachCanvas(canvas: HTMLCanvasElement, audioStream: MediaStream | null): void {
    if (typeof window === "undefined" || typeof MediaRecorder === "undefined") return;
    if (this.attachedCanvas === canvas && this.recorder?.state === "recording") return;
    this.detach();

    const captureFn = (canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }).captureStream;
    if (typeof captureFn !== "function") return;

    try {
      const videoStream = captureFn.call(canvas, 30);
      const tracks = [...videoStream.getVideoTracks()];
      if (audioStream) {
        tracks.push(...audioStream.getAudioTracks());
      }
      const combined = new MediaStream(tracks);
      const preferred = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm")
        ? "video/webm"
        : "";
      this.mimeType = preferred || "video/webm";
      const rec = new MediaRecorder(combined, preferred ? { mimeType: preferred, videoBitsPerSecond: 2_500_000 } : undefined);
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.ring.push(ev.data, Date.now());
        }
      };
      rec.start(1000);
      this.recorder = rec;
      this.attachedCanvas = canvas;
    } catch {
      // Non-fatal on headless/unsupported GPUs
    }
  }

  public detach(): void {
    if (this.recorder) {
      try {
        if (this.recorder.state !== "inactive") this.recorder.stop();
      } catch {}
      this.recorder = null;
    }
    this.attachedCanvas = null;
    this.ring.clear();
  }

  public getBufferedCount(): number {
    return this.ring.length;
  }

  public async exportVerticalClip(caption = "¡TRUCO EN LA PULPERÍA!"): Promise<boolean> {
    if (typeof document === "undefined") return false;
    const blobs = this.ring.snapshot(Date.now());
    if (blobs.length === 0) return false;

    const rawBlob = new Blob(blobs, { type: this.mimeType });
    // Produce a 1080x1920 9:16 vertical container when MediaRecorder supports offscreen canvas re-encode;
    // falls back immediately to downloading the captured WebM clip cleanly.
    let outputBlob = rawBlob;
    try {
      const vUrl = URL.createObjectURL(rawBlob);
      const video = document.createElement("video");
      video.src = vUrl;
      video.muted = true;
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error("video load error"));
        setTimeout(() => resolve(), 600);
      });

      const outCanvas = document.createElement("canvas");
      outCanvas.width = 1080;
      outCanvas.height = 1920;
      const ctx = outCanvas.getContext("2d");
      const capStream = (outCanvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }).captureStream?.(30);

      if (ctx && capStream && typeof MediaRecorder !== "undefined" && video.videoWidth > 0) {
        const outChunks: Blob[] = [];
        const rec = new MediaRecorder(capStream, { mimeType: "video/webm" });
        rec.ondataavailable = (ev) => {
          if (ev.data.size > 0) outChunks.push(ev.data);
        };
        const finished = new Promise<void>((r) => {
          rec.onstop = () => r();
        });
        rec.start(250);
        await video.play().catch(() => {});

        const maxDurMs = Math.min(8000, Math.max(1500, (video.duration || 4) * 1000));
        const start = performance.now();
        await new Promise<void>((done) => {
          const drawFrame = () => {
            if (video.ended || performance.now() - start > maxDurMs) {
              done();
              return;
            }
            ctx.fillStyle = "#090706";
            ctx.fillRect(0, 0, 1080, 1920);
            const srcAspect = video.videoWidth / Math.max(1, video.videoHeight);
            const drawH = 1280;
            const drawW = drawH * srcAspect;
            ctx.drawImage(video, (1080 - drawW) * 0.5, 320, drawW, drawH);

            ctx.fillStyle = "rgba(9, 7, 6, 0.78)";
            ctx.fillRect(48, 1520, 984, 150);
            ctx.fillStyle = "#f5e6ca";
            ctx.font = "bold 46px Georgia, serif";
            ctx.textAlign = "center";
            ctx.fillText(caption.slice(0, 36), 540, 1585);
            ctx.fillStyle = "#c8a96a";
            ctx.font = "bold 28px monospace";
            ctx.fillText(VIRAL_CLIP_WATERMARK, 540, 1642);
            requestAnimationFrame(drawFrame);
          };
          drawFrame();
        });
        rec.stop();
        await finished;
        if (outChunks.length > 0) {
          outputBlob = new Blob(outChunks, { type: "video/webm" });
        }
      }
      URL.revokeObjectURL(vUrl);
    } catch {
      // Fallback safely to rawBlob
    }

    const dlUrl = URL.createObjectURL(outputBlob);
    const a = document.createElement("a");
    a.href = dlUrl;
    a.download = `liars-truco-clip-9x16-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
    return true;
  }
}

export const viralClipRecorder = new ViralClipRecorderService();
