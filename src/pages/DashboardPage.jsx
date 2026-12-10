import { useEffect, useState, useCallback } from "react";
import {
  PieChart, Pie, Cell, Tooltip as RTooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as BTooltip,
} from "recharts";
import { useFetch, useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";

/* ─── palette tokens (keep in sync with App.css) ─────────── */
const C = {
  present:   "#166534",
  late:      "#B45309",
  leave:     "#1D4ED8",
  notMarked: "#9CA3AF",
  absent:    "#B91C1C",
  border:    "#E5E7E3",
  bg:        "#F6F7F5",
  muted:     "#5B665F",
  accent:    "#166534",
};

const ATT_COLORS = {
  Present:    C.present,
  Late:       C.late,
  "On leave": C.leave,
  "Not marked": C.notMarked,
  Absent:     C.absent,
};

/* ─── helpers ─────────────────────────────────────────────── */
function greeting() {
  const h = new Date(Date.now() + 5.5 * 3600000).getUTCHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function todayLong() {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function relTime(iso) {
  const d = Date.now() - new Date(iso).getTime();
  const m = Math.floor(d / 60000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function fmtShort(d) {
  if (!d) return "";
  const dt = new Date(d);
  return `${String(dt.getDate()).padStart(2,"0")}/${String(dt.getMonth()+1).padStart(2,"0")}`;
}

function chipParts(d) {
  const dt = new Date(d);
  return {
    day: String(dt.getDate()).padStart(2, "0"),
    mon: dt.toLocaleString("en-IN", { month: "short" }),
  };
}

function leaveTypeBadge(type) {
  const map = {
    Casual: "badge-info", Sick: "badge-warn",
    Earned: "badge-success", Unpaid: "badge-neutral",
  };
  return map[type] || "badge-neutral";
}

function activityLabel(action) {
  return ({
    ATTENDANCE_MANUAL_EDIT: "Attendance corrected",
    LEAVE_APPROVED: "Leave approved",
    LEAVE_REJECTED: "Leave rejected",
  })[action] || action.replace(/_/g," ").toLowerCase();
}

function pct(n, total) {
  if (!total) return "0%";
  return `${Math.round((n / total) * 100)}%`;
}

/* ─── skeleton ─────────────────────────────────────────────── */
function Skel({ w="100%", h=16, style={} }) {
  return <div className="skel" style={{ width:w, height:h, borderRadius:4, ...style }} />;
}

/* ─── KPI card ─────────────────────────────────────────────── */
function KpiCard({ label, value, sub, onClick }) {
  return (
    <div
      className="db-kpi-card"
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === "Enter" && onClick() : undefined}
      aria-label={onClick ? `View ${label}` : undefined}
    >
      <div className="db-kpi-label">{label}</div>
      <div className="db-kpi-value">{value ?? "—"}</div>
      {sub && <div className="db-kpi-sub">{sub}</div>}
    </div>
  );
}

/* ─── Custom donut centre label ─────────────────────────────── */
function DonutCentre({ cx, cy, rate }) {
  return (
    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" aria-hidden="true">
      <tspan x={cx} dy="-0.3em" fontSize="18" fontWeight="600" fill={C.accent}>
        {rate !== null ? `${rate}%` : "—"}
      </tspan>
      <tspan x={cx} dy="1.4em" fontSize="11" fill={C.muted}>
        Present
      </tspan>
    </text>
  );
}

/* ─── 7-day bar data builder ─────────────────────────────────
   The backend doesn't yet expose this endpoint so we build it
   from last-7-days attendance records if provided, otherwise
   we show an empty state gracefully.
──────────────────────────────────────────────────────────────*/
function buildWeekData(sevenDay) {
  if (!sevenDay?.length) return null;
  return sevenDay.map((d) => ({
    day: d.label,
    Present: d.present,
    Absent:  d.absent,
  }));
}

/* ─── MAIN PAGE ─────────────────────────────────────────────── */
export default function DashboardPage({ onNavigate }) {
  const { user } = useAuth();
  const request  = useApi();
  const { data, loading, error, refresh } = useFetch("/api/dashboard");
  const [upTab, setUpTab]         = useState("Holidays");
  const [reviewing, setReviewing] = useState(null);

  useEffect(() => { refresh(); }, [refresh]);

  const reviewLeave = useCallback(async (id, status) => {
    setReviewing(id);
    try {
      await request(`/api/dashboard/leaves/${id}/review`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      refresh();
    } catch (e) { alert(e.message); }
    finally { setReviewing(null); }
  }, [request, refresh]);

  /* ── loading skeleton ──────────────────────────────────── */
  if (loading) {
    return (
      <div className="db-page">
        <div className="db-greeting-row" style={{ marginBottom: 24 }}>
          <Skel w={240} h={28} />
        </div>
        <div className="db-kpi-row">
          {[...Array(4)].map((_,i) => (
            <div key={i} className="db-kpi-card" style={{ cursor:"default" }}>
              <Skel w={80} h={12} style={{ marginBottom:12 }} />
              <Skel w={60} h={30} style={{ marginBottom:8 }} />
              <Skel w={100} h={11} />
            </div>
          ))}
        </div>
        <div className="db-row3">
          <div className="card"><div className="card-body" style={{ height:200 }}><Skel h={180} /></div></div>
          <div className="card"><div className="card-body" style={{ height:200 }}><Skel h={180} /></div></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="db-page">
        <p className="status-message error">
          {error} — <button className="db-card-link" onClick={refresh}>Retry</button>
        </p>
      </div>
    );
  }

  if (!data?.data) return null;
  const s = data.data;

  const firstName   = user?.name?.split(" ")[0] || "";
  const isSpecial   = s.isHoliday || s.isWeeklyOff;
  const activeTotal = s.activeEmployees || 1; // guard zero-divide

  /* donut data */
  const donutData = [
    { name: "Present",    value: s.present    || 0 },
    { name: "Late",       value: s.late       || 0 },
    { name: "On leave",   value: s.onLeave    || 0 },
    { name: "Not marked", value: s.notMarked  || 0 },
    { name: "Absent",     value: s.absent     || 0 },
  ].filter((d) => d.value > 0);

  /* 7-day bar data */
  const weekData = buildWeekData(s.sevenDay);

  /* upcoming tab data */
  const upcomingMap = {
    Holidays:     s.upcomingHolidays     || [],
    Birthdays:    s.upcomingBirthdays    || [],
    Anniversaries:s.upcomingAnniversaries|| [],
  };

  return (
    <div className="db-page">

      {/* ══ ROW 1 — Greeting ═══════════════════════════════════ */}
      <div className="db-greeting-row">
        <div>
          <h1 className="db-greeting-title">
            {greeting()}{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="db-greeting-date">{todayLong()}</p>
          {s.isHoliday   && <span className="db-greeting-badge">Holiday — {s.todayHolidayName}</span>}
          {s.isWeeklyOff && <span className="db-greeting-badge">Weekly off</span>}
        </div>
        <div className="db-actions">
          {onNavigate && (
            <>
              <button className="btn-secondary" onClick={() => onNavigate("Employees")}>Add Employee</button>
              <button className="btn-primary"   onClick={() => onNavigate("Attendance")}>Mark Attendance</button>
            </>
          )}
        </div>
      </div>

      {/* ══ ROW 2 — KPI cards ══════════════════════════════════ */}
      <div className="db-kpi-row">
        <KpiCard
          label="Total employees"
          value={s.totalEmployees}
          sub={`${s.inactiveEmployees} inactive`}
          onClick={onNavigate ? () => onNavigate("Employees") : null}
        />
        <KpiCard
          label="Active"
          value={s.activeEmployees}
          sub="currently employed"
          onClick={onNavigate ? () => onNavigate("Employees") : null}
        />
        <KpiCard
          label="Present today"
          value={isSpecial ? "—" : (s.present + s.late)}
          sub={isSpecial ? (s.isHoliday ? "Holiday" : "Weekly off") : `of ${s.activeEmployees} active`}
          onClick={onNavigate ? () => onNavigate("Attendance") : null}
        />
        <KpiCard
          label="On leave today"
          value={isSpecial ? "—" : s.onLeave}
          sub={isSpecial ? "" : (s.onLeave > 0 ? "approved leave" : "no approved leave")}
          onClick={onNavigate ? () => onNavigate("Attendance") : null}
        />
      </div>

      {/* ══ ROW 3 — Attendance card + Pending approvals ════════ */}
      <div className="db-row3">

        {/* Attendance card */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Today's attendance</h2>
          </div>

          {isSpecial ? (
            <div className="db-special-note">
              {s.isHoliday
                ? `Today is a company holiday${s.todayHolidayName ? ` — ${s.todayHolidayName}` : ""}.`
                : "Today is a weekly off. No attendance expected."}
            </div>
          ) : (
            <>
              {/* Donut + legend */}
              <div className="att-card-body">
                <div className="att-donut-wrap">
                  <ResponsiveContainer width={140} height={140}>
                    <PieChart aria-label={`Attendance breakdown: ${s.attendanceRate ?? 0}% present`}>
                      <Pie
                        data={donutData.length ? donutData : [{ name:"No data", value:1 }]}
                        cx="50%" cy="50%"
                        innerRadius={42} outerRadius={62}
                        dataKey="value"
                        strokeWidth={2}
                        stroke="#fff"
                        startAngle={90} endAngle={-270}
                      >
                        {donutData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={ATT_COLORS[entry.name] || C.notMarked}
                          />
                        ))}
                      </Pie>
                      <RTooltip
                        formatter={(val, name) => [`${val} (${pct(val, activeTotal)})`, name]}
                        contentStyle={{ fontSize:12, border:`1px solid ${C.border}`, borderRadius:6, boxShadow:"none" }}
                      />
                      <DonutCentre cx={70} cy={70} rate={s.attendanceRate} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Legend */}
                <div className="att-legend" role="list" aria-label="Attendance legend">
                  {[
                    { key:"Present",    val: s.present    },
                    { key:"Late",       val: s.late       },
                    { key:"On leave",   val: s.onLeave    },
                    { key:"Not marked", val: s.notMarked  },
                    { key:"Absent",     val: s.absent     },
                  ].map(({ key, val }) => (
                    <div key={key} className="att-legend-row" role="listitem">
                      <div className="att-legend-dot" style={{ background: ATT_COLORS[key] }} />
                      <span className="att-legend-label">{key}</span>
                      <span className="att-legend-count">{val ?? 0}</span>
                      <span className="att-legend-pct">{pct(val ?? 0, activeTotal)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 7-day bar chart */}
              {weekData ? (
                <div className="db-bar-chart">
                  <div className="db-bar-chart-title">Last 7 days</div>
                  <ResponsiveContainer width="100%" height={90}>
                    <BarChart data={weekData} barSize={10} barGap={2}
                      aria-label="Last 7 days attendance bar chart">
                      <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize:11, fill:C.muted }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <BTooltip
                        contentStyle={{ fontSize:12, border:`1px solid ${C.border}`, borderRadius:6, boxShadow:"none" }}
                        cursor={{ fill: "rgba(0,0,0,0.03)" }}
                      />
                      <Bar dataKey="Present" fill={C.present} radius={[2,2,0,0]} />
                      <Bar dataKey="Absent"  fill={C.absent}  radius={[2,2,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="db-bar-chart">
                  <div className="db-bar-chart-title">Last 7 days</div>
                  <p className="db-empty">Historical data loads after the first full day of attendance.</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Pending approvals */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Pending approvals</h2>
            <span style={{ fontSize:12, color: C.muted }}>{s.pendingLeaves} pending</span>
          </div>

          {!s.pendingLeaveList?.length ? (
            <div className="card-body">
              <p className="db-empty">No pending leave requests. All caught up.</p>
            </div>
          ) : (
            <>
              <div className="db-leave-list">
                {s.pendingLeaveList.map((l) => (
                  <div key={l._id} className="db-leave-row">
                    <div className="avatar">{(l.employee?.name||"?")[0].toUpperCase()}</div>
                    <div className="db-leave-info">
                      <div className="db-leave-name">{l.employee?.name}</div>
                      <div className="db-leave-meta">
                        <span className={`badge ${leaveTypeBadge(l.leaveType)}`}>{l.leaveType}</span>
                        {" "}{fmtShort(l.fromDate)}{l.fromDate!==l.toDate?` – ${fmtShort(l.toDate)}`:""} · {l.isHalfDay?"0.5":l.days}d
                      </div>
                    </div>
                    <div className="db-leave-btns">
                      <button
                        className="db-leave-approve"
                        disabled={reviewing === l._id}
                        onClick={() => reviewLeave(l._id, "Approved")}
                      >
                        Approve
                      </button>
                      <button
                        className="db-leave-reject"
                        disabled={reviewing === l._id}
                        onClick={() => reviewLeave(l._id, "Rejected")}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {onNavigate && (
                <div className="card-footer">
                  <button className="db-card-link" onClick={() => onNavigate("Attendance")}>
                    View all leave requests →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ══ ROW 4 — Headcount + Upcoming ═══════════════════════ */}
      <div className="db-row4">

        {/* Headcount by department */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Headcount by department</h2>
          </div>
          {!s.headcountByDept?.length ? (
            <div className="card-body"><p className="db-empty">No department data.</p></div>
          ) : (
            <div className="db-dept-rows">
              {s.headcountByDept.map((d) => {
                const max  = s.headcountByDept[0]?.count || 1;
                const fill = Math.round((d.count / max) * 100);
                return (
                  <div key={d.name} className="db-dept-row">
                    <div className="db-dept-name">{d.name}</div>
                    <div className="db-dept-track">
                      <div className="db-dept-fill" style={{ width: `${fill}%` }} />
                    </div>
                    <div className="db-dept-count">{d.count}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming */}
        <div className="card">
          <div className="card-header" style={{ paddingBottom:0 }}>
            <h2 className="card-title">Coming up — 30 days</h2>
          </div>
          <div className="db-upcoming-tabs" role="tablist">
            {["Holidays","Birthdays","Anniversaries"].map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={upTab === tab}
                className={`db-uptab ${upTab === tab ? "active" : ""}`}
                onClick={() => setUpTab(tab)}
              >
                {tab}
                <span style={{ marginLeft:4, fontSize:10, opacity:0.7 }}>
                  ({upcomingMap[tab].length})
                </span>
              </button>
            ))}
          </div>

          <div className="db-upcoming-list" role="tabpanel">
            {!upcomingMap[upTab].length ? (
              <p className="db-empty">Nothing coming up under {upTab.toLowerCase()}.</p>
            ) : (
              upcomingMap[upTab].map((item, i) => {
                const { day, mon } = chipParts(item.date);
                return (
                  <div key={item._id || item.empId || i} className="db-upcoming-row">
                    <div className="db-date-chip" aria-label={`${day} ${mon}`}>
                      <span className="db-date-chip-day">{day}</span>
                      <span className="db-date-chip-mon">{mon}</span>
                    </div>
                    <div>
                      <div className="db-upcoming-name">{item.name}</div>
                      {item.department && (
                        <div className="db-upcoming-dept">{item.department}</div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ══ ROW 5 — Recent activity ═════════════════════════════ */}
      <div className="db-row5">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent activity</h2>
          </div>
          {!s.recentActivity?.length ? (
            <div className="card-body"><p className="db-empty">No activity yet.</p></div>
          ) : (
            <div className="db-activity-list">
              {s.recentActivity.map((a) => (
                <div key={a._id} className="db-activity-row">
                  <div className="db-activity-dot" aria-hidden="true" />
                  <div className="db-activity-text">
                    <strong>{activityLabel(a.action)}</strong>
                    {a.performedBy?.name && <> · {a.performedBy.name}</>}
                  </div>
                  <div className="db-activity-meta">{relTime(a.createdAt)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
