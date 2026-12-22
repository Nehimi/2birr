import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../app/AuthContext.jsx";

export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(fullName, email, phone, password);
      }
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page" style={{ maxWidth: "440px", margin: "0 auto" }}>
      <div className="card">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            ግባ (Sign In)
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === "register" ? "active" : ""}`}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            አካውንት ፍጠር (Register)
          </button>
        </div>

        <h2>{mode === "login" ? "እንኳን ደህና መጡ" : "ወደ ለቡና ይቀላቀሉ"}</h2>
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {mode === "register" && (
            <>
              <div className="field">
                <label htmlFor="full-name">ሙሉ ስም</label>
                <input
                  id="full-name"
                  type="text"
                  className="input"
                  placeholder="አበበ በቀለ"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="phone">ስልክ ቁጥር (Phone Number)</label>
                <input
                  id="phone"
                  type="tel"
                  className="input"
                  placeholder="0911223344"
                  pattern="^(?:\+251|251|0)?[97]\d{8}$"
                  title="እባክዎ ትክክለኛ የኢትዮጵያ ስልክ ቁጥር ብቻ ያስገቡ (ለምሳሌ 0911223344)። ፊደላት አይፈቀዱም!"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^\d+]/g, ''))}
                  required
                />
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="email">ኢሜል አድራሻ</label>
            <input
              id="email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">የሚስጥር ቁጥር (Password)</label>
            <input
              id="password"
              type="password"
              className="input"
              placeholder="ቢያንስ 8 ፊደላት"
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "እባክዎ ይጠብቁ..." : mode === "login" ? "ግባ" : "አካውንት ፍጠር"}
          </button>
        </form>
      </div>
    </div>
  );
}
