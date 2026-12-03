import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function QrCode({ value, size = 200, className }: { value: string; size?: number; className?: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark: '#13200E', light: '#FFFFFF' } }).then(setSrc).catch(() => setSrc(''));
  }, [value, size]);
  return src ? <img src={src} alt={`QR ${value}`} width={size} height={size} className={className} /> : <div style={{ width: size, height: size }} className={className} />;
}
