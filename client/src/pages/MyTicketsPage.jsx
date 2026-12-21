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
        <h2>My Tickets</h2>
        {loading ? (
          <p className="muted">Loading your tickets...</p>
        ) : tickets.length === 0 ? (
          <p className="muted">
            You haven't bought any tickets yet.{" "}
            <Link to="/" style={{ color: "var(--primary)", textDecoration: "underline" }}>
              Browse open draws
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
                  <strong>{t.draw?.title || "Draw"}</strong> — Number{" "}
                  <strong style={{ color: "var(--gold)" }}>#{t.selectedNumber}</strong>
                </div>
                <div className="muted" style={{ fontSize: "0.82rem" }}>
                  Code: {t.ticketCode} • Paid: {t.pricePaid} ETB •{" "}
                  {new Date(t.createdAt).toLocaleString()}
                </div>
                {t.draw?.status === "PUBLISHED" && (
                  <div className="muted" style={{ fontSize: "0.82rem" }}>
                    Winning Number: #{t.draw.winningNumber}
                    {t.status === "WON" && ` • Won ${t.prizeWon} ETB!`}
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
