import { Link } from "react-router-dom";
import { ShieldCheck, Trophy, Wallet, Ticket, Lock, CheckCircle2 } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="page" style={{ maxWidth: "780px", margin: "0 auto" }}>
      <div className="card" style={{ padding: "28px 22px", gap: "24px" }}>
        <div className="row" style={{ gap: "8px" }}>
          <span className="badge badge-published">ስለ እኛ እና እምነት</span>
          <span className="badge badge-open">100% ታማኝ መድረክ</span>
        </div>

        <h1 style={{ fontSize: "1.8rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
          ስለ <span style={{ color: "var(--primary)" }}>2Birr.com</span> እና የደህንነት ዋስትናችን
        </h1>

        <p style={{ color: "var(--text)", lineHeight: "1.7", fontSize: "1.02rem" }}>
          <strong>2Birr.com</strong> በኢትዮጵያ ውስጥ በዝቅተኛ ዋጋ (በ 2 ብር ብቻ) የሚደረጉ የዕድል መደቦችን ግልጽ፣ ፍትሃዊ እና አስተማማኝ በሆነ መንገድ ለማቅረብ የተዘጋጀ መድረክ ነው። ተጠቃሚዎቻችን በስርዓቱ ላይ ሙሉ እምነት እንዲኖራቸው የደህንነት እና የታማኝነት እርምጃዎችን በልዩ ትኩረት ገንብተናል።
        </p>

        <hr style={{ border: "none", borderTop: "1px solid var(--border)" }} />

        {/* Trust & Security Section */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h2 style={{ fontSize: "1.3rem", color: "var(--primary)", display: "flex", alignItems: "center", gap: "8px" }}>
            <Lock size={22} /> ለምን 2Birr.com ን ማመን ይቻላል? (የታማኝነት ዋስትና)
          </h2>

          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "18px", gap: "10px" }}>
            <div className="row" style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--text)", gap: "8px" }}>
              <CheckCircle2 size={18} color="#10b981" /> 1. አስተማማኝ የክፍያ ማረጋገጫ (የደረሰኝ ማጣሪያ)
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.95rem", lineHeight: "1.6", paddingLeft: "26px" }}>
              ገንዘብዎን ወደ ቴሌብር ወይም ንግድ ባንክ ከላኩ በኋላ የክፍያውን ቅጽበታዊ ገጽ እይታ (Screenshot) እና ትክክለኛውን የግብይት መለያ ቁጥር (Transaction ID) ይልካሉ። አስተዳዳሪዎቻችን እያንዳንዱን ክፍያ ከባንክ እና ቴሌብር መረጃ ጋር በአካል በማጣራት ብቻ የኪስ ቦርሳዎን ቀሪ ሂሳብ በደህና ይሞላሉ። ምንም ዓይነት የጠፋ ወይም ያልተረጋገጠ ገንዘብ ሊኖር አይችልም።
            </p>
          </div>

          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "18px", gap: "10px" }}>
            <div className="row" style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--text)", gap: "8px" }}>
              <CheckCircle2 size={18} color="#10b981" /> 2. ፍትሃዊ እና ግልጽ አሸናፊ መራጭ
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.95rem", lineHeight: "1.6", paddingLeft: "26px" }}>
              አሸናፊው ቁጥር የሚመረጠው በዘፈቀደ እና በሂሳባዊ ስሌት (Cryptographic Random Number) ነው። ማንም ሰው (አስተዳዳሪንም ጨምሮ) ውጤቱን አስቀድሞ ማቀናበር ወይም መቀየር አይችልም። ሁሉም የተሸጡ ቲኬቶች እና አሸናፊዎች በይፋ ይታተማሉ።
            </p>
          </div>

          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "18px", gap: "10px" }}>
            <div className="row" style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--text)", gap: "8px" }}>
              <CheckCircle2 size={18} color="#10b981" /> 3. ድርብ ቁጥር እንዳይያዝ የተጠበቀ ስርዓት
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.95rem", lineHeight: "1.6", paddingLeft: "26px" }}>
              በመደብ ውስጥ አንድ ቁጥር በአንድ ጊዜ ለአንድ ሰው ብቻ ይሰጣል። ሁለት ሰዎች አንድን ቁጥር በአንድ ጊዜ መያዝ ፈጽሞ አይችሉም (Database Unique Constraint)። ግልጽ እና ትክክለኛ ስርዓት ተዘርግቷል።
            </p>
          </div>
        </div>

        <hr style={{ border: "none", borderTop: "1px solid var(--border)" }} />

        <h2 style={{ fontSize: "1.25rem" }}>እንዴት ይሠራል? (የተጠቃሚ መመሪያ)</h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "14px 16px", gap: "6px" }}>
            <div className="row" style={{ color: "var(--primary)", gap: "8px" }}>
              <Wallet size={18} />
              <strong>እርምጃ 1፡ ኪስ ቦርሳዎን ይሙሉ</strong>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", paddingLeft: "26px", lineHeight: "1.5" }}>
              ወደ ቴሌብር ወይም ባንክ ገንዘብ ያስተላልፉ ➔ ቅጽበታዊ ገጽ እይታ (Screenshot) ይጫኑ ➔ የግብይት ቁጥር (Transaction ID) ያስገቡ።
            </p>
          </div>

          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "14px 16px", gap: "6px" }}>
            <div className="row" style={{ color: "var(--gold)", gap: "8px" }}>
              <Ticket size={18} />
              <strong>እርምጃ 2፡ ቁጥር ይምረጡና ቲኬት ይግዙ</strong>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", paddingLeft: "26px", lineHeight: "1.5" }}>
              ከክፍት መደቦች ውስጥ የሚፈልጉትን ይምረጡ ➔ ዕድለኛ ቁጥርዎን በ 2 ብር ይግዙ።
            </p>
          </div>

          <div className="card" style={{ background: "var(--surface-2)", border: "1px solid var(--border)", padding: "14px 16px", gap: "6px" }}>
            <div className="row" style={{ color: "#38bdf8", gap: "8px" }}>
              <Trophy size={18} />
              <strong>እርምጃ 3፡ አሸናፊ ይሁኑና ሽልማትዎን ያውጡ</strong>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", paddingLeft: "26px", lineHeight: "1.5" }}>
              ውጤቱ ሲታወቅ ሽልማቱ በቀጥታ ወደ ኪስ ቦርሳዎ ይገባል ➔ በማንኛውም ጊዜ ወደ ቴሌብር ወይም ባንክ ማውጣት ይችላሉ።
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
