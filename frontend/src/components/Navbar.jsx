import { NavLink } from "react-router-dom";

export default function Navbar() {
  return (
    <nav className="navbar">
      <div className="navbar__brand">
        <i className="fas fa-network-wired"></i>
        SBR Synergy Portal
      </div>
      <div className="navbar__nav">
        <NavLink to="/" end className={({ isActive }) => isActive ? "active" : ""}>
          <i className="fas fa-paper-plane"></i> New Request
        </NavLink>
        <NavLink to="/cases" className={({ isActive }) => isActive ? "active" : ""}>
          <i className="fas fa-list-ul"></i> Cases
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => isActive ? "active" : ""}>
          <i className="fas fa-sliders-h"></i> Settings
        </NavLink>
      </div>
    </nav>
  );
}
