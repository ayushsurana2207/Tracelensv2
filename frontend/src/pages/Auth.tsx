import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

export default function Auth() {
  const navigate = useNavigate();
  const location = useLocation();
  const isLogin = location.pathname === "/login";
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    
    if (isLogin) {
      if (!email || !password) {
        setError("Please enter email and password");
        return;
      }
      const username = email.split("@")[0] || "guest";
      localStorage.setItem(
        "user",
        JSON.stringify({ username, email })
      );
      navigate("/");
    } else {
      if (!username || !email || !password) {
        setError("Please fill all fields");
        return;
      }
      localStorage.setItem("user", JSON.stringify({ username, email }));
      navigate("/");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-panel border border-white/10 rounded-xl p-6 shadow-xl">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold">Tracelens</h1>
          <p className="text-slate-400 mt-1">Monitor your AI systems in real-time</p>
        </div>

        <div className="mb-6">
          <div className="text-white mb-2 font-semibold">Welcome</div>
          <div className="text-slate-400 text-sm">Sign in to your account or create a new one</div>
        </div>

        <div className="flex gap-2 mb-6 bg-white/5 rounded-lg p-1">
          <button
            onClick={() => navigate("/login")}
            className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
              isLogin
                ? "bg-blue-600 text-white border border-white/20"
                : "bg-transparent text-slate-400 hover:text-white"
            }`}
          >
            Login
          </button>
          <button
            onClick={() => navigate("/register")}
            className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
              !isLogin
                ? "bg-blue-600 text-white border border-white/20"
                : "bg-transparent text-slate-400 hover:text-white"
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="text-sm text-slate-300 mb-1 block">Username</label>
              <input
                type="text"
                placeholder="johndoe"
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          )}
          <div>
            <label className="text-sm text-slate-300 mb-1 block">Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm text-slate-300 mb-1 block">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button type="submit" className="btn btn-primary w-full">
            {isLogin ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}

