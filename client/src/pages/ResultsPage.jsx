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
                  <div>
                    <strong style={{ fontSize: "1.05rem" }}>{r.title}</strong>
                    <div style={{ fontSize: "0.9rem", color: "var(--primary)", fontWeight: 700, marginTop: "4px" }}>
                      አሸናፊ: {r.winnerName} {r.winnerPhone !== "-" ? `(📱 ${r.winnerPhone})` : ""} (ቁጥር #{r.winningNumber})
                    </div>
                  </div>
                  <span className="badge badge-published">ተጠናቀቀ</span>
                </div>
                <div className="row-between muted" style={{ fontSize: "0.85rem", borderTop: "1px solid var(--border)", paddingTop: "8px" }}>
                  <span>የሽልማት ገንዳ: <strong style={{ color: "var(--gold)" }}>{r.prizeAmount} ብር</strong></span>
                  <span>{new Date(r.publishedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
