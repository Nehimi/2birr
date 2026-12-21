import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Shuffle, Ticket, Wallet } from "lucide-react";
import { api } from "../lib/api.js";
import { useAuth } from "../app/AuthContext.jsx";

export default function DrawDetailPage() {
  const { drawId } = useParams();
  const { user, updateWalletBalance } = useAuth();
  const [draw, setDraw] = useState(null);
  const [takenNumbers, setTakenNumbers] = useState([]);
  const [selectedNumber, setSelectedNumber] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState("");
  const [purchasedTicket, setPurchasedTicket] = useState(null);

  const loadDraw = async () => {
    try {
      const data = await api.getDraw(drawId);
      setDraw(data.draw);
      setTakenNumbers(data.takenNumbers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDraw();
  }, [drawId]);

  if (loading) {
    return (
      <div className="page">
        <div className="card">መደቡን በመጫን ላይ...</div>
      </div>
    );
  }

  if (!draw) {
    return (
      <div className="page">
        <div className="alert alert-error">{error || "መደቡ አልተገኘም።"}</div>
      </div>
    );
  }

  const takenSet = new Set(takenNumbers);
  const allNumbers = [];
  for (let n = draw.minNumber; n <= draw.maxNumber; n += 1) {
    allNumbers.push(n);
  }
  const availableNumbers = allNumbers.filter((n) => !takenSet.has(n));

  const handleQuickPick = () => {
    if (availableNumbers.length === 0) return;
    const idx = Math.floor(Math.random() * availableNumbers.length);
    setSelectedNumber(availableNumbers[idx]);
    setError("");
  };

  const handleBuy = async () => {
    if (selectedNumber == null) return;
    setBuying(true);
    setError("");
    setPurchasedTicket(null);
    try {
      const res = await api.buyTicket(draw.id, selectedNumber);
      setPurchasedTicket(res.ticket);
      updateWalletBalance(res.walletBalance);
      setSelectedNumber(null);
      await loadDraw();
    } catch (err) {
      setError(err.message);
    } finally {
      setBuying(false);
    }
  };

  const isClosed = draw.status !== "OPEN" || new Date() > new Date(draw.closesAt);
  const insufficient = user && user.walletBalance < draw.ticketPrice;

  return (
    <div className="page">
      <div className="card">
        <div className="row-between">
          <h2>{draw.title}</h2>
          <span className={`badge badge-${draw.status.toLowerCase()}`}>{draw.status}</span>
        </div>
        {draw.description && <p className="muted">{draw.description}</p>}
        <div className="row-between" style={{ fontSize: "0.95rem" }}>
          <span>
            የቲኬት ዋጋ: <strong style={{ color: "var(--primary)" }}>{draw.ticketPrice} ብር</strong>
          </span>
          <span>
            ሽልማት: <strong style={{ color: "var(--gold)" }}>{draw.prizeAmount} ብር</strong>
          </span>
          <span>
            የተሸጠው: <strong>{draw.ticketsSold}/{draw.maxTickets}</strong>
          </span>
        </div>
        <p className="muted" style={{ fontSize: "0.85rem" }}>
          የሚዘጋበት ሰዓት: {new Date(draw.closesAt).toLocaleString()}
        </p>

        {draw.status === "PUBLISHED" && (
          <div className="alert alert-success">
            አሸናፊ ቁጥር: <strong>#{draw.winningNumber}</strong>
          </div>
        )}
      </div>

      {purchasedTicket && (
        <div className="alert alert-success">
          ቲኬቱ ተሳክቷል! መለያ: <strong>{purchasedTicket.ticketCode}</strong> — ቁጥር{" "}
          <strong>#{purchasedTicket.selectedNumber}</strong> ({purchasedTicket.pricePaid} ብር).{" "}
          <Link to="/tickets" style={{ textDecoration: "underline" }}>
            የእኔን ቲኬቶች ይመልከቱ
          </Link>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {!user ? (
        <div className="card">
          <p>ቲኬት ለመግዛት ግባ (Sign In) ወይም አካውንት ይፍጠሩ።</p>
          <Link to="/auth" className="btn btn-primary">
            ግባ / ይመዝገቡ
          </Link>
        </div>
      ) : insufficient ? (
        <div className="card">
          <div className="alert alert-info">
            የኪስ ቦርሳ ቀሪ ሂሳብዎ <strong>{user.walletBalance} ብር</strong> ነው። ቲኬት ለመግዛት ቢያንስ{" "}
            <strong>{draw.ticketPrice} ብር</strong> ያስፈልጋል።
          </div>
          <Link to="/wallet" className="btn btn-gold">
            <Wallet size={16} /> በቅጽበታዊ ገጽ እይታ የኪስ ቦርሳ ይሙሉ
          </Link>
        </div>
      ) : null}

      <div className="card">
        <div className="row-between">
          <h3>ዕድለኛ ቁጥር ይምረጡ ({draw.minNumber}–{draw.maxNumber})</h3>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleQuickPick}
            disabled={isClosed || availableNumbers.length === 0}
          >
            <Shuffle size={14} /> በዘፈቀደ ምረጥ (Quick Pick)
          </button>
        </div>

        <div className="number-grid">
          {allNumbers.map((n) => {
            const taken = takenSet.has(n);
            const selected = selectedNumber === n;
            return (
              <button
                key={n}
                type="button"
                disabled={taken || isClosed}
                onClick={() => {
                  setSelectedNumber(n);
                  setError("");
                }}
                className={`num-btn ${taken ? "taken" : ""} ${selected ? "selected" : ""}`}
              >
                {n}
              </button>
            );
          })}
        </div>

        <div className="row-between" style={{ marginTop: "8px" }}>
          <span className="muted">
            የተመረጠው: <strong>{selectedNumber !== null ? `#${selectedNumber}` : "የለም"}</strong>
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!user || isClosed || selectedNumber === null || buying || insufficient}
            onClick={handleBuy}
          >
            <Ticket size={16} />
            {buying ? " በመግዛት ላይ..." : `ቲኬት ግዛ (${draw.ticketPrice} ብር)`}
          </button>
        </div>
      </div>
    </div>
  );
}
