import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

export default function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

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
      try {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setDeferredPrompt(null);
        }
        setShowBanner(false);
      } catch (err) {
        setShowGuide(true);
      }
    } else {
      setShowGuide(true);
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
      flexDirection: "column",
      gap: "12px",
      width: "360px",
      maxWidth: "calc(100vw - 48px)",
      animation: "slideUp 0.3s ease"
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
          <div style={{
            background: "linear-gradient(135deg, #054e3d 0%, #076d54 100%)",
            color: "white",
            width: "44px",
            height: "44px",
            borderRadius: "12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "1.4rem",
            boxShadow: "0 4px 12px rgba(5,78,61,0.3)",
            flexShrink: 0
          }}>
            ☕
          </div>
          <div style={{ minWidth: 0 }}>
            <strong style={{ fontSize: "0.9rem", display: "block", color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>ለቡና (Lebuna) አፕ</strong>
            <span style={{ fontSize: "0.78rem", color: "var(--muted)", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>ስልክ ላይ እንደ App ይሠራል!</span>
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
              padding: "8px 16px",
              fontWeight: 600,
              fontSize: "0.85rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              whiteSpace: "nowrap",
              boxShadow: "0 4px 12px rgba(16,185,129,0.3)",
              flexShrink: 0
            }}
          >
            <Download size={15} /> ጫን
          </button>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            style={{ background: "transparent", border: "none", color: "var(--muted)", cursor: "pointer", padding: "4px", flexShrink: 0 }}
            title="ዝጋ"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {showGuide && (
        <div style={{
          background: "var(--surface-2)",
          border: "1px solid var(--border)",
          borderRadius: "10px",
          padding: "10px",
          fontSize: "0.8rem",
          color: "var(--text)",
          lineHeight: "1.4"
        }}>
          💡 አፕሊኬሽኑን ለመጫን፦ ከብራውዘርዎ ሜኑ (ከላይ በቀኝ ያሉትን ሦስት ነጥቦች ⠇) በመጫን <strong>'Add to Home Screen'</strong> ወይም <strong>'Install App'</strong> የሚለውን ይምረጡ!
        </div>
      )}
    </div>
  );
}
