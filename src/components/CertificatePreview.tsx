import { useRef } from 'react';

type Props = {
  htmlContent: string;
  zoom: number;
};

const BASE_WIDTH_PX = 794;
const BASE_HEIGHT_PX = 1123;

export default function CertificatePreview({ htmlContent, zoom }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  if (!htmlContent) return null;

  const safeZoom = Math.min(Math.max(zoom, 0.3), 1.5);
  const scaledWidth = BASE_WIDTH_PX * safeZoom;
  const scaledHeight = BASE_HEIGHT_PX * safeZoom;

  return (
    <div
      style={{
        width: `${scaledWidth}px`,
        height: `${scaledHeight}px`,
        flex: '0 0 auto',
      }}
    >
      <iframe
        ref={iframeRef}
        title="Certificate preview"
        srcDoc={htmlContent}
        onLoad={() => iframeRef.current?.contentWindow?.scrollTo(0, 0)}
        style={{
          display: 'block',
          width: `${BASE_WIDTH_PX}px`,
          height: `${BASE_HEIGHT_PX}px`,
          border: 0,
          background: '#ffffff',
          transform: `scale(${safeZoom})`,
          transformOrigin: 'top left',
          overflow: 'hidden',
        }}
      />
    </div>
  );
}
