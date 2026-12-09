import React, { useState, useEffect } from 'react';
import { ADCSQrCode } from '../branding/BrandShells';

interface ScannableQRImageProps {
  value: string;
  size?: number;
  label?: string;
  caption?: string;
}

/**
 * Renders a genuinely scannable ISO/IEC 18004 QR code via image endpoint
 * with automatic offline fallback to deterministic ADCSQrCode SVG.
 */
export const ScannableQRImage: React.FC<ScannableQRImageProps> = ({
  value,
  size = 200,
  label,
  caption,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [value]);

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${Math.max(160, size * 2)}x${Math.max(160, size * 2)}&margin=10&data=${encodeURIComponent(value)}`;

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem' }}>
      <div
        style={{
          background: '#FFFFFF',
          padding: '0.65rem',
          borderRadius: '18px',
          border: '2px solid #00BAF2',
          boxShadow: '0 12px 28px rgba(0, 186, 242, 0.25), inset 0 1px 1px rgba(255,255,255,0.9)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {!imgFailed ? (
          <img
            src={qrUrl}
            alt={label || 'Scannable QR Code'}
            width={size}
            height={size}
            onError={() => setImgFailed(true)}
            style={{
              width: `${size}px`,
              height: `${size}px`,
              maxWidth: '100%',
              objectFit: 'contain',
              display: 'block',
              borderRadius: '8px',
            }}
          />
        ) : (
          <ADCSQrCode value={value} size={size} />
        )}
      </div>
      {caption && (
        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#CBD5E1', textAlign: 'center', maxWidth: `${size + 40}px` }}>
          {caption}
        </div>
      )}
    </div>
  );
};
