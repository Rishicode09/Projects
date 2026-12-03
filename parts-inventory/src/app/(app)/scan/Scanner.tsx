"use client";
import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { Camera, CameraOff } from "lucide-react";

/**
 * Phone/laptop camera barcode reader (QR codes and normal barcodes).
 * Handheld Bluetooth/USB scanners also work: they "type" into the boxes below.
 */
export function Scanner({ onScan }: { onScan: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const handler = useRef(onScan);
  handler.current = onScan;
  const [on, setOn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!on || !video.current) return;
    let controls: IScannerControls | undefined;
    let stopped = false;
    let last = { text: "", at: 0 };

    new BrowserMultiFormatReader()
      .decodeFromConstraints({ video: { facingMode: "environment" } }, video.current, (result) => {
        if (!result) return;
        const text = result.getText();
        if (text === last.text && Date.now() - last.at < 2000) return; // ignore repeats
        last = { text, at: Date.now() };
        navigator.vibrate?.(60);
        handler.current(text);
      })
      .then((c) => (stopped ? c.stop() : (controls = c)))
      .catch(() => {
        setError("Couldn't open the camera. Allow camera access, or type the codes below.");
        setOn(false);
      });

    return () => {
      stopped = true;
      controls?.stop();
    };
  }, [on]);

  return (
    <div style={{ display: "grid", gap: 8 }}>
      {on && <video ref={video} muted playsInline />}
      <button type="button" className="ghost" onClick={() => { setError(null); setOn(!on); }}>
        {on ? <><CameraOff size={18} />Stop camera</> : <><Camera size={18} />Start camera</>}
      </button>
      {error && <p className="note bad">{error}</p>}
    </div>
  );
}
