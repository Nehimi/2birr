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
      {/* Hero Section */}
      <section className="hero" style={{ background: "linear-gradient(135deg, #054e3d 0%, #033b2e 100%)", padding: "28px 20px", gap: "14px", borderRadius: "14px" }}>
        <h1 style={{ fontSize: "clamp(1.5rem, 4.2vw, 2.4rem)", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: "1.2" }}>
          የዕድል መደቦች (Draws) <br />
          <span style={{ color: "#4ade80" }}>በ 2 ብር ብቻ ትልቅ ሽልማት ያሸንፉ!</span>
        </h1>

        <p style={{ fontSize: "0.95rem", color: "#e2e8f0", maxWidth: "600px", lineHeight: "1.5" }}>
          በተቀጠሩ የ 2 ብር ዕድል መደቦች ላይ ይሳተፉ። የቴሌብር (Telebirr) ወይም የንግድ ባንክ (CBE) የክፍያ ቅጽበታዊ ገጽ እይታ (Screenshot) በመጫን የኪስ ቦርሳዎን ደህንነቱ በተጠበቀ ሁኔታ ይሙሉ፣ ዕድለኛ ቁጥርዎን ይምረጡ እና የገንዘብ ሽልማት ያሸንፉ።
        </p>

        <div className="row" style={{ marginTop: "6px", gap: "10px" }}>
          {user ? (
            <Link to="/wallet" className="btn btn-gold" style={{ padding: "10px 16px", flex: 1, minWidth: "140px" }}>
              <Wallet size={18} /> የኪስ ቦርሳ መሙላት
            </Link>
          ) : (
            <Link to="/auth" className="btn btn-primary" style={{ padding: "10px 16px", flex: 1, minWidth: "140px" }}>
              በነጻ ይመዝገቡ
            </Link>
          )}
          <Link to="/results" className="btn btn-secondary" style={{ padding: "10px 16px", flex: 1, minWidth: "140px" }}>
            <Trophy size={18} /> ያለፉ ውጤቶች
          </Link>
        </div>
      </section>

      {/* Active Draws Section */}
      <section className="card" style={{ padding: "24px" }}>
        <div className="row-between" style={{ marginBottom: "8px" }}>
          <div>
            <h2 style={{ fontSize: "1.25rem", letterSpacing: "-0.01em" }}>ንቁ የዕድል መደቦች (Active Draws)</h2>
            <p className="muted" style={{ fontSize: "0.85rem" }}>ቲኬቶች ከመሸጣቸው በፊት ዕድለኛ ቁጥርዎን ይምረጡ።</p>
          </div>
          <span className="badge badge-open">{draws.length} ንቁ</span>
        </div>

        {loading ? (
          <p className="muted" style={{ padding: "20px 0" }}>መደቦችን በመጫን ላይ...</p>
        ) : draws.length === 0 ? (
          <div className="card" style={{ background: "var(--surface-2)", textAlign: "center", padding: "32px" }}>
            <p className="muted">አሁን ምንም ክፍት መደቦች የሉም። እባክዎ ቆይተው ይመለሱ።</p>
          </div>
        ) : (
          <div className="grid-2">
            {draws.map((draw) => {
              const soldPercent = Math.min(100, Math.round((draw.ticketsSold / draw.maxTickets) * 100));
              return (
                <div key={draw.id} className="card" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                  <div className="row-between">
                    <strong style={{ fontSize: "1.1rem" }}>{draw.title}</strong>
                    <span className="badge badge-open">ክፍት</span>
                  </div>

                  {draw.description && <p className="muted" style={{ fontSize: "0.88rem" }}>{draw.description}</p>}

                  <div className="row-between" style={{ background: "var(--surface-2)", padding: "12px 14px", borderRadius: "10px", border: "1px solid var(--border)" }}>
                    <div>
                      <span className="muted" style={{ fontSize: "0.75rem", display: "block" }}>የቲኬት ዋጋ</span>
                      <strong style={{ color: "var(--primary)", fontSize: "1.1rem" }}>{draw.ticketPrice} ብር</strong>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span className="muted" style={{ fontSize: "0.75rem", display: "block" }}>የሽልማት ገንዳ</span>
                      <strong style={{ color: "var(--gold)", fontSize: "1.1rem" }}>{draw.prizeAmount} ብር</strong>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div className="row-between" style={{ fontSize: "0.85rem", color: "var(--text)", fontWeight: 500 }}>
                      <span>ቁጥሮች: <strong>#{draw.minNumber} – #{draw.maxNumber}</strong></span>
                      <span>የተሸጠ: <strong>{draw.ticketsSold} / {draw.maxTickets}</strong> ({soldPercent}%)</span>
                    </div>
                    <div style={{ width: "100%", height: "6px", background: "var(--surface-2)", borderRadius: "999px", overflow: "hidden", border: "1px solid var(--border)" }}>
                      <div style={{ width: `${soldPercent}%`, height: "100%", background: "var(--primary)", borderRadius: "999px" }} />
                    </div>
                  </div>

                  <div className="row muted" style={{ fontSize: "0.8rem" }}>
                    <Clock size={14} /> የሚዘጋበት: {new Date(draw.closesAt).toLocaleString()}
                  </div>

                  <Link to={`/draws/${draw.id}`} className="btn btn-primary" style={{ marginTop: "4px" }}>
                    <Ticket size={16} /> ቁጥር ይምረጡና ይጫወቱ ({draw.ticketPrice} ብር)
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
              <h2 style={{ fontSize: "1.25rem", letterSpacing: "-0.01em" }}>የቅርብ ጊዜ አሸናፊዎችና ውጤቶች</h2>
              <p className="muted" style={{ fontSize: "0.85rem" }}>ለእድለኞች አሸናፊዎቻችን እንኳን ደስ አላችሁ።</p>
            </div>
            <Link to="/results" className="muted" style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--primary)" }}>
              ሁሉንም ውጤቶች ይመልከቱ →
            </Link>
          </div>

          <div className="grid-2">
            {results.map((r) => (
              <div key={r.id} className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                <div className="row-between">
                  <strong style={{ fontSize: "1rem" }}>{r.title}</strong>
                  <span className="badge badge-published">አሸናፊ ቁጥር #{r.winningNumber}</span>
                </div>
                <div className="row-between muted" style={{ fontSize: "0.85rem" }}>
                  <span>ሽልማት: <strong style={{ color: "var(--gold)" }}>{r.prizeAmount} ብር</strong></span>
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

