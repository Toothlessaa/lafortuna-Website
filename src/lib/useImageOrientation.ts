import { useEffect, useState } from 'react';

export type ImageOrientation = 'portrait' | 'landscape' | 'square' | 'unknown';

export type ImageOrientationState = {
  orientation: ImageOrientation;
  aspectRatio: number;
  loading: boolean;
  error: boolean;
};

export function useImageOrientation(imageUrl: string | null | undefined): ImageOrientationState {
  const [state, setState] = useState<ImageOrientationState>({
    orientation: 'unknown',
    aspectRatio: 1,
    loading: Boolean(imageUrl),
    error: false,
  });

  useEffect(() => {
    if (!imageUrl) {
      setState({ orientation: 'unknown', aspectRatio: 1, loading: false, error: false });
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: false }));
    let cancelled = false;

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const { naturalWidth: w, naturalHeight: h } = img;
      const aspectRatio = w && h ? w / h : 1;
      let orientation: ImageOrientation = 'square';
      if (aspectRatio > 1.05) orientation = 'landscape';
      else if (aspectRatio < 0.95) orientation = 'portrait';
      setState({ orientation, aspectRatio, loading: false, error: false });
    };
    img.onerror = () => {
      if (cancelled) return;
      setState({ orientation: 'unknown', aspectRatio: 1, loading: false, error: true });
    };
    img.src = imageUrl;

    return () => { cancelled = true; };
  }, [imageUrl]);

  return state;
}
