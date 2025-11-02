import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Activity, Workflow, Bell, LogOut } from "lucide-react";

export default function Layout() {
  const navigate = useNavigate();
  const user = (() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  function handleSignOut() {
    localStorage.removeItem("user");
    navigate("/login");
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="bg-panel border-b border-white/5 px-6 py-4">
        <h1 className="text-xl font-semibold">Tracelens</h1>
      </header>

      <div className="flex flex-1">
        <aside className="bg-panel border-r border-white/5 w-64 flex flex-col">
          <nav className="flex flex-col gap-1 p-4 flex-1">
            <NavLink to="/" end className={({isActive}) => `sidebar-link ${isActive ? 'active':''}`}>
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </NavLink>
            <NavLink to="/llm-tracking" className={({isActive}) => `sidebar-link ${isActive ? 'active':''}`}>
              <Activity className="w-4 h-4" /> LLM Tracking
            </NavLink>
            <NavLink to="/agent-workflow" className={({isActive}) => `sidebar-link ${isActive ? 'active':''}`}>
              <Workflow className="w-4 h-4" /> Agent Workflow
            </NavLink>
            <NavLink to="/alerts" className={({isActive}) => `sidebar-link ${isActive ? 'active':''}`}>
              <Bell className="w-4 h-4" /> Alerts
            </NavLink>
          </nav>
          
          {/* Logout Section at Bottom */}
          {user && (
            <div className="p-4 border-t border-white/5 mt-auto">
              <div className="flex items-center gap-3 mb-2">
                <div className="flex-1">
                  <div className="text-sm font-medium text-white">{user.username || 'Guest'}</div>
                  <div className="text-xs text-slate-400">{user.email || 'guest@example.com'}</div>
                </div>
                <button 
                  onClick={handleSignOut}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5 text-slate-300 hover:text-white" />
                </button>
              </div>
            </div>
          )}
          {!user && (
            <div className="p-4 border-t border-white/5 mt-auto">
              <NavLink to="/login" className="btn btn-sm w-full text-center">Login</NavLink>
            </div>
          )}
        </aside>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
