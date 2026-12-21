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
          <h2>የታተሙ የውድድር ውጤቶች</h2>
        </div>

        {loading ? (
          <p className="muted">ውጤቶችን በመጫን ላይ...</p>
        ) : results.length === 0 ? (
          <p className="muted">እስካሁን የታተመ ውጤት የለም።</p>
        ) : (
          <div className="grid-2">
            {results.map((r) => (
              <div key={r.id} className="card" style={{ background: "var(--surface-2)" }}>
                <div className="row-between">
                  <strong>{r.title}</strong>
                  <span className="badge badge-published">አሸናፊ: #{r.winningNumber}</span>
                </div>
                <div className="row-between muted" style={{ fontSize: "0.85rem" }}>
                  <span>የሽልማት ገንዳ: {r.prizeAmount} ብር</span>
                  <span>የታተመበት: {new Date(r.publishedAt).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
