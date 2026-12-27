import React, { useEffect, useRef, useState } from 'react';
import * as PANOLENS from 'panolens';

const PanoramaViewer = ({ VRImage }) => {
  const viewerRef = useRef(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const container = viewerRef.current;
    if (!container || !VRImage) {
      setStatus('error');
      return undefined;
    }

    let cancelled = false;
    let viewer = null;
    let panoramaImage = null;
    let resizeObserver = null;
    let resizeFallbackHandler = null;
    let rafId = null;

    setStatus('loading');
    container.innerHTML = '';

    const img = new Image();
    // Allow Cloudinary/CDN images to be used as WebGL textures without tainting the canvas.
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      if (cancelled || !viewerRef.current) return;

      try {
        panoramaImage = new PANOLENS.ImagePanorama(img);
        viewer = new PANOLENS.Viewer({
          container,
          autoRotate: true,
          autoRotateSpeed: 0.3,
          controlBar: false,
        });
        viewer.add(panoramaImage);

        const syncSize = () => {
          if (!viewer || !container) return;
          const width = container.clientWidth || window.innerWidth;
          const height = container.clientHeight || window.innerHeight;
          if (width > 0 && height > 0) {
            viewer.onWindowResize?.(width, height);
          }
        };

        rafId = requestAnimationFrame(() => {
          syncSize();
          setStatus('ready');
        });

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(syncSize);
          resizeObserver.observe(container);
        } else {
          resizeFallbackHandler = syncSize;
          window.addEventListener('resize', resizeFallbackHandler);
        }
      } catch (err) {
        console.error('Failed to initialize 360° panorama viewer:', err);
        setStatus('error');
      }
    };

    img.onerror = () => {
      if (cancelled) return;
      console.error('Failed to load 360° VR image:', VRImage);
      setStatus('error');
    };

    img.src = VRImage;

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (resizeFallbackHandler) {
        window.removeEventListener('resize', resizeFallbackHandler);
      }
      if (viewer) {
        try {
          if (panoramaImage) {
            viewer.remove(panoramaImage);
            panoramaImage.dispose?.();
          }
          viewer.dispose?.();
        } catch (err) {
          console.warn('Error disposing panorama viewer:', err);
        }
      }
      if (container) container.innerHTML = '';
    };
  }, [VRImage]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-stone-950">
      <div ref={viewerRef} className="absolute inset-0 h-full w-full" />

      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-stone-950/90 text-white">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/25 border-t-white" />
          <p className="text-sm font-medium text-stone-200">
            Loading 360° tour...
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-stone-950 px-6 text-center text-white">
          <p className="text-base font-semibold">Unable to load 360° image</p>
          <p className="max-w-sm text-xs text-stone-400">
            Check that the image URL uses HTTPS and allows cross-origin access.
          </p>
          {VRImage && (
            <a
              href={VRImage}
              target="_blank"
              rel="noreferrer"
              className="mt-1 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              Open Image Directly
            </a>
          )}
        </div>
      )}
    </div>
  );
};

export default PanoramaViewer;
