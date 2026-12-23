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

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div style={{
      position: "fixed",
      bottom: "70px",
      left: "16px",
      right: "16px",
      maxWidth: "480px",
      margin: "0 auto",
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: "16px",
      padding: "16px",
      boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
      zIndex: 9999,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "12px"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{
          background: "var(--primary)",
          color: "white",
          width: "44px",
          height: "44px",
          borderRadius: "12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: "bold",
          fontSize: "1.2rem",
          flexShrink: 0
        }}>
          ☕
        </div>
        <div>
          <strong style={{ fontSize: "0.95rem", display: "block", color: "var(--text)" }}>ለቡና (Lebuna) መተግበሪያ</strong>
          <span style={{ fontSize: "0.82rem", color: "var(--muted)" }}>በስልክዎ መነሻ ገጽ (Home Screen) ላይ ይጫኑት!</span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <button
          type="button"
          onClick={handleInstallClick}
          className="btn btn-gold btn-sm"
          style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.85rem" }}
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
