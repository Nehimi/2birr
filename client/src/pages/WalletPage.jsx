import { useEffect, useState } from "react";
import { Upload, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { api } from "../lib/api.js";
import { useAuth } from "../app/AuthContext.jsx";

export default function WalletPage() {
  const { user, refreshUser, updateWalletBalance } = useAuth();
  const [accounts, setAccounts] = useState(null);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);

  // Deposit form
  const [amount, setAmount] = useState("20");
  const [paymentMethod, setPaymentMethod] = useState("TELEBIRR");
  const [transactionRef, setTransactionRef] = useState("");
  const [screenshot, setScreenshot] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [depMsg, setDepMsg] = useState("");
  const [depErr, setDepErr] = useState("");
  const [depLoading, setDepLoading] = useState(false);

  // Withdrawal form
  const [wAmount, setWAmount] = useState("20");
  const [payoutMethod, setPayoutMethod] = useState("TELEBIRR");
  const [accountInfo, setAccountInfo] = useState("");
  const [wMsg, setWMsg] = useState("");
  const [wErr, setWErr] = useState("");
  const [wLoading, setWLoading] = useState(false);

  const loadWalletData = async () => {
    try {
      const [acc, deps, wds] = await Promise.all([
        api.getPaymentAccounts(),
        api.getMyDeposits(),
        api.getMyWithdrawals()
      ]);
      setAccounts(acc.paymentAccounts);
      setDeposits(deps.items || []);
      setWithdrawals(wds.items || []);
      await refreshUser();
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadWalletData();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setScreenshot(file || null);
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl("");
    }
  };

  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    setDepErr("");
    setDepMsg("");
    if (!screenshot) {
      setDepErr("Please attach your payment screenshot image.");
      return;
    }

    setDepLoading(true);
    try {
      const formData = new FormData();
      formData.append("amount", amount);
      formData.append("paymentMethod", paymentMethod);
      formData.append("transactionRef", transactionRef);
      formData.append("screenshot", screenshot);

      await api.submitDeposit(formData);
      setDepMsg("Screenshot submitted! An admin will verify and credit your wallet shortly.");
      setTransactionRef("");
      setScreenshot(null);
      setPreviewUrl("");
      await loadWalletData();
    } catch (err) {
      setDepErr(err.message);
    } finally {
      setDepLoading(false);
    }
  };

  const handleWithdrawalSubmit = async (e) => {
    e.preventDefault();
    setWErr("");
    setWMsg("");
    setWLoading(true);
    try {
      const res = await api.submitWithdrawal({
        amount: Number(wAmount),
        payoutMethod,
        accountInfo
      });
      updateWalletBalance(res.walletBalance);
      setWMsg("Withdrawal request submitted! Admin will process your payout.");
      setAccountInfo("");
      await loadWalletData();
    } catch (err) {
      setWErr(err.message);
    } finally {
      setWLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="card">
        <div className="row-between">
          <div>
            <span className="muted">Available Wallet Balance</span>
            <h1 style={{ color: "var(--gold)" }}>{user?.walletBalance ?? 0} ETB</h1>
          </div>
          <span className="badge badge-open">2 ETB / Ticket</span>
        </div>
        {accounts && (
          <div className="alert alert-info">
            <strong>Transfer to one of these accounts, then upload your screenshot below:</strong>
            <div style={{ marginTop: "6px", fontSize: "0.86rem" }}>
              <div>• <strong>Telebirr:</strong> {accounts.telebirr}</div>
              <div>• <strong>CBE Birr:</strong> {accounts.cbeBirr}</div>
              <div>• <strong>CBE Bank:</strong> {accounts.cbeBank}</div>
            </div>
          </div>
        )}
      </div>

      <div className="grid-2">
        <form className="card" onSubmit={handleDepositSubmit}>
          <div className="row">
            <ArrowDownCircle size={20} color="#10b981" />
            <h3>Deposit via Screenshot</h3>
          </div>
          {depErr && <div className="alert alert-error">{depErr}</div>}
          {depMsg && <div className="alert alert-success">{depMsg}</div>}

          <div className="field">
            <label htmlFor="dep-amount">Amount (ETB, min 2)</label>
            <input
              id="dep-amount"
              type="number"
              min="2"
              step="1"
              className="input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="dep-method">Payment Method</label>
            <select
              id="dep-method"
              className="input"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="TELEBIRR">Telebirr</option>
              <option value="CBE_BIRR">CBE Birr</option>
              <option value="CBE_BANK">CBE Bank Transfer</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="dep-ref">Transaction Reference / ID</label>
            <input
              id="dep-ref"
              type="text"
              className="input"
              placeholder="e.g. TXN987654321"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="dep-file">Payment Screenshot (JPG, PNG, WebP, max 5MB)</label>
            <input
              id="dep-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="input"
              onChange={handleFileChange}
              required
            />
          </div>

          {previewUrl && (
            <img src={previewUrl} alt="Screenshot preview" className="screenshot-thumb" />
          )}

          <button type="submit" className="btn btn-primary" disabled={depLoading}>
            <Upload size={16} />
            {depLoading ? "Uploading..." : "Submit Deposit Screenshot"}
          </button>
        </form>

        <form className="card" onSubmit={handleWithdrawalSubmit}>
          <div className="row">
            <ArrowUpCircle size={20} color="#f59e0b" />
            <h3>Withdraw Winnings</h3>
          </div>
          {wErr && <div className="alert alert-error">{wErr}</div>}
          {wMsg && <div className="alert alert-success">{wMsg}</div>}

          <div className="field">
            <label htmlFor="w-amount">Amount (ETB, min 10)</label>
            <input
              id="w-amount"
              type="number"
              min="10"
              step="1"
              className="input"
              value={wAmount}
              onChange={(e) => setWAmount(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="w-method">Payout Method</label>
            <select
              id="w-method"
              className="input"
              value={payoutMethod}
              onChange={(e) => setPayoutMethod(e.target.value)}
            >
              <option value="TELEBIRR">Telebirr</option>
              <option value="CBE_BIRR">CBE Birr</option>
              <option value="CBE_BANK">CBE Bank</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="w-acc">Your Phone / Bank Account</label>
            <input
              id="w-acc"
              type="text"
              className="input"
              placeholder="e.g. 0911223344 or CBE 1000..."
              value={accountInfo}
              onChange={(e) => setAccountInfo(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-gold" disabled={wLoading}>
            {wLoading ? "Submitting..." : "Request Withdrawal"}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>My Deposit History</h3>
        {deposits.length === 0 ? (
          <p className="muted">No deposits submitted yet.</p>
        ) : (
          deposits.map((d) => (
            <div key={d._id} className="row-between" style={{ borderTop: "1px solid var(--border)", paddingTop: "10px" }}>
              <div>
                <strong>{d.amount} ETB</strong> via {d.paymentMethod} — <span className="muted">Ref: {d.transactionRef}</span>
                {d.adminNote && <div className="muted" style={{ fontSize: "0.8rem" }}>Note: {d.adminNote}</div>}
              </div>
              <div className="row">
                <a href={d.screenshotUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  View Screenshot
                </a>
                <span className={`badge badge-${d.status.toLowerCase()}`}>{d.status}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {withdrawals.length > 0 && (
        <div className="card">
          <h3>My Withdrawal History</h3>
          {withdrawals.map((w) => (
            <div key={w._id} className="row-between" style={{ borderTop: "1px solid var(--border)", paddingTop: "10px" }}>
              <div>
                <strong>{w.amount} ETB</strong> to {w.payoutMethod} ({w.accountInfo})
                {w.payoutRef && <div className="muted" style={{ fontSize: "0.8rem" }}>Payout Ref: {w.payoutRef}</div>}
              </div>
              <span className={`badge badge-${w.status.toLowerCase()}`}>{w.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
