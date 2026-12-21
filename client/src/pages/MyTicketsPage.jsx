import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getMyTickets()
      .then((res) => setTickets(res.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <div className="card">
        <h2>የእኔ ቲኬቶች</h2>
        {loading ? (
          <p className="muted">ቲኬቶችዎን በመጫን ላይ...</p>
        ) : tickets.length === 0 ? (
          <p className="muted">
            እስካሁን ምንም ቲኬት አልገዙም።{" "}
            <Link to="/" style={{ color: "var(--primary)", textDecoration: "underline" }}>
              ክፍት መደቦችን ይመልከቱ
            </Link>
          </p>
        ) : (
          tickets.map((t) => (
            <div
              key={t.id}
              className="row-between"
              style={{ borderTop: "1px solid var(--border)", paddingTop: "12px" }}
            >
              <div>
                <div>
                  <strong>{t.draw?.title || "ዕድል"}</strong> — ቁጥር{" "}
                  <strong style={{ color: "var(--gold)" }}>#{t.selectedNumber}</strong>
                </div>
                <div className="muted" style={{ fontSize: "0.82rem" }}>
                  መለያ: {t.ticketCode} • የተከፈለ: {t.pricePaid} ብር •{" "}
                  {new Date(t.createdAt).toLocaleString()}
                </div>
                {t.draw?.status === "PUBLISHED" && (
                  <div className="muted" style={{ fontSize: "0.82rem" }}>
                    አሸናፊ ቁጥር: #{t.draw.winningNumber}
                    {t.status === "WON" && ` • ${t.prizeWon} ብር አሸንፈዋል!`}
                  </div>
                )}
              </div>
              <span className={`badge badge-${t.status.toLowerCase()}`}>{t.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
