import { Link } from "react-router-dom";
import { ShieldCheck, Trophy, Wallet, Ticket } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="page" style={{ maxWidth: "760px", margin: "0 auto" }}>
      <div className="card" style={{ padding: "24px 20px", gap: "20px" }}>
        <div className="row" style={{ gap: "8px" }}>
          <span className="badge badge-published">ስለ እኛ (About)</span>
          <span className="badge badge-open">2 ብር መድረክ</span>
        </div>

        <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
          ስለ <span style={{ color: "var(--primary)" }}>2Birr.com</span>
        </h1>

        <p style={{ color: "var(--text)", lineHeight: "1.6", fontSize: "1rem" }}>
          <strong>2Birr.com</strong> በኢትዮጵያ ውስጥ በዝቅተኛ ዋጋ (በ 2 ብር ብቻ) የሚደረጉ አጓጊ የዕድል መደቦችን (Draws) የሚያስተናግድ ዘመናዊ እና ታማኝ መድረክ ነው። ተጠቃሚዎች በቴሌብር (Telebirr) ወይም በንግድ ባንክ (CBE) ክፍያ ፈጽመው በቅጽበታዊ ገጽ እይታ (Screenshot) የኪስ ቦርሳቸውን በመሙላት በውድድሩ መሳተፍ ይችላሉ።
        </p>

        <hr style={{ border: "none", borderTop: "1px solid var(--border)" }} />

        <h2 style={{ fontSize: "1.25rem", marginBottom: "4px" }}>እንዴት ይሠራል? (How It Works)</h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "16px", gap: "8px" }}>
            <div className="row" style={{ color: "var(--primary)", gap: "10px" }}>
              <Wallet size={20} />
              <strong style={{ fontSize: "1.05rem" }}>1. ኪስ ቦርሳ ይሙሉ (Top-Up)</strong>
            </div>
            <p style={{ color: "var(--text)", fontSize: "0.95rem", lineHeight: "1.5", paddingLeft: "30px" }}>
              ገንዘብ ወደ ቴሌብር ወይም ባንክ አካውንታችን ያስተላልፉና የክፍያውን ቅጽበታዊ ገጽ እይታ (Screenshot) በመጫን የኪስ ቦርሳዎን ይሙሉ (አስተዳዳሪው በአጭር ጊዜ ውስጥ ያረጋግጠዋል)።
            </p>
          </div>

          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "16px", gap: "8px" }}>
            <div className="row" style={{ color: "var(--gold)", gap: "10px" }}>
              <Ticket size={20} />
              <strong style={{ fontSize: "1.05rem" }}>2. ቁጥር ይምረጡና ቲኬት ይግዙ (Buy Ticket)</strong>
            </div>
            <p style={{ color: "var(--text)", fontSize: "0.95rem", lineHeight: "1.5", paddingLeft: "30px" }}>
              ከንቁ መደቦች ውስጥ አንዱን በመምረጥ ዕድለኛ ቁጥርዎን በ 2 ብር ብቻ ይግዙ (በዘፈቀደ መምረጥም ይችላሉ)።
            </p>
          </div>

          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "16px", gap: "8px" }}>
            <div className="row" style={{ color: "#10b981", gap: "10px" }}>
              <ShieldCheck size={20} />
              <strong style={{ fontSize: "1.05rem" }}>3. ፍትሃዊ አሸናፊ (Fair Draw)</strong>
            </div>
            <p style={{ color: "var(--text)", fontSize: "0.95rem", lineHeight: "1.5", paddingLeft: "30px" }}>
              መደቡ ሲዘጋ አሸናፊው በዘፈቀደ እና ፍትሃዊ በሆነ መንገድ በስርዓቱ ይመረጣል።
            </p>
          </div>

          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "16px", gap: "8px" }}>
            <div className="row" style={{ color: "#38bdf8", gap: "10px" }}>
              <Trophy size={20} />
              <strong style={{ fontSize: "1.05rem" }}>4. ሽልማትዎን ያውጡ (Withdraw)</strong>
            </div>
            <p style={{ color: "var(--text)", fontSize: "0.95rem", lineHeight: "1.5", paddingLeft: "30px" }}>
              ካሸነፉ የሽልማት ገንዘቡ በቀጥታ ወደ ኪስ ቦርሳዎ ይገባል፤ በማንኛውም ጊዜ ወደ ቴሌብር ወይም ባንክ ማውጣት ይችላሉ።
            </p>
          </div>
        </div>

        <div style={{ marginTop: "16px", textAlign: "center" }}>
          <Link to="/" className="btn btn-primary" style={{ padding: "12px 24px" }}>
            አሁን መደቦችን ይመልከቱ
          </Link>
        </div>
      </div>
    </div>
  );
}
