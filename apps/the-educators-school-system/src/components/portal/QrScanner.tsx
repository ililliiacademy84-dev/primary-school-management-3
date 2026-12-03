import { useEffect, useRef, useState } from 'react';
import Webcam from 'react-webcam';
import { Camera, CameraOff } from 'lucide-react';
import { Button } from '@project/components/ui/button';

/** Opens the camera and reports each QR code it reads. */
export function QrScanner({ onScan }: { onScan: (text: string) => void }) {
  const [on, setOn] = useState(false);
  const cam = useRef<Webcam>(null);
  const last = useRef('');
  useEffect(() => {
    if (!on) return;
    let stop = false;
    let detector: { detect: (s: HTMLVideoElement) => Promise<{ rawValue: string }[]> } | null = null;
    (async () => {
      const { BarcodeDetector } = await import('barcode-detector/pure');
      detector = new BarcodeDetector({ formats: ['qr_code'] });
      const tick = async () => {
        if (stop) return;
        const v = cam.current?.video;
        if (v && v.readyState >= 2 && detector) {
          try {
            const [hit] = await detector.detect(v);
            if (hit?.rawValue && hit.rawValue !== last.current) { last.current = hit.rawValue; onScan(hit.rawValue); }
          } catch { /* keep scanning */ }
        }
        setTimeout(tick, 350);
      };
      tick();
    })();
    return () => { stop = true; };
  }, [on, onScan]);
  return (
    <div>
      <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-black">
        {on ? <Webcam ref={cam} audio={false} videoConstraints={{ facingMode: 'environment' }} className="h-full w-full object-cover" onUserMediaError={() => setOn(false)} />
          : <Camera className="h-10 w-10 text-white/60" />}
      </div>
      <Button variant="outline" className="mt-3" onClick={() => setOn(o => !o)}>{on ? <><CameraOff className="mr-1.5 h-4 w-4" />Close scanner</> : <><Camera className="mr-1.5 h-4 w-4" />Open scanner</>}</Button>
    </div>
  );
}
