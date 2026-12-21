import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Plus, Play, Square, Sparkles, Send } from "lucide-react";
import { api } from "../lib/api.js";

export default function AdminPage() {
  const [tab, setTab] = useState("deposits");
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [draws, setDraws] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Create draw state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [ticketPrice, setTicketPrice] = useState("2");
  const [prizeAmount, setPrizeAmount] = useState("150");
  const [minNumber, setMinNumber] = useState("1");
  const [maxNumber, setMaxNumber] = useState("100");
  const [maxTickets, setMaxTickets] = useState("100");
  const [hoursOpen, setHoursOpen] = useState("24");

  const loadAll = async () => {
    try {
      const [dep, wd, dr] = await Promise.all([
        api.adminGetDeposits(),
        api.adminGetWithdrawals(),
        api.adminGetDraws()
      ]);
      setDeposits(dep.items || []);
      setWithdrawals(wd.items || []);
      setDraws(dr.items || []);
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const runAction = async (fn, successMessage) => {
    setErr("");
    setMsg("");
    try {
      await fn();
      setMsg(successMessage);
      await loadAll();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleCreateDraw = async (e) => {
    e.preventDefault();
    const now = new Date();
    const closesAt = new Date(now.getTime() + Number(hoursOpen) * 60 * 60 * 1000);
    await runAction(
      () =>
        api.adminCreateDraw({
          title,
          description,
          ticketPrice: Number(ticketPrice),
          prizeAmount: Number(prizeAmount),
          minNumber: Number(minNumber),
          maxNumber: Number(maxNumber),
          maxTickets: Number(maxTickets),
          opensAt: now.toISOString(),
          closesAt: closesAt.toISOString()
        }),
      "Draft draw created!"
    );
    setTitle("");
    setDescription("");
  };

  const pendingDeposits = deposits.filter((d) => d.status === "PENDING").length;
  const pendingWithdrawals = withdrawals.filter((w) => w.status === "PENDING").length;

  return (
    <div className="page">
      <div className="card">
        <h2>Admin Control Panel</h2>
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === "deposits" ? "active" : ""}`}
            onClick={() => setTab("deposits")}
          >
            Deposit Screenshots ({pendingDeposits} pending)
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === "draws" ? "active" : ""}`}
            onClick={() => setTab("draws")}
          >
            Draws ({draws.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === "withdrawals" ? "active" : ""}`}
            onClick={() => setTab("withdrawals")}
          >
            Withdrawals ({pendingWithdrawals} pending)
          </button>
        </div>
      </div>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {tab === "deposits" && (
        <div className="card">
          <h3>Screenshot Payment Verification</h3>
          {deposits.length === 0 ? (
            <p className="muted">No deposits found.</p>
          ) : (
            deposits.map((d) => (
              <div
                key={d._id}
                className="card"
                style={{ background: "var(--surface-2)", gap: "10px" }}
              >
                <div className="row-between">
                  <div>
                    <strong>{d.amount} ETB</strong> via {d.paymentMethod} • Ref:{" "}
                    <strong>{d.transactionRef}</strong>
                    <div className="muted" style={{ fontSize: "0.82rem" }}>
                      User: {d.userId?.fullName} ({d.userId?.email}) •{" "}
                      {new Date(d.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span className={`badge badge-${d.status.toLowerCase()}`}>{d.status}</span>
                </div>

                <a href={d.screenshotUrl} target="_blank" rel="noreferrer">
                  <img
                    src={d.screenshotUrl}
                    alt={`Payment ${d.transactionRef}`}
                    className="screenshot-thumb"
                  />
                </a>

                {d.status === "PENDING" && (
                  <div className="row">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        runAction(
                          () => api.adminApproveDeposit(d._id, "Verified screenshot"),
                          `Approved ${d.amount} ETB and credited user wallet.`
                        )
                      }
                    >
                      <CheckCircle size={14} /> Approve & Credit {d.amount} ETB
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        runAction(
                          () => api.adminRejectDeposit(d._id, "Invalid screenshot or reference"),
                          "Deposit rejected."
                        )
                      }
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "draws" && (
        <>
          <form className="card" onSubmit={handleCreateDraw}>
            <h3>Create New Scheduled Draw</h3>
            <div className="grid-2">
              <div className="field">
                <label>Draw Title</label>
                <input
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="2Birr Evening Draw"
                  required
                />
              </div>
              <div className="field">
                <label>Description</label>
                <input
                  className="input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Pick 1-100 for 2 Birr"
                />
              </div>
              <div className="field">
                <label>Ticket Price (ETB)</label>
                <input
                  type="number"
                  className="input"
                  value={ticketPrice}
                  onChange={(e) => setTicketPrice(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Prize Amount (ETB)</label>
                <input
                  type="number"
                  className="input"
                  value={prizeAmount}
                  onChange={(e) => setPrizeAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Min Number</label>
                <input
                  type="number"
                  className="input"
                  value={minNumber}
                  onChange={(e) => setMinNumber(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Max Number</label>
                <input
                  type="number"
                  className="input"
                  value={maxNumber}
                  onChange={(e) => setMaxNumber(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Max Tickets</label>
                <input
                  type="number"
                  className="input"
                  value={maxTickets}
                  onChange={(e) => setMaxTickets(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Duration (hours)</label>
                <input
                  type="number"
                  className="input"
                  value={hoursOpen}
                  onChange={(e) => setHoursOpen(e.target.value)}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} /> Create Draft Draw
            </button>
          </form>

          <div className="card">
            <h3>Manage Draws</h3>
            {draws.map((d) => (
              <div key={d._id} className="card" style={{ background: "var(--surface-2)" }}>
                <div className="row-between">
                  <div>
                    <strong>{d.title}</strong>
                    <div className="muted" style={{ fontSize: "0.82rem" }}>
                      {d.ticketPrice} ETB/ticket • Prize: {d.prizeAmount} ETB • Sold:{" "}
                      {d.ticketsSold}/{d.maxTickets}
                      {d.winningNumber !== null && ` • Winning #: ${d.winningNumber}`}
                    </div>
                  </div>
                  <span className={`badge badge-${d.status.toLowerCase()}`}>{d.status}</span>
                </div>

                <div className="row">
                  {d.status === "DRAFT" && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => runAction(() => api.adminOpenDraw(d._id), "Draw opened!")}
                    >
                      <Play size={14} /> Open Draw
                    </button>
                  )}
                  {d.status === "OPEN" && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => runAction(() => api.adminCloseDraw(d._id), "Draw closed!")}
                    >
                      <Square size={14} /> Close Draw
                    </button>
                  )}
                  {d.status === "CLOSED" && (
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={() =>
                        runAction(
                          () => api.adminSimulateDraw(d._id),
                          "Winning number selected! Review and click Publish."
                        )
                      }
                    >
                      <Sparkles size={14} /> Draw Winning Number
                    </button>
                  )}
                  {d.status === "RESULT_READY" && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        runAction(
                          () => api.adminPublishDraw(d._id),
                          "Result published and winner credited!"
                        )
                      }
                    >
                      <Send size={14} /> Publish Result & Credit Winner
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "withdrawals" && (
        <div className="card">
          <h3>Withdrawal Requests</h3>
          {withdrawals.length === 0 ? (
            <p className="muted">No withdrawal requests.</p>
          ) : (
            withdrawals.map((w) => (
              <div key={w._id} className="card" style={{ background: "var(--surface-2)" }}>
                <div className="row-between">
                  <div>
                    <strong>{w.amount} ETB</strong> to {w.payoutMethod} ({w.accountInfo})
                    <div className="muted" style={{ fontSize: "0.82rem" }}>
                      User: {w.userId?.fullName} ({w.userId?.email})
                    </div>
                  </div>
                  <span className={`badge badge-${w.status.toLowerCase()}`}>{w.status}</span>
                </div>
                {w.status === "PENDING" && (
                  <div className="row">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        runAction(
                          () => api.adminPayWithdrawal(w._id, `PAY-${Date.now()}`),
                          "Marked withdrawal as PAID."
                        )
                      }
                    >
                      <CheckCircle size={14} /> Mark Paid
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        runAction(
                          () => api.adminRejectWithdrawal(w._id, "Invalid payout account"),
                          "Withdrawal rejected and balance refunded."
                        )
                      }
                    >
                      <XCircle size={14} /> Reject & Refund
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
