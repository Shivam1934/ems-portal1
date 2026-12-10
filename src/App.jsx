import { useEffect, useState, useCallback } from "react";
import { useAuth } from "./context/AuthContext";
import { useApi } from "./hooks/useApi";
import Sidebar from "./components/sidebar";
import LoginPage       from "./pages/LoginPage";
import DashboardPage   from "./pages/DashboardPage";
import EmployeesPage   from "./pages/EmployeesPage";
import DepartmentsPage from "./pages/DepartmentsPage";
import AttendancePage  from "./pages/AttendancePage";
import ReportsPage     from "./pages/ReportsPage";
import SettingsPage    from "./pages/SettingsPage";
import { Menu } from "lucide-react";

const PAGES = {
  Dashboard:   DashboardPage,
  Employees:   EmployeesPage,
  Departments: DepartmentsPage,
  Attendance:  AttendancePage,
  Reports:     ReportsPage,
  Settings:    SettingsPage,
};

const ROLE_PAGES = {
  Admin:    ["Dashboard","Employees","Departments","Attendance","Reports","Settings"],
  HR:       ["Dashboard","Employees","Departments","Attendance","Reports"],
  Manager:  ["Dashboard","Employees","Attendance"],
  Employee: ["Dashboard","Attendance"],
};

const PAGE_TITLES = {
  Dashboard: "Dashboard", Employees: "Employees", Departments: "Departments",
  Attendance: "Attendance", Reports: "Reports", Settings: "Settings",
};

function todayStr() {
  return new Date().toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function initials(name = "") {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export default function App() {
  const { user, token, restoreUser } = useAuth();
  const request = useApi();
  const [restored, setRestored]         = useState(false);
  const [activePage, setActivePage]     = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen]   = useState(false);
  const [companyName, setCompanyName]   = useState("");
  const [searchQuery, setSearchQuery]   = useState("");

  useEffect(() => {
    restoreUser().finally(() => setRestored(true));
  }, [restoreUser]);

  // Load company name for sidebar
  const loadCompany = useCallback(async () => {
    if (!token) return;
    try {
      const json = await request("/api/settings");
      setCompanyName(json.data?.companyName || "");
    } catch {}
  }, [token, request]);

  useEffect(() => { loadCompany(); }, [loadCompany]);

  if (!restored) return null;
  if (!user || !token) return <LoginPage />;

  const allowedPages = ROLE_PAGES[user.role] || ["Dashboard"];
  const page = allowedPages.includes(activePage) ? activePage : allowedPages[0];
  const PageComponent = PAGES[page];

  const navigate = (p) => { setActivePage(p); setSidebarOpen(false); };

  return (
    <div className="app">
      <div className="app-shell">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activePage={page}
          allowedPages={allowedPages}
          onNavigate={navigate}
          companyName={companyName}
        />

        <div className="main-content">
          {/* ── Top bar ── */}
          <header className="top-bar">
            <div className="tb-left">
              <button
                type="button"
                className="menu-toggle"
                aria-label="Open navigation"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={20} />
              </button>
              <span className="tb-title">{PAGE_TITLES[page]}</span>
              <span className="tb-date">{todayStr()}</span>
            </div>
            <div className="tb-right">
              {page === "Employees" && (
                <input
                  type="search"
                  className="tb-search"
                  placeholder="Search employees…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search employees"
                />
              )}
              <div className="tb-avatar" title={user.name}>
                {initials(user.name)}
              </div>
            </div>
          </header>

          {/* ── Page ── */}
          <PageComponent
            onNavigate={navigate}
            searchQuery={page === "Employees" ? searchQuery : ""}
          />
        </div>
      </div>
    </div>
  );
}
