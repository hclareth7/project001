import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import NewRequestPage from "./pages/NewRequestPage";
import CasesPage from "./pages/CasesPage";
import SettingsPage from "./pages/SettingsPage";
import "./styles/global.css";

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<NewRequestPage />} />
            <Route path="/cases" element={<CasesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer style={{ textAlign: "center", padding: "12px", fontSize: "0.78rem", color: "var(--color-text-muted)", borderTop: "1px solid var(--color-border)" }}>
          SBR Synergy Portal &mdash; Powered by Models.corp &amp; Red Hat
        </footer>
      </div>
    </BrowserRouter>
  );
}
