import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Trophy,
  Wallet,
  Ticket,
  Lock,
  CheckCircle2,
  Calculator,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Sparkles,
  UserPlus
} from "lucide-react";

const STEPS = [
  {
    id: 1,
    title: "ነጻ መለያ ይፍጠሩ",
    short: "1. ይመዝገቡ",
    icon: UserPlus,
    color: "#38bdf8",
    description:
      "በኢሜይል እና በይለፍ ቃል በ30 ሰከንድ ውስጥ በነጻ ይመዝገቡ። ምንም የምዝገባ ክፍያ የለም።",
    highlights: [
      "የግል የኪስ ቦርሳ (Wallet) ወዲያውኑ ይከፈትልዎታል",
      "የገዙትን ቲኬት እና የሽልማት ታሪክ በቀላሉ ይከታተላሉ",
      "መረጃዎ በሚስጥር እና በደህንነት ይጠበቃል"
    ],
    ctaLabel: "አሁን ይመዝገቡ",
    ctaTo: "/auth"
  },
  {
    id: 2,
    title: "በቴሌብር ወይም ባንክ ገንዘብ ይሙሉ",
    short: "2. ኪስ ቦርሳ ይሙሉ",
    icon: Wallet,
    color: "#10b981",
    description:
      "ወደ ለቡና የቴሌብር ወይም የንግድ ባንክ (CBE) ሂሳብ ቢያንስ 2 ብር ወይም ከዚያ በላይ ያስተላልፉና የደረሰኙን ፎቶ (Screenshot) ይጫኑ።",
    highlights: [
      "ቴሌብር (Telebirr)፣ CBE Birr እና የንግድ ባንክ ይደገፋል",
      "የግብይት መለያ (Transaction ID) እና Screenshot ያስገባሉ",
      "አስተዳዳሪው እንዳረጋገጠ ቀሪ ሂሳብዎ ወዲያው ይሞላል"
    ],
    ctaLabel: "ወደ ኪስ ቦርሳ ይሂዱ",
    ctaTo: "/wallet"
  },
  {
    id: 3,
    title: "ዕድለኛ ቁጥርዎን በ 2 ብር ይምረጡ",
    short: "3. ቁጥር ይምረጡ",
    icon: Ticket,
    color: "#f59e0b",
    description:
      "ከክፍት መደቦች ውስጥ የፈለጉትን ይምረጡ። የሚወዱትን ቁጥር እራስዎ መምረጥ ወይም በዘፈቀደ (Quick Pick) ማስመረጥ ይችላሉ።",
    highlights: [
      "አንድ ቲኬት በ 2 ብር ብቻ!",
      "አንዴ የመረጡት ቁጥር ለሌላ ሰው አይሸጥም",
      "የቲኬት ኮድ (Receipt Code) ወዲያውኑ ይሰጥዎታል"
    ],
    ctaLabel: "ክፍት መደቦችን ይመልከቱ",
    ctaTo: "/"
  },
  {
    id: 4,
    title: "ያሸንፉ እና ሽልማትዎን ይውሰዱ",
    short: "4. ሽልማት ይውሰዱ",
    icon: Trophy,
    color: "#a855f7",
    description:
      "መደቡ ሲዘጋ አሸናፊው ቁጥር በግልጽ ይወጣል። ቁጥርዎ ካሸነፈ ሽልማቱ በቀጥታ ወደ ኪስ ቦርሳዎ ይገባል!",
    highlights: [
      "ሽልማቱ ወዲያውኑ ወደ ለቡና ኪስ ቦርሳዎ ይጨመራል",
      "ከ 10 ብር ጀምሮ ወደ ቴሌብር ወይም ባንክ ማውጣት ይችላሉ",
      "ሁሉም ውጤቶች በይፋ በውጤቶች ገጽ ላይ ይታያሉ"
    ],
    ctaLabel: "ያለፉ ውጤቶችን ይመልከቱ",
    ctaTo: "/results"
  }
];

const PRIZE_TIERS = [
  { label: "ዕለታዊ መደብ (1–100)", ticketPrice: 2, prize: 150 },
  { label: "የሳምንቱ ልዩ መደብ (1–200)", ticketPrice: 2, prize: 300 },
  { label: "ሜጋ መደብ (1–500)", ticketPrice: 2, prize: 750 }
];

const FAQS = [
  {
    q: "በ 2 ብር ብቻ እንዴት 150 ብር ወይም 300 ብር ማሸነፍ ይቻላል?",
    a: "ብዙ ተሳታፊዎች እያንዳንዳቸው 2 ብር በመክፈል አንድ የጋራ የሽልማት ገንዳ ይፈጥራሉ። ለምሳሌ 100 ሰዎች 2 ብር ሲከፍሉ 200 ብር ይሰበሰባል፤ ከዚህ ውስጥ 150 ብር ለአሸናፊው ይሰጣል። ስለዚህ በ 2 ብር ብቻ 75 እጥፍ ትርፍ ማግኘት ይችላሉ!"
  },
  {
    q: "የከፈልኩት ገንዘብ መቼ ወደ ኪስ ቦርሳዬ ይገባል?",
    a: "የክፍያ ቅጽበታዊ ገጽ እይታ (Screenshot) እና Transaction ID ከጫኑ በኋላ አስተዳዳሪዎቻችን ከቴሌብር/ባንክ ጋር አረጋግጠው በጥቂት ደቂቃዎች ውስጥ ያጸድቁታል።"
  },
  {
    q: "ካሸነፍኩ ገንዘቤን እንዴት አወጣለሁ?",
    a: "ውጤቱ ሲታተም የሽልማቱ ገንዘብ ወዲያውኑ ወደ ኪስ ቦርሳዎ ይገባል። ከዚያም 'የኪስ ቦርሳ' ገጽ ላይ በመግባት የቴሌብር ስልክዎን ወይም የCBE ሂሳብዎን አስገብተው ወጪ ማድረግ ይችላሉ።"
  },
  {
    q: "አንድ ቁጥር በሁለት ሰው ሊያዝ ይችላል?",
    a: "በፍጹም! ሲስተማችን በዳታቤዝ ደረጃ (Unique Index) የተጠበቀ ስለሆነ አንድ ሰው የገዛውን ቁጥር ሌላ ሰው ደግሞ መግዛት አይችልም።"
  }
];

export default function AboutPage() {
  const [activeStep, setActiveStep] = useState(1);
  const [selectedTierIdx, setSelectedTierIdx] = useState(0);
  const [ticketCount, setTicketCount] = useState(1);
  const [openFaq, setOpenFaq] = useState(0);

  const currentStep = STEPS.find((s) => s.id === activeStep) || STEPS[0];
  const StepIcon = currentStep.icon;

  const tier = PRIZE_TIERS[selectedTierIdx];
  const totalCost = tier.ticketPrice * ticketCount;
  const netProfit = tier.prize - totalCost;
  const multiplier = Math.round(tier.prize / totalCost);

  return (
    <div className="page" style={{ maxWidth: "860px", margin: "0 auto", gap: "22px" }}>
      {/* Hero Header */}
      <section
        className="hero"
        style={{
          background: "linear-gradient(135deg, #054e3d 0%, #0f1f26 65%, #271e0b 100%)",
          padding: "28px 22px",
          borderRadius: "16px"
        }}
      >
        <div className="row" style={{ gap: "8px" }}>
          <span className="badge badge-published">የለቡና መመሪያ</span>
          <span className="badge badge-open">100% ግልጽ እና ታማኝ</span>
        </div>

        <h1 style={{ fontSize: "clamp(1.5rem, 4vw, 2.1rem)", fontWeight: 800, lineHeight: 1.25 }}>
          ለቡና እንዴት ይሠራል? <span style={{ color: "#4ade80" }}>ምንስ ያተርፋሉ?</span>
        </h1>

        <p style={{ color: "#e2e8f0", fontSize: "0.98rem", lineHeight: 1.65, maxWidth: "680px" }}>
          <strong>ለቡና</strong> በ 2 ብር ብቻ የሚሳተፉበት ዘመናዊ የዕድል መድረክ ነው። ከታች ያለውን በይነተገናኝ
          (Interactive) መመሪያ እና የትርፍ ማስያ በመጠቀም እንዴት እንደሚጫወቱ እና ምን ያህል ማትረፍ እንደሚችሉ
          በቀላሉ ይመልከቱ።
        </p>
      </section>

      {/* Interactive Profit / Return Simulator */}
      <section className="card" style={{ padding: "22px", gap: "16px" }}>
        <div className="row-between">
          <div className="row" style={{ gap: "8px" }}>
            <Calculator size={22} color="#f59e0b" />
            <h2 style={{ fontSize: "1.25rem" }}>የትርፍ እና ሽልማት ማስያ (Interactive Simulator)</h2>
          </div>
          <span className="badge badge-published">ይሞክሩት</span>
        </div>

        <p className="muted" style={{ fontSize: "0.9rem" }}>
          የመደብ ዓይነት እና የሚገዙትን የቲኬት ብዛት ይምረጡ፤ ካሸነፉ ምን ያህል እንደሚያተርፉ ወዲያውኑ ይመልከቱ፦
        </p>

        <div className="tabs">
          {PRIZE_TIERS.map((t, idx) => (
            <button
              key={t.label}
              type="button"
              className={`tab-btn ${selectedTierIdx === idx ? "active" : ""}`}
              onClick={() => setSelectedTierIdx(idx)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="field" style={{ gap: "8px" }}>
          <div className="row-between">
            <label htmlFor="ticket-range">የሚገዙት ቲኬት ብዛት፦ <strong>{ticketCount} ቲኬት</strong></label>
            <span className="muted" style={{ fontSize: "0.82rem" }}>1 – 10 ቲኬት</span>
          </div>
          <input
            id="ticket-range"
            type="range"
            min="1"
            max="10"
            value={ticketCount}
            onChange={(e) => setTicketCount(Number(e.target.value))}
            style={{ width: "100%", accentColor: "var(--primary)", cursor: "pointer" }}
          />
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: "12px"
          }}
        >
          <div className="card" style={{ background: "var(--surface-2)", padding: "14px" }}>
            <span className="muted" style={{ fontSize: "0.8rem" }}>የሚከፍሉት ወጪ</span>
            <strong style={{ fontSize: "1.4rem", color: "var(--text)" }}>{totalCost} ብር</strong>
            <span className="muted" style={{ fontSize: "0.78rem" }}>
              ({ticketCount} × {tier.ticketPrice} ብር)
            </span>
          </div>

          <div className="card" style={{ background: "var(--surface-2)", padding: "14px" }}>
            <span className="muted" style={{ fontSize: "0.8rem" }}>የመደቡ ሽልማት</span>
            <strong style={{ fontSize: "1.4rem", color: "var(--gold)" }}>{tier.prize} ብር</strong>
            <span className="muted" style={{ fontSize: "0.78rem" }}>በቀጥታ ወደ ኪስ ቦርሳ</span>
          </div>

          <div
            className="card"
            style={{
              background: "rgba(16, 185, 129, 0.12)",
              borderColor: "rgba(16, 185, 129, 0.4)",
              padding: "14px"
            }}
          >
            <span className="muted" style={{ fontSize: "0.8rem", color: "#a7f3d0" }}>
              የተጣራ ትርፍ (Net Profit)
            </span>
            <strong style={{ fontSize: "1.4rem", color: "#4ade80" }}>+{netProfit} ብር</strong>
            <span style={{ fontSize: "0.78rem", color: "#6ee7b7", fontWeight: 700 }}>
              {multiplier}x ዕጥፍ ትርፍ!
            </span>
          </div>
        </div>
      </section>

      {/* Interactive 4-Step Walkthrough */}
      <section className="card" style={{ padding: "22px", gap: "16px" }}>
        <div className="row" style={{ gap: "8px" }}>
          <Sparkles size={22} color="#10b981" />
          <h2 style={{ fontSize: "1.25rem" }}>እርምጃ በእርምጃ እንዴት ይሠራል? (እያንዳንዱን ይጫኑ)</h2>
        </div>

        <div className="tabs">
          {STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`tab-btn ${activeStep === s.id ? "active" : ""}`}
              onClick={() => setActiveStep(s.id)}
            >
              {s.short}
            </button>
          ))}
        </div>

        <div
          className="card"
          style={{
            background: "var(--surface-2)",
            border: "1px solid var(--border)",
            padding: "20px",
            gap: "14px"
          }}
        >
          <div className="row" style={{ gap: "10px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "rgba(255,255,255,0.06)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <StepIcon size={22} color={currentStep.color} />
            </div>
            <div>
              <span className="muted" style={{ fontSize: "0.78rem" }}>
                እርምጃ {currentStep.id} ከ {STEPS.length}
              </span>
              <h3 style={{ fontSize: "1.15rem" }}>{currentStep.title}</h3>
            </div>
          </div>

          <p style={{ color: "var(--text)", fontSize: "0.96rem", lineHeight: 1.6 }}>
            {currentStep.description}
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {currentStep.highlights.map((item) => (
              <div key={item} className="row" style={{ gap: "8px", fontSize: "0.9rem", color: "var(--muted)" }}>
                <CheckCircle2 size={16} color="#10b981" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="row-between" style={{ marginTop: "6px" }}>
            <Link to={currentStep.ctaTo} className="btn btn-primary btn-sm">
              {currentStep.ctaLabel} <ArrowRight size={15} />
            </Link>
            <div className="row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={activeStep <= 1}
                onClick={() => setActiveStep((p) => Math.max(1, p - 1))}
              >
                ቀዳሚ
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={activeStep >= STEPS.length}
                onClick={() => setActiveStep((p) => Math.min(STEPS.length, p + 1))}
              >
                ቀጣይ
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Security Guarantees */}
      <section className="card" style={{ padding: "22px", gap: "14px" }}>
        <h2 style={{ fontSize: "1.25rem", color: "var(--primary)", display: "flex", alignItems: "center", gap: "8px" }}>
          <Lock size={22} /> ለምን ለቡናን ማመን ይቻላል? (የታማኝነት ዋስትና)
        </h2>

        <div className="grid-2">
          <div className="card" style={{ background: "var(--surface-2)", padding: "16px" }}>
            <div className="row" style={{ fontWeight: 700, gap: "8px" }}>
              <ShieldCheck size={18} color="#10b981" /> በደረሰኝ (Screenshot) የተረጋገጠ ክፍያ
            </div>
            <p className="muted" style={{ fontSize: "0.9rem" }}>
              እያንዳንዱ የቴሌብር ወይም የባንክ ዝውውር በግብይት ቁጥር (Transaction ID) እና በፎቶ ተጣርቶ ብቻ ወደ ኪስ ቦርሳ ይገባል።
            </p>
          </div>

          <div className="card" style={{ background: "var(--surface-2)", padding: "16px" }}>
            <div className="row" style={{ fontWeight: 700, gap: "8px" }}>
              <CheckCircle2 size={18} color="#f59e0b" /> ፍትሃዊ እና ድርብ-አልባ ቁጥር
            </div>
            <p className="muted" style={{ fontSize: "0.9rem" }}>
              አሸናፊው የሚመረጠው በ Cryptographic Random (`crypto.randomInt`) ሲሆን አንድ ቁጥር በሁለት ሰው በፍጹም አይያዝም።
            </p>
          </div>
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section className="card" style={{ padding: "22px", gap: "12px" }}>
        <h2 style={{ fontSize: "1.25rem" }}>ተደጋጋሚ ጥያቄዎች (FAQ)</h2>
        {FAQS.map((faq, idx) => {
          const isOpen = openFaq === idx;
          return (
            <div
              key={faq.q}
              className="card"
              style={{ background: "var(--surface-2)", padding: "14px 16px", gap: "8px" }}
            >
              <button
                type="button"
                onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--text)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "100%",
                  textAlign: "left",
                  fontWeight: 700,
                  fontSize: "0.98rem",
                  cursor: "pointer",
                  gap: "10px"
                }}
              >
                <span>{faq.q}</span>
                {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
              {isOpen && (
                <p className="muted" style={{ fontSize: "0.92rem", lineHeight: 1.6 }}>
                  {faq.a}
                </p>
              )}
            </div>
          );
        })}

        <div style={{ marginTop: "8px", textAlign: "center" }}>
          <Link to="/" className="btn btn-primary" style={{ padding: "12px 24px" }}>
            <Ticket size={18} /> አሁን ክፍት መደቦችን ይመልከቱ
          </Link>
        </div>
      </section>
    </div>
  );
}
