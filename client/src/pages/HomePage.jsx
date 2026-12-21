import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Ticket, Trophy, Wallet, Clock } from "lucide-react";
import { api } from "../lib/api.js";
import { useAuth } from "../app/AuthContext.jsx";

export default function HomePage() {
  const { user } = useAuth();
  const [draws, setDraws] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getDraws("OPEN"), api.getResults()])
      .then(([d, r]) => {
        setDraws(d.items || []);
        setResults((r.items || []).slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <section className="hero">
        <div className="row">
          <span className="badge badge-published">2 ETB per Ticket</span>
          <span className="badge badge-open">Telebirr / CBE Screenshot Top-Up</span>
        </div>
        <h1>Play Scheduled Draws for Just 2 Birr.</h1>
        <p>
          Top up your wallet using Telebirr or CBE Bank by uploading your payment screenshot, pick your lucky
          number in an open draw, and win cash prizes straight to your wallet.
        </p>
        <div className="row">
          {user ? (
            <Link to="/wallet" className="btn btn-gold">
              <Wallet size={18} /> Deposit via Screenshot
            </Link>
          ) : (
            <Link to="/auth" className="btn btn-primary">
              Create Free Account
            </Link>
          )}
          <Link to="/results" className="btn btn-secondary">
            <Trophy size={18} /> View Published Results
          </Link>
        </div>
      </section>

      <section className="card">
        <div className="row-between">
          <h2>Open Scheduled Draws</h2>
          <span className="muted">{draws.length} active</span>
        </div>

        {loading ? (
          <p className="muted">Loading open draws...</p>
        ) : draws.length === 0 ? (
          <p className="muted">No open draws right now. Check back soon or create one in Admin.</p>
        ) : (
          <div className="grid-2">
            {draws.map((draw) => (
              <div key={draw.id} className="card" style={{ background: "var(--surface-2)" }}>
                <div className="row-between">
                  <strong>{draw.title}</strong>
                  <span className="badge badge-open">{draw.status}</span>
                </div>
                {draw.description && <p className="muted">{draw.description}</p>}
                <div className="row-between" style={{ fontSize: "0.9rem" }}>
                  <span>
                    Ticket: <strong style={{ color: "var(--primary)" }}>{draw.ticketPrice} ETB</strong>
                  </span>
                  <span>
                    Prize: <strong style={{ color: "var(--gold)" }}>{draw.prizeAmount} ETB</strong>
                  </span>
                </div>
                <div className="row-between muted" style={{ fontSize: "0.82rem" }}>
                  <span>
                    Numbers: {draw.minNumber}–{draw.maxNumber}
                  </span>
                  <span>
                    Sold: {draw.ticketsSold}/{draw.maxTickets}
                  </span>
                </div>
                <div className="row muted" style={{ fontSize: "0.8rem" }}>
                  <Clock size={14} /> Closes: {new Date(draw.closesAt).toLocaleString()}
                </div>
                <Link to={`/draws/${draw.id}`} className="btn btn-primary">
                  <Ticket size={16} /> Pick Number & Buy ({draw.ticketPrice} ETB)
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {results.length > 0 && (
        <section className="card">
          <div className="row-between">
            <h2>Recent Winners & Results</h2>
            <Link to="/results" className="muted">
              See all →
            </Link>
          </div>
          <div className="grid-2">
            {results.map((r) => (
              <div key={r.id} className="card" style={{ background: "var(--surface-2)" }}>
                <div className="row-between">
                  <strong>{r.title}</strong>
                  <span className="badge badge-published">#{r.winningNumber}</span>
                </div>
                <div className="row-between muted" style={{ fontSize: "0.85rem" }}>
                  <span>Prize: {r.prizeAmount} ETB</span>
                  <span>{new Date(r.publishedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
