import {
  LayoutDashboard, Users, Building2,
  CalendarCheck, BarChart3, Settings, X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ALL_ITEMS = [
  { key: "Dashboard",   icon: LayoutDashboard },
  { key: "Employees",   icon: Users },
  { key: "Departments", icon: Building2 },
  { key: "Attendance",  icon: CalendarCheck },
  { key: "Reports",     icon: BarChart3 },
  { key: "Settings",    icon: Settings },
];

function initials(name = "") {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export default function Sidebar({ open, onClose, activePage, allowedPages, onNavigate, companyName }) {
  const { user, logout } = useAuth();
  const items = ALL_ITEMS.filter((i) => allowedPages.includes(i.key));

  return (
    <>
      {open && (
        <div className="sidebar-overlay" onClick={onClose} aria-hidden="true" />
      )}

      <aside className={`sidebar ${open ? "open" : ""}`}>
        {/* Mobile close */}
        <button type="button" className="sb-close" onClick={onClose} aria-label="Close navigation">
          <X size={15} />
        </button>

        {/* Brand */}
        <div className="sb-brand">
          <div className="sb-logo">EMS</div>
          <span className="sb-name">Intern Portal</span>
        </div>
        {companyName && (
          <div className="sb-company">{companyName}</div>
        )}

        {/* Nav */}
        <nav className="sb-nav" aria-label="Main navigation">
          {items.map(({ key, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`sb-btn ${activePage === key ? "active" : ""}`}
              onClick={() => { onNavigate(key); onClose(); }}
            >
              <Icon size={18} />
              {key}
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="sb-footer">
          <div className="sb-user">
            <div className="sb-avatar">{initials(user?.name)}</div>
            <div className="sb-user-info">
              <div className="sb-user-name">{user?.name || "User"}</div>
              <div className="sb-user-role">{user?.role}</div>
            </div>
          </div>
          <button className="sb-logout" onClick={logout}>Log out</button>
        </div>
      </aside>
    </>
  );
}
