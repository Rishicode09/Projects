import { ScanForm } from "./ScanForm";

export default function ScanPage() {
  return (
    <div style={{ maxWidth: 480, margin: "0 auto" }}>
      <div className="head"><div><h1>Scan</h1><p className="muted">Scan the shelf QR code and the part label, or type them in.</p></div></div>
      <ScanForm />
    </div>
  );
}
