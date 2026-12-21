import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { api } from "../lib/api.js";

export default function ResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getResults()
      .then((res) => setResults(res.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <div className="card">
        <div className="row">
          <Trophy size={22} color="#f59e0b" />
          <h2>Published Draw Results</h2>
        </div>

        {loading ? (
          <p className="muted">Loading results...</p>
        ) : results.length === 0 ? (
          <p className="muted">No draws have been published yet.</p>
        ) : (
          <div className="grid-2">
            {results.map((r) => (
              <div key={r.id} className="card" style={{ background: "var(--surface-2)" }}>
                <div className="row-between">
                  <strong>{r.title}</strong>
                  <span className="badge badge-published">Winner: #{r.winningNumber}</span>
                </div>
                <div className="row-between muted" style={{ fontSize: "0.85rem" }}>
                  <span>Prize Pool: {r.prizeAmount} ETB</span>
                  <span>Published: {new Date(r.publishedAt).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
