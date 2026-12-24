"use client";

import { useEffect, useRef } from "react";

// Classic 4x4 Bayer ordered dithering threshold matrix (0..15)
const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

interface DitherBackgroundProps {
  variant?: "hero" | "band";
  className?: string;
}

function clamp01(v: number): number {
  return v > 1 ? 1 : v < 0 ? 0 : v;
}

export function DitherBackground({ variant = "hero", className = "" }: DitherBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const CELL = variant === "hero" ? 3 : 4;
    const src = variant === "hero" ? "/images/spherex-hero.jpg" : "/images/spherex-band.jpg";
    const verticalAnchor = variant === "hero" ? 0.42 : 0.5;

    let cols = 0;
    let rows = 0;
    let rafId = 0;
    let resizeTimer = 0;
    let disposed = false;
    let imageReady = false;
    let rgbField: Uint8ClampedArray | null = null;
    let lumaField: Float32Array | null = null;
    let edgeField: Float32Array | null = null;
    let imgData: ImageData | null = null;
    let isVisible = true;
    let isLight = document.documentElement.classList.contains("light");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isSmallMobile = window.innerWidth < 640;

    const img = new Image();
    img.decoding = "async";

    const buildProceduralFallback = () => {
      const total = cols * rows;
      const rgb = new Uint8ClampedArray(total * 3);
      const luma = new Float32Array(total);
      const edge = new Float32Array(total);
      const cx = cols * 0.5;
      const cy = rows * (variant === "hero" ? 0.52 : 0.65);
      const radius = Math.min(cols, rows) * (variant === "hero" ? 0.42 : 0.58);

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const idx = y * cols + x;
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.hypot(dx, dy);
          const ring = Math.abs(Math.sin((dist / Math.max(1, radius)) * Math.PI * 3.5));
          const ringBand = Math.max(0, 1 - Math.abs(dist - radius) / 6);
          const sphereGlow = clamp01(1 - dist / (radius * 1.45));
          const lum = clamp01(sphereGlow * 0.42 + (dist < radius ? (1 - ring) * 0.25 : 0) + ringBand * 0.65);
          luma[idx] = lum;
          edge[idx] = ringBand * 0.85;

          const rIdx = idx * 3;
          rgb[rIdx] = Math.round(90 + lum * 130);
          rgb[rIdx + 1] = Math.round(115 + lum * 110);
          rgb[rIdx + 2] = Math.round(105 + lum * 95);
        }
      }

      rgbField = rgb;
      lumaField = luma;
      edgeField = edge;
      imgData = ctx.createImageData(cols, rows);
    };

    const sampleImage = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight);
      cols = Math.max(1, Math.ceil(w / CELL));
      rows = Math.max(1, Math.ceil(h / CELL));
      canvas.width = cols;
      canvas.height = rows;

      if (!imageReady || img.naturalWidth === 0 || img.naturalHeight === 0) {
        buildProceduralFallback();
        return;
      }

      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const offCtx = off.getContext("2d", { willReadFrequently: true });
      if (!offCtx) return;

      const imgAspect = img.naturalWidth / img.naturalHeight;
      const canvasAspect = cols / rows;

      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;

      if (imgAspect > canvasAspect) {
        sw = img.naturalHeight * canvasAspect;
        sx = (img.naturalWidth - sw) * 0.5;
      } else {
        sh = img.naturalWidth / canvasAspect;
        sy = Math.max(0, Math.min(img.naturalHeight - sh, (img.naturalHeight - sh) * verticalAnchor));
      }

      offCtx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
      const pixels = offCtx.getImageData(0, 0, cols, rows).data;

      const total = cols * rows;
      const rgb = new Uint8ClampedArray(total * 3);
      const luma = new Float32Array(total);
      const edge = new Float32Array(total);

      for (let i = 0; i < total; i++) {
        const p = i * 4;
        const rIdx = i * 3;
        rgb[rIdx] = pixels[p];
        rgb[rIdx + 1] = pixels[p + 1];
        rgb[rIdx + 2] = pixels[p + 2];

        const raw = (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255;
        const stretched = clamp01((raw - 0.08) / 0.84);
        const sCurve = stretched * stretched * (3 - 2 * stretched);
        luma[i] = Math.pow(sCurve, 0.92);
      }

      for (let y = 1; y < rows - 1; y++) {
        const rowOff = y * cols;
        for (let x = 1; x < cols - 1; x++) {
          const tl = luma[rowOff - cols + x - 1];
          const tc = luma[rowOff - cols + x];
          const tr = luma[rowOff - cols + x + 1];
          const ml = luma[rowOff + x - 1];
          const mr = luma[rowOff + x + 1];
          const bl = luma[rowOff + cols + x - 1];
          const bc = luma[rowOff + cols + x];
          const br = luma[rowOff + cols + x + 1];

          const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
          const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
          edge[rowOff + x] = Math.min(1, Math.hypot(gx, gy) * 0.9);
        }
      }

      rgbField = rgb;
      lumaField = luma;
      edgeField = edge;
      imgData = ctx.createImageData(cols, rows);
    };

    const drawFrame = (timeSec: number) => {
      if (cols === 0 || rows === 0) return;
      if (!rgbField || !lumaField || !edgeField || !imgData) {
        ctx.clearRect(0, 0, cols, rows);
        return;
      }

      const out = imgData.data;
      out.fill(0);
      const invCols = 1 / Math.max(1, cols);
      const invRows = 1 / Math.max(1, rows);
      const isHero = variant === "hero";
      const LEVELS = 5;
      const sat = isLight ? 1.32 : 1.18;
      const gain = isLight ? 0.9 : 1.06;
      const bandAlphaScale = isLight ? 0.62 : 0.55;

      for (let y = 0; y < rows; y++) {
        const ny = y * invRows;
        const by = (y & 3) * 4;
        const rowOff = y * cols;
        const cosArg = ny * 4.0 - timeSec * 0.22;

        for (let x = 0; x < cols; x++) {
          const nx = x * invCols;
          const idx = rowOff + x;
          const lum = lumaField[idx];
          const edg = edgeField[idx];

          const centerAtten = isHero
            ? Math.min(1, Math.max(0.28, (Math.hypot((nx - 0.5) * 1.55, (ny - 0.46) * 1.95) - 0.1) / 0.44))
            : 1;

          const shimmer = reducedMotion
            ? 0
            : Math.sin(nx * 5.0 + timeSec * 0.35) * Math.cos(cosArg) * 0.025;

          const threshold = (BAYER_4X4[by + (x & 3)] + 0.5) / 16;
          let density = isLight
            ? (0.48 + (1 - lum) * 0.45 + edg * 0.35) * centerAtten
            : (0.28 + lum * 0.65 + edg * 0.35) * centerAtten;
          density += shimmer * centerAtten;
          if (!isHero) density *= 0.78;

          if (density > threshold) {
            const rIdx = idx * 3;
            const sr = rgbField[rIdx] / 255;
            const sg = rgbField[rIdx + 1] / 255;
            const sb = rgbField[rIdx + 2] / 255;
            const gray = 0.299 * sr + 0.587 * sg + 0.114 * sb;

            const gr = clamp01((gray + (sr - gray) * sat) * gain);
            const gg = clamp01((gray + (sg - gray) * sat) * gain);
            const gb = clamp01((gray + (sb - gray) * sat) * gain);

            const bNorm = threshold - 0.5 + shimmer;
            const qr = Math.round(clamp01(gr + bNorm / LEVELS) * LEVELS) / LEVELS;
            const qg = Math.round(clamp01(gg + bNorm / LEVELS) * LEVELS) / LEVELS;
            const qb = Math.round(clamp01(gb + bNorm / LEVELS) * LEVELS) / LEVELS;

            const p = idx * 4;
            out[p] = Math.round(qr * 255);
            out[p + 1] = Math.round(qg * 255);
            out[p + 2] = Math.round(qb * 255);

            const baseAlpha = isLight
              ? Math.min(220, Math.round(centerAtten * (120 + (1 - lum) * 85 + edg * 45)))
              : Math.min(195, Math.round(centerAtten * (68 + lum * 105 + edg * 45)));

            out[p + 3] = isHero ? baseAlpha : Math.round(baseAlpha * bandAlphaScale);
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    };

    const redraw = () => drawFrame(performance.now() / 1000);

    img.onload = () => {
      if (disposed) return;
      imageReady = true;
      sampleImage();
      redraw();
    };
    img.onerror = () => {
      if (disposed) return;
      imageReady = false;
      sampleImage();
      redraw();
    };
    img.src = src;

    sampleImage();
    drawFrame(0);

    const observer = new MutationObserver(() => {
      isLight = document.documentElement.classList.contains("light");
      redraw();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (disposed) return;
        sampleImage();
        redraw();
      }, 90);
    };
    window.addEventListener("resize", onResize);

    let visObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      visObserver = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
        },
        { threshold: 0 }
      );
      visObserver.observe(canvas);
    }

    if (!reducedMotion && !isSmallMobile) {
      let lastDraw = 0;
      const loop = (now: number) => {
        if (disposed) return;
        if (isVisible && !document.hidden && now - lastDraw > 85) {
          drawFrame(now / 1000);
          lastDraw = now;
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      visObserver?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [variant]);

  const maskStyle =
    variant === "hero"
      ? {
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, black 18%, black 76%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, black 18%, black 76%, transparent 100%)",
          imageRendering: "pixelated" as const,
        }
      : {
          maskImage: "linear-gradient(135deg, black 0%, rgba(0,0,0,0.45) 62%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(135deg, black 0%, rgba(0,0,0,0.45) 62%, transparent 100%)",
          imageRendering: "pixelated" as const,
        };

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      style={maskStyle}
    />
  );
}
