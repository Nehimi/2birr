import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Ticket, Trophy, Wallet, Clock, Sparkles, Dices, Zap, Play } from "lucide-react";
import { api } from "../lib/api.js";
import { useAuth } from "../app/AuthContext.jsx";

function formatCountdown(targetIso) {
  if (!targetIso) return "00:00:00";
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSec = Math.floor(diff / 1000);
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const secs = String(totalSec % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

export default function HomePage() {
  const { user } = useAuth();
  const [draws, setDraws] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  // Interactive Game View state
  const [activeDrawIdx, setActiveDrawIdx] = useState(0);
  const [pickedNumber, setPickedNumber] = useState(null);
  const [scanningNumber, setScanningNumber] = useState(null);
  const [spinning, setSpinning] = useState(false);
  const [countdown, setCountdown] = useState("00:00:00");
  const spinTimerRef = useRef(null);

  useEffect(() => {
    Promise.all([api.getDraws("OPEN"), api.getResults()])
      .then(([d, r]) => {
        setDraws(d.items || []);
        setResults((r.items || []).slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeDraw = draws[activeDrawIdx] || null;

  useEffect(() => {
    if (!activeDraw?.closesAt) {
      setCountdown("--:--:--");
      return;
    }
    setCountdown(formatCountdown(activeDraw.closesAt));
    const timer = setInterval(() => {
      setCountdown(formatCountdown(activeDraw.closesAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeDraw?.closesAt]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) clearInterval(spinTimerRef.current);
    };
  }, []);

  const boardNumbers = useMemo(() => {
    const start = activeDraw ? activeDraw.minNumber : 1;
    const end = activeDraw ? Math.min(activeDraw.maxNumber, start + 23) : 18;
    const list = [];
    for (let n = start; n <= end; n += 1) list.push(n);
    return list;
  }, [activeDraw]);

  const totalPrizePool = useMemo(
    () => draws.reduce((sum, d) => sum + Number(d.prizeAmount || 0), 0),
    [draws]
  );

  const totalTicketsSold = useMemo(
    () => draws.reduce((sum, d) => sum + Number(d.ticketsSold || 0), 0),
    [draws]
  );

  const handleLuckySpin = () => {
    if (spinning || boardNumbers.length === 0) return;
    setSpinning(true);
    setPickedNumber(null);
    let ticks = 0;
    const maxTicks = 16;

    if (spinTimerRef.current) clearInterval(spinTimerRef.current);
    spinTimerRef.current = setInterval(() => {
      const randomNum = boardNumbers[Math.floor(Math.random() * boardNumbers.length)];
      setScanningNumber(randomNum);
      ticks += 1;
      if (ticks >= maxTicks) {
        clearInterval(spinTimerRef.current);
        spinTimerRef.current = null;
        setScanningNumber(null);
        setPickedNumber(randomNum);
        setSpinning(false);
      }
    }, 75);
  };

  return (
    <div className="page">
      {/* Hero Section */}
      <section className="hero" style={{ background: "linear-gradient(135deg, #054e3d 0%, #033b2e 100%)", padding: "28px 20px", gap: "14px", borderRadius: "14px" }}>
        <h1 style={{ fontSize: "clamp(1.5rem, 4.2vw, 2.4rem)", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: "1.2" }}>
          የዕድል መደቦች <br />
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
            <h2 style={{ fontSize: "1.25rem", letterSpacing: "-0.01em" }}>ንቁ የዕድል መደቦች</h2>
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

      {/* Bottom Interactive Game View Arena */}
      <section className="game-arena">
        <div className="game-arena-header">
          <div>
            <div className="game-live-pill" style={{ marginBottom: "8px" }}>
              <span className="game-live-dot" />
              የቀጥታ ጨዋታ እይታ • LIVE GAME VIEW
            </div>
            <h2 style={{ fontSize: "clamp(1.25rem, 3vw, 1.6rem)", fontWeight: 800, color: "#ffffff" }}>
              <Sparkles size={20} style={{ verticalAlign: "middle", color: "#fbbf24", marginRight: "8px" }} />
              ዕድለኛ ቁጥር መሞከሪያ መድረክ
            </h2>
            <p style={{ fontSize: "0.86rem", color: "#cbd5e1", marginTop: "2px" }}>
              ቁጥርዎን በጨዋታ ሰሌዳው ላይ ይምረጡ ወይም በዘፈቀደ ያሽከርክሩ እና ወዲያውኑ ይጫወቱ!
            </p>
          </div>

          {draws.length > 1 && (
            <div className="tabs">
              {draws.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setActiveDrawIdx(idx);
                    setPickedNumber(null);
                  }}
                  className={`tab-btn ${idx === activeDrawIdx ? "active" : ""}`}
                  style={{
                    background: idx === activeDrawIdx ? "#fbbf24" : "rgba(255,255,255,0.08)",
                    color: idx === activeDrawIdx ? "#291400" : "#e2e8f0",
                    borderColor: idx === activeDrawIdx ? "#fde68a" : "rgba(255,255,255,0.16)",
                  }}
                >
                  {d.title}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Live HUD Stats */}
        <div className="game-hud-grid">
          <div className="game-hud-box">
            <span className="game-hud-label">ጠቅላላ የሽልማት ገንዳ</span>
            <span className="game-hud-value gold">
              {activeDraw ? `${activeDraw.prizeAmount} ብር` : `${totalPrizePool} ብር`}
            </span>
          </div>
          <div className="game-hud-box">
            <span className="game-hud-label">የተሸጡ ቲኬቶች</span>
            <span className="game-hud-value">
              {activeDraw ? `${activeDraw.ticketsSold} / ${activeDraw.maxTickets}` : `${totalTicketsSold} ቲኬቶች`}
            </span>
          </div>
          <div className="game-hud-box">
            <span className="game-hud-label">ቀሪ ሰዓት (Countdown)</span>
            <span className="game-hud-value" style={{ fontVariantNumeric: "tabular-nums", color: "#4ade80" }}>
              {countdown}
            </span>
          </div>
        </div>

        {/* Interactive Game Board + Ticket Console */}
        <div className="game-stage-grid">
          <div className="game-board-panel">
            <div className="row-between">
              <strong style={{ fontSize: "0.95rem", color: "#e2e8f0" }}>
                {activeDraw ? `${activeDraw.title} — ቁጥሮች` : "የጨዋታ መሞከሪያ ሰሌዳ"}
              </strong>
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={handleLuckySpin}
                disabled={spinning}
              >
                <Dices size={15} />
                {spinning ? "በማሽከርከር ላይ..." : "በዘፈቀደ አሽከርክር"}
              </button>
            </div>

            <div className="game-tile-grid">
              {boardNumbers.map((num) => {
                const isSelected = pickedNumber === num;
                const isScanning = scanningNumber === num;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={spinning}
                    onClick={() => setPickedNumber(num)}
                    className={`game-tile ${isSelected ? "active" : ""} ${isScanning ? "scanning" : ""}`}
                  >
                    #{num}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="game-ticket-console">
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              {pickedNumber !== null ? (
                <div className="game-ball-preview">#{pickedNumber}</div>
              ) : (
                <div className="game-ball-empty">?</div>
              )}
              <div>
                <span style={{ fontSize: "0.78rem", color: "#a7f3d0", display: "block" }}>
                  የእርስዎ ዕድለኛ ቁጥር
                </span>
                <strong style={{ fontSize: "1.15rem", color: "#ffffff" }}>
                  {pickedNumber !== null ? `ቁጥር #${pickedNumber} ተመርጧል!` : "ቁጥር ይምረጡ ወይም ያሽከርክሩ"}
                </strong>
                <p style={{ fontSize: "0.82rem", color: "#cbd5e1", marginTop: "2px" }}>
                  {activeDraw
                    ? `ዋጋ: ${activeDraw.ticketPrice} ብር • ሽልማት: ${activeDraw.prizeAmount} ብር`
                    : "በ 2 ብር ብቻ በመጫወት ትልቅ ሽልማት ያሸንፉ"}
                </p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {activeDraw ? (
                <Link
                  to={`/draws/${activeDraw.id}`}
                  className="btn btn-gold"
                  style={{ width: "100%", fontWeight: 800 }}
                >
                  <Zap size={17} />
                  {pickedNumber !== null
                    ? `ቁጥር #${pickedNumber}ን በ ${activeDraw.ticketPrice} ብር ይጫወቱ`
                    : `ወደ ${activeDraw.title} ጨዋታ ይግቡ`}
                </Link>
              ) : (
                <Link
                  to={user ? "/wallet" : "/auth"}
                  className="btn btn-gold"
                  style={{ width: "100%", fontWeight: 800 }}
                >
                  <Play size={17} />
                  {user ? "የኪስ ቦርሳዎን ይሙሉና ይዘጋጁ" : "አሁኑኑ ይመዝገቡና ይጫወቱ"}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Winners Podium inside Game View */}
        {results.length > 0 && (
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.12)", paddingTop: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div className="row-between">
              <div className="row" style={{ gap: "8px" }}>
                <Trophy size={18} style={{ color: "#fbbf24" }} />
                <strong style={{ fontSize: "1.02rem", color: "#ffffff" }}>የቅርብ ጊዜ አሸናፊዎች</strong>
              </div>
              <Link to="/results" style={{ fontSize: "0.85rem", fontWeight: 700, color: "#fbbf24" }}>
                ሁሉንም ውጤቶች ይመልከቱ →
              </Link>
            </div>

            <div className="game-winners-strip">
              {results.map((r) => (
                <div key={r.id} className="game-winner-card">
                  <div className="game-winner-ball">#{r.winningNumber}</div>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "0.92rem", color: "#ffffff", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {r.title}
                    </strong>
                    <span style={{ fontSize: "0.8rem", color: "#fbbf24", fontWeight: 700 }}>
                      ሽልማት: {r.prizeAmount} ብር
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

