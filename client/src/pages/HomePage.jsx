import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Ticket, Trophy, Wallet, Clock, ShieldCheck, Zap } from "lucide-react";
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
      {/* Hero Section */}
      <section className="hero" style={{ background: "linear-gradient(135deg, #054e3d 0%, #033b2e 100%)", padding: "28px 20px", gap: "14px", borderRadius: "14px" }}>
        <div className="row" style={{ gap: "6px" }}>
          <span className="badge badge-published">
            <Zap size={12} style={{ marginRight: 4 }} /> 2 ETB Per Ticket
          </span>
          <span className="badge badge-open">Telebirr & CBE Verified</span>
        </div>

        <h1 style={{ fontSize: "clamp(1.5rem, 4.2vw, 2.4rem)", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: "1.2" }}>
          Scheduled Number Draws. <br />
          <span style={{ color: "#4ade80" }}>Win Big for Just 2 Birr.</span>
        </h1>

        <p style={{ fontSize: "0.95rem", color: "#e2e8f0", maxWidth: "600px", lineHeight: "1.5" }}>
          Participate in scheduled 2 ETB draws. Top up your wallet securely via Telebirr or Commercial Bank of Ethiopia (CBE) screenshot verification, choose your lucky number, and win instant cash prizes.
        </p>

        <div className="row" style={{ marginTop: "6px", gap: "10px" }}>
          {user ? (
            <Link to="/wallet" className="btn btn-gold" style={{ padding: "10px 16px", flex: 1, minWidth: "140px" }}>
              <Wallet size={18} /> Top-Up Wallet
            </Link>
          ) : (
            <Link to="/auth" className="btn btn-primary" style={{ padding: "10px 16px", flex: 1, minWidth: "140px" }}>
              Get Started Free
            </Link>
          )}
          <Link to="/results" className="btn btn-secondary" style={{ padding: "10px 16px", flex: 1, minWidth: "140px" }}>
            <Trophy size={18} /> Past Results
          </Link>
        </div>
      </section>

      {/* Trust Highlights Strip */}
      <div className="grid-2" style={{ gap: "12px" }}>
        <div className="card" style={{ padding: "14px 18px", flexDirection: "row", alignItems: "center", gap: "14px" }}>
          <div style={{ background: "rgba(16, 185, 129, 0.12)", padding: "10px", borderRadius: "10px", color: "var(--primary)" }}>
            <ShieldCheck size={24} />
          </div>
          <div>
            <strong style={{ display: "block", fontSize: "0.95rem" }}>Verified Screenshot Payments</strong>
            <span className="muted" style={{ fontSize: "0.82rem" }}>Admin-reviewed deposits for safe wallet crediting.</span>
          </div>
        </div>
        <div className="card" style={{ padding: "14px 18px", flexDirection: "row", alignItems: "center", gap: "14px" }}>
          <div style={{ background: "rgba(245, 158, 11, 0.12)", padding: "10px", borderRadius: "10px", color: "var(--gold)" }}>
            <Trophy size={24} />
          </div>
          <div>
            <strong style={{ display: "block", fontSize: "0.95rem" }}>Cryptographic RNG Draws</strong>
            <span className="muted" style={{ fontSize: "0.82rem" }}>Provably fair winning number selection.</span>
          </div>
        </div>
      </div>

      {/* Active Draws Section */}
      <section className="card" style={{ padding: "24px" }}>
        <div className="row-between" style={{ marginBottom: "8px" }}>
          <div>
            <h2 style={{ fontSize: "1.25rem", letterSpacing: "-0.01em" }}>Active Scheduled Draws</h2>
            <p className="muted" style={{ fontSize: "0.85rem" }}>Pick your numbers before tickets sell out.</p>
          </div>
          <span className="badge badge-open">{draws.length} Active</span>
        </div>

        {loading ? (
          <p className="muted" style={{ padding: "20px 0" }}>Loading open draws...</p>
        ) : draws.length === 0 ? (
          <div className="card" style={{ background: "var(--surface-2)", textAlign: "center", padding: "32px" }}>
            <p className="muted">No open draws right now. Check back soon or visit the admin panel to create one.</p>
          </div>
        ) : (
          <div className="grid-2">
            {draws.map((draw) => {
              const soldPercent = Math.min(100, Math.round((draw.ticketsSold / draw.maxTickets) * 100));
              return (
                <div key={draw.id} className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                  <div className="row-between">
                    <strong style={{ fontSize: "1.05rem" }}>{draw.title}</strong>
                    <span className="badge badge-open">Open</span>
                  </div>

                  {draw.description && <p className="muted" style={{ fontSize: "0.88rem" }}>{draw.description}</p>}

                  <div className="row-between" style={{ background: "var(--bg)", padding: "10px 12px", borderRadius: "8px" }}>
                    <div>
                      <span className="muted" style={{ fontSize: "0.75rem", display: "block" }}>Ticket Price</span>
                      <strong style={{ color: "var(--primary)", fontSize: "1.05rem" }}>{draw.ticketPrice} ETB</strong>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span className="muted" style={{ fontSize: "0.75rem", display: "block" }}>Prize Pool</span>
                      <strong style={{ color: "var(--gold)", fontSize: "1.05rem" }}>{draw.prizeAmount} ETB</strong>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div className="row-between muted" style={{ fontSize: "0.82rem" }}>
                      <span>Range: #{draw.minNumber} – #{draw.maxNumber}</span>
                      <span>{draw.ticketsSold} / {draw.maxTickets} Sold ({soldPercent}%)</span>
                    </div>
                    <div style={{ width: "100%", height: "6px", background: "var(--bg)", borderRadius: "999px", overflow: "hidden" }}>
                      <div style={{ width: `${soldPercent}%`, height: "100%", background: "var(--primary)", borderRadius: "999px" }} />
                    </div>
                  </div>

                  <div className="row muted" style={{ fontSize: "0.8rem" }}>
                    <Clock size={14} /> Closes: {new Date(draw.closesAt).toLocaleString()}
                  </div>

                  <Link to={`/draws/${draw.id}`} className="btn btn-primary" style={{ marginTop: "4px" }}>
                    <Ticket size={16} /> Pick Number & Play ({draw.ticketPrice} ETB)
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Winners Section */}
      {results.length > 0 && (
        <section className="card" style={{ padding: "24px" }}>
          <div className="row-between" style={{ marginBottom: "8px" }}>
            <div>
              <h2 style={{ fontSize: "1.25rem", letterSpacing: "-0.01em" }}>Recent Draw Results</h2>
              <p className="muted" style={{ fontSize: "0.85rem" }}>Congratulations to our recent winners.</p>
            </div>
            <Link to="/results" className="muted" style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--primary)" }}>
              View All Results →
            </Link>
          </div>

          <div className="grid-2">
            {results.map((r) => (
              <div key={r.id} className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                <div className="row-between">
                  <strong style={{ fontSize: "1rem" }}>{r.title}</strong>
                  <span className="badge badge-published">Winning #{r.winningNumber}</span>
                </div>
                <div className="row-between muted" style={{ fontSize: "0.85rem" }}>
                  <span>Prize: <strong style={{ color: "var(--gold)" }}>{r.prizeAmount} ETB</strong></span>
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

