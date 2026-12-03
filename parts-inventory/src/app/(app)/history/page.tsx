import { History } from "./History";

export const dynamic = "force-dynamic";

export default function HistoryPage() {
  return (
    <>
      <div className="head">
        <div><h1>History</h1><p className="muted">Every stock movement, kept permanently. Nothing here can be edited or deleted.</p></div>
      </div>
      <section className="card"><History limit={300} /></section>
    </>
  );
}
