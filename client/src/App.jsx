import { BrowserRouter, Routes, Route, NavLink, Navigate, Link } from "react-router-dom";
import { Home, Ticket, Wallet, Trophy, Shield, LogOut } from "lucide-react";
import { AuthProvider, useAuth } from "./app/AuthContext.jsx";
import HomePage from "./pages/HomePage.jsx";
import DrawDetailPage from "./pages/DrawDetailPage.jsx";
import WalletPage from "./pages/WalletPage.jsx";
import MyTicketsPage from "./pages/MyTicketsPage.jsx";
import ResultsPage from "./pages/ResultsPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import InstallPwaBanner from "./components/InstallPwaBanner.jsx";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container page">Loading...</div>;
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container page">Loading...</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand">
            <span className="brand-badge">ለቡና</span>
          </Link>

          <nav className="desktop-nav">
            <NavLink to="/" end className="nav-link">
              መደቦች
            </NavLink>
            <NavLink to="/results" className="nav-link">
              ውጤቶች
            </NavLink>
            <NavLink to="/about" className="nav-link">
              ስለ እኛ
            </NavLink>
            {user && (
              <>
                <NavLink to="/tickets" className="nav-link">
                  የእኔ ቲኬቶች
                </NavLink>
                <NavLink to="/wallet" className="nav-link">
                  የኪስ ቦርሳ
                </NavLink>
              </>
            )}
            {user?.role === "admin" && (
              <NavLink to="/admin" className="nav-link">
                አስተዳዳሪ
              </NavLink>
            )}
          </nav>

          <div className="row">
            {user ? (
              <>
                <Link to="/wallet" className="wallet-pill">
                  <Wallet size={15} /> {user.walletBalance} ብር
                </Link>
                <button type="button" className="btn btn-secondary btn-sm" onClick={logout} title="ውጣ">
                  <LogOut size={15} />
                </button>
              </>
            ) : (
              <Link to="/auth" className="btn btn-primary btn-sm">
                ግባ
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="container">{children}</main>
      <InstallPwaBanner />

      <nav className="bottom-nav">
        <NavLink to="/" end className="bottom-nav-item">
          <Home size={20} />
          <span>መደቦች</span>
        </NavLink>
        <NavLink to="/tickets" className="bottom-nav-item">
          <Ticket size={20} />
          <span>ቲኬቶች</span>
        </NavLink>
        <NavLink to="/wallet" className="bottom-nav-item">
          <Wallet size={20} />
          <span>የኪስ ቦርሳ</span>
        </NavLink>
        {user?.role === "admin" ? (
          <NavLink to="/admin" className="bottom-nav-item">
            <Shield size={20} />
            <span>አስተዳዳሪ</span>
          </NavLink>
        ) : (
          <NavLink to="/results" className="bottom-nav-item">
            <Trophy size={20} />
            <span>ውጤቶች</span>
          </NavLink>
        )}
      </nav>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/draws/:drawId" element={<DrawDetailPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/wallet"
              element={
                <ProtectedRoute>
                  <WalletPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tickets"
              element={
                <ProtectedRoute>
                  <MyTicketsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminPage />
                </AdminRoute>
              }
            />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
