import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

export default function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Show banner after a short delay for smooth UX
    const timer = setTimeout(() => {
      setShowBanner(true);
    }, 1500);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      clearTimeout(timer);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
      setShowBanner(false);
    } else {
      alert("ለእርስዎ ብራውዘር አፕሊኬሽኑን ለመጫን፦ ከብራውዘርዎ ሜኑ (ከላይ በቀኝ ያሉትን ሦስት ነጥቦች ⠇) በመጫን 'Add to Home Screen' ወይም 'Install App' የሚለውን ይምረጡ!");
    }
  };

  if (!showBanner) return null;

  return (
    <div style={{
      position: "fixed",
      bottom: "24px",
      left: "24px",
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: "16px",
      padding: "16px",
      boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
      zIndex: 99999,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "16px",
      maxWidth: "380px",
      animation: "slideUp 0.3s ease"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{
          background: "linear-gradient(135deg, #054e3d 0%, #076d54 100%)",
          color: "white",
          width: "48px",
          height: "48px",
          borderRadius: "14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.5rem",
          boxShadow: "0 4px 12px rgba(5,78,61,0.3)",
          flexShrink: 0
        }}>
          ☕
        </div>
        <div>
          <strong style={{ fontSize: "0.95rem", display: "block", color: "var(--text)" }}>ለቡና (Lebuna) አፕ ይጫኑ!</strong>
          <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>ስልክ ላይ እንደ App ይሠራል — ፈጣን ጨዋታ!</span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
        <button
          type="button"
          onClick={handleInstallClick}
          style={{
            background: "#10b981",
            color: "white",
            border: "none",
            borderRadius: "10px",
            padding: "8px 14px",
            fontWeight: 600,
            fontSize: "0.85rem",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            boxShadow: "0 4px 12px rgba(16,185,129,0.3)"
          }}
        >
          <Download size={15} /> ጫን
        </button>
        <button
          type="button"
          onClick={() => setShowBanner(false)}
          style={{ background: "transparent", border: "none", color: "var(--muted)", cursor: "pointer", padding: "4px" }}
          title="ዝጋ"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
