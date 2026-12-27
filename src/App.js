import React, { useState, useEffect, useCallback } from "react";
import { Routes, Route, Link, useNavigate, Navigate, useLocation } from "react-router-dom";
import "./App.css";

const API_BASE =
  process.env.REACT_APP_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:3001"
    : "");

async function parseJsonResponse(res) {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      `API at ${API_BASE || window.location.origin} returned HTML instead of JSON. Start the backend with "npm run server" (node s.js) or set REACT_APP_API_URL to your backend URL.`
    );
  }
  return res.json();
}

// ==========================================
// 1. NAVBAR COMPONENT
// ==========================================
function Navbar({ token, user, onLogout }) {
  const isAdmin = user?.role === "admin";
  const location = useLocation();

  const isActive = (path) => (location.pathname === path ? "nav-item active-nav" : "nav-item");

  return (
    <header className="navbar">
      <div className="brand">
        <Link to="/" className="brand-link">
          <span className="brand-icon">🌱</span>
          <h3>HealthWise</h3>
          <span className="brand-tag">Personal Health</span>
        </Link>
      </div>

      <nav className="nav-links">
        {token ? (
          <>
            {isAdmin ? (
              <>
                <Link to="/admin/dashboard" className={isActive("/admin/dashboard")}>
                  Admin Console
                </Link>
                <Link to="/resources" className={isActive("/resources")}>
                  Resources
                </Link>
                <Link to="/community" className={isActive("/community")}>
                  Community
                </Link>
                <span className="user-badge admin-badge">
                  Admin: <strong>{user.username}</strong>
                </span>
              </>
            ) : (
              <>
                <Link to="/dashboard" className={isActive("/dashboard")}>
                  Dashboard
                </Link>
                <Link to="/goals" className={isActive("/goals")}>
                  Goals
                </Link>
                <Link to="/fitness" className={isActive("/fitness")}>
                  Fitness Tracker
                </Link>
                <Link to="/resources" className={isActive("/resources")}>
                  Resources
                </Link>
                <Link to="/community" className={isActive("/community")}>
                  Community
                </Link>
                <span className="user-badge member-badge">
                  Hi, <strong>{user.fullName || user.username}</strong>
                </span>
              </>
            )}
            <button onClick={onLogout} className="btn-logout">
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className={isActive("/login")}>
              User Login
            </Link>
            <Link to="/admin/login" className="nav-item nav-admin-btn">
              Admin Login
            </Link>
            <Link to="/register" className="nav-item nav-register-btn">
              Register
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

// ==========================================
// 2. USER LOGIN COMPONENT (/login)
// ==========================================
function UserLogin({ onLoginSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Invalid login credentials.");
      } else {
        onLoginSuccess(data.token, data.user);
        navigate(data.user.role === "admin" ? "/admin/dashboard" : "/dashboard");
      }
    } catch (err) {
      setError("Cannot connect to server. Ensure s.js is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <div className="auth-header">
          <span className="pill pill-user">Personal Health</span>
          <h2>User Login</h2>
          <p>Access your health profile, goals, and fitness log</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label>Username or Email</label>
            <input
              type="text"
              placeholder="e.g. johndoe"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-submit btn-user" disabled={loading}>
            {loading ? "Signing in..." : "Login to HealthWise"}
          </button>
        </form>

        <div className="auth-footer">
          <p>Don't have an account? <Link to="/register">Create Account</Link></p>
          <div className="switch-portal">
            <span>Platform Administrator?</span>
            <Link to="/admin/login" className="link-admin">Go to Admin Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 3. SEPARATE ADMIN LOGIN COMPONENT (/admin/login)
// ==========================================
function AdminLogin({ onLoginSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter administrator credentials.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Admin authentication failed.");
      } else {
        onLoginSuccess(data.token, data.user);
        navigate("/admin/dashboard");
      }
    } catch (err) {
      setError("Cannot connect to server. Ensure s.js is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box admin-auth-box">
        <div className="auth-header">
          <span className="pill pill-admin">Administrator Area</span>
          <h2>Admin Login</h2>
          <p>Restricted access for HealthWise management</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleAdminLogin}>
          <div className="input-group">
            <label>Admin Username / Email</label>
            <input
              type="text"
              placeholder="Enter admin username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>Admin Password</label>
            <input
              type="password"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-submit btn-admin" disabled={loading}>
            {loading ? "Verifying..." : "Sign in as Administrator"}
          </button>
        </form>

        <div className="auth-footer">
          <p>Regular user? <Link to="/login">Go to User Login</Link></p>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 4. USER REGISTRATION COMPONENT (/register)
// ==========================================
function Register() {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    fullName: "",
    age: "",
    gender: "Not specified",
    bloodGroup: "O+",
    height: "",
    weight: "",
    body: "Normal / Athletic",
    fitnessGoal: "",
    activityLevel: "Moderate"
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.username.trim() || !formData.password) {
      setError("Username and password are required.");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Registration failed.");
      } else {
        setSuccess("Account created successfully! Redirecting to login...");
        setTimeout(() => navigate("/login"), 1500);
      }
    } catch (err) {
      setError("Server connection failed. Ensure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box register-box">
        <div className="auth-header">
          <span className="pill pill-user">Start Your Journey</span>
          <h2>Create Personal Health Account</h2>
          <p>Set up your profile to track fitness, goals, and wellness</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleRegister}>
          <div className="form-row">
            <div className="input-group">
              <label>Username *</label>
              <input
                type="text"
                name="username"
                placeholder="Choose username"
                value={formData.username}
                onChange={handleChange}
                required
              />
            </div>

            <div className="input-group">
              <label>Email *</label>
              <input
                type="email"
                name="email"
                placeholder="name@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="input-group">
              <label>Password (min 6 chars) *</label>
              <input
                type="password"
                name="password"
                placeholder="Choose password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="input-group">
              <label>Full Name</label>
              <input
                type="text"
                name="fullName"
                placeholder="e.g. Alex Morgan"
                value={formData.fullName}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label>Age</label>
              <input
                type="number"
                name="age"
                placeholder="e.g. 26"
                value={formData.age}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label>Gender</label>
              <select name="gender" value={formData.gender} onChange={handleChange}>
                <option value="Not specified">Not specified</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="input-group">
              <label>Blood Group</label>
              <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange}>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>

            <div className="input-group">
              <label>Height</label>
              <input
                type="text"
                name="height"
                placeholder="e.g. 175 cm"
                value={formData.height}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label>Weight</label>
              <input
                type="text"
                name="weight"
                placeholder="e.g. 70 kg"
                value={formData.weight}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label>Body Type / Build</label>
              <input
                type="text"
                name="body"
                placeholder="e.g. Athletic, Lean, Medium"
                value={formData.body}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="input-group">
            <label>Personal Fitness Goal</label>
            <input
              type="text"
              name="fitnessGoal"
              placeholder="e.g. Exercise 4 days a week, run 5km, drink 3L water"
              value={formData.fitnessGoal}
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <label>Daily Activity Level</label>
            <select name="activityLevel" value={formData.activityLevel} onChange={handleChange}>
              <option value="Sedentary">Sedentary (Desk job, light movement)</option>
              <option value="Moderate">Moderate (Active 3-4 days a week)</option>
              <option value="Very Active">Very Active (Daily fitness & athletics)</option>
            </select>
          </div>

          <button type="submit" className="btn-submit btn-user" disabled={loading}>
            {loading ? "Creating Profile..." : "Complete Registration"}
          </button>
        </form>

        <div className="auth-footer">
          <p>Already have an account? <Link to="/login">Sign in here</Link></p>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 5. USER DASHBOARD & PROFILE MANAGEMENT
// ==========================================
function UserDashboard({ token, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/user/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) onLogout();
        throw new Error("Failed to load profile");
      }

      const data = await res.json();
      setProfile(data.user);
      setFormData({
        fullName: data.user.fullName || data.user.Name || "",
        email: data.user.email || "",
        age: data.user.age || "",
        gender: data.user.gender || "Not specified",
        bloodGroup: data.user.bloodGroup || "O+",
        height: data.user.height || data.user.Height || "",
        weight: data.user.weight || data.user.Weight || "",
        body: data.user.body || data.user.Body || "Normal / Active",
        fitnessGoal: data.user.fitnessGoal || "",
        activityLevel: data.user.activityLevel || "Moderate"
      });
    } catch (err) {
      setErrorMsg("Unable to retrieve health profile.");
    } finally {
      setLoading(false);
    }
  }, [token, onLogout]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/user/profile`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to update profile.");
      } else {
        setProfile(data.user);
        setStatusMsg("Your personal health details were updated successfully!");
        setIsEditing(false);
      }
    } catch (err) {
      setErrorMsg("Error saving details.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-state">Loading your personal health dashboard...</div>;
  }

  return (
    <div className="dashboard-container">
      <div className="dash-header">
        <div>
          <h2>My Health Dashboard</h2>
          <p>Track your health metrics, personal details, and fitness targets</p>
        </div>
        <button
          className={isEditing ? "btn-secondary" : "btn-action-primary"}
          onClick={() => {
            setIsEditing(!isEditing);
            setStatusMsg("");
            setErrorMsg("");
          }}
        >
          {isEditing ? "Cancel Edit" : "Edit My Details"}
        </button>
      </div>

      {statusMsg && <div className="alert alert-success">{statusMsg}</div>}
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

      {/* Daily Overview Stats */}
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-title">Blood Group</span>
          <span className="metric-val text-accent">{profile?.bloodGroup || "O+"}</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Height / Weight</span>
          <span className="metric-val">{profile?.height || "-"} / {profile?.weight || "-"}</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Activity Level</span>
          <span className="metric-val">{profile?.activityLevel || "Moderate"}</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Daily Steps Target</span>
          <span className="metric-val">10,000</span>
        </div>
      </div>

      {isEditing ? (
        <div className="details-panel edit-panel">
          <h3>Edit Personal Health Details</h3>
          <form onSubmit={handleSave}>
            <div className="form-row">
              <div className="input-group">
                <label>Full Name</label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="input-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="input-group">
                <label>Age</label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="input-group">
                <label>Gender</label>
                <select name="gender" value={formData.gender} onChange={handleInputChange}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Not specified">Not specified</option>
                </select>
              </div>

              <div className="input-group">
                <label>Blood Group</label>
                <select name="bloodGroup" value={formData.bloodGroup} onChange={handleInputChange}>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>

              <div className="input-group">
                <label>Height</label>
                <input
                  type="text"
                  name="height"
                  value={formData.height}
                  onChange={handleInputChange}
                />
              </div>

              <div className="input-group">
                <label>Weight</label>
                <input
                  type="text"
                  name="weight"
                  value={formData.weight}
                  onChange={handleInputChange}
                />
              </div>

              <div className="input-group">
                <label>Body Type / Build</label>
                <input
                  type="text"
                  name="body"
                  placeholder="e.g. Athletic, Lean, Medium"
                  value={formData.body}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="input-group">
              <label>Personal Fitness & Health Goal</label>
              <textarea
                name="fitnessGoal"
                rows="3"
                value={formData.fitnessGoal}
                onChange={handleInputChange}
              />
            </div>

            <div className="input-group">
              <label>Activity Level</label>
              <select name="activityLevel" value={formData.activityLevel} onChange={handleInputChange}>
                <option value="Sedentary">Sedentary</option>
                <option value="Moderate">Moderate</option>
                <option value="Very Active">Very Active</option>
              </select>
            </div>

            <div className="btn-group">
              <button type="submit" className="btn-action-primary" disabled={saving}>
                {saving ? "Saving..." : "Save My Details"}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setIsEditing(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="details-panel">
          <div className="panel-title-bar">
            <h3>Personal Information & Profile</h3>
            <span className="badge-user-type">Role: User Profile</span>
          </div>

          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Username</span>
              <span className="info-value">{profile?.username}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Full Name</span>
              <span className="info-value">{profile?.fullName || "-"}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Email</span>
              <span className="info-value">{profile?.email}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Age</span>
              <span className="info-value">{profile?.age ? `${profile.age} yrs` : "-"}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Gender</span>
              <span className="info-value">{profile?.gender || "Not specified"}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Blood Group</span>
              <span className="info-value">{profile?.bloodGroup || "-"}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Height</span>
              <span className="info-value">{profile?.height || "-"}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Weight</span>
              <span className="info-value">{profile?.weight || profile?.Weight || "-"}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Body Build</span>
              <span className="info-value">{profile?.body || profile?.Body || "Normal / Active"}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Activity Level</span>
              <span className="info-value">{profile?.activityLevel || "Moderate"}</span>
            </div>
          </div>

          <div className="goal-box">
            <h4>My Current Fitness Goal</h4>
            <p>{profile?.fitnessGoal || "No fitness goal set yet. Click 'Edit My Details' above to customize your targets!"}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 6. GOAL SETTING COMPONENT
// ==========================================
function GoalSetting({ token }) {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newGoal, setNewGoal] = useState({
    title: "",
    category: "Fitness",
    targetValue: 10,
    currentValue: 0,
    unit: "km",
    targetDate: "2026-12-31"
  });
  const [msg, setMsg] = useState("");

  const loadGoals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/goals`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setGoals(data.goals || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const handleAddGoal = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/goals`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(newGoal)
      });
      if (res.ok) {
        setMsg("New personalized health goal saved!");
        setShowAdd(false);
        setNewGoal({ title: "", category: "Fitness", targetValue: 10, currentValue: 0, unit: "km", targetDate: "2026-12-31" });
        loadGoals();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateProgress = async (id, currentValue, targetValue) => {
    const nextVal = Number((currentValue + 1).toFixed(1));
    const newStatus = nextVal >= targetValue ? "Completed" : "In Progress";
    try {
      await fetch(`${API_BASE}/api/goals/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ currentValue: nextVal, status: newStatus })
      });
      loadGoals();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteGoal = async (id) => {
    if (!window.confirm("Remove this goal?")) return;
    try {
      await fetch(`${API_BASE}/api/goals/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      loadGoals();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="dash-header">
        <div>
          <h2>Goal Setting</h2>
          <p>Set and track your personalized health and fitness targets</p>
        </div>
        <button className="btn-action-primary" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? "Close" : "+ Add New Goal"}
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {showAdd && (
        <div className="details-panel edit-panel" style={{ marginBottom: "24px" }}>
          <h3>Set a New Health / Fitness Goal</h3>
          <form onSubmit={handleAddGoal}>
            <div className="form-row">
              <div className="input-group">
                <label>Goal Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Weekly Cycling Distance"
                  value={newGoal.title}
                  onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label>Category</label>
                <select
                  value={newGoal.category}
                  onChange={(e) => setNewGoal({ ...newGoal, category: e.target.value })}
                >
                  <option value="Running">Running</option>
                  <option value="Cycling">Cycling</option>
                  <option value="Workout">Workout / Gym</option>
                  <option value="Hydration">Hydration</option>
                  <option value="Nutrition">Nutrition</option>
                  <option value="Mental Health">Mental Health / Sleep</option>
                </select>
              </div>

              <div className="input-group">
                <label>Target Value *</label>
                <input
                  type="number"
                  step="any"
                  value={newGoal.targetValue}
                  onChange={(e) => setNewGoal({ ...newGoal, targetValue: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="input-group">
                <label>Current Value</label>
                <input
                  type="number"
                  step="any"
                  value={newGoal.currentValue}
                  onChange={(e) => setNewGoal({ ...newGoal, currentValue: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Unit of Measure</label>
                <input
                  type="text"
                  placeholder="e.g. km, Liters, days, workouts"
                  value={newGoal.unit}
                  onChange={(e) => setNewGoal({ ...newGoal, unit: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label>Target Deadline</label>
                <input
                  type="date"
                  value={newGoal.targetDate}
                  onChange={(e) => setNewGoal({ ...newGoal, targetDate: e.target.value })}
                />
              </div>
            </div>

            <div className="btn-group">
              <button type="submit" className="btn-action-primary">Save Goal</button>
              <button type="button" className="btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="loading-state">Loading your personalized goals...</div>
      ) : goals.length === 0 ? (
        <div className="empty-state">
          <p>No goals set yet! Click <strong>"+ Add New Goal"</strong> to start tracking.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100)) || 0;
            return (
              <div key={g.id} className="goal-card">
                <div className="goal-card-top">
                  <span className="goal-category-tag">{g.category}</span>
                  <span className={`status-pill ${g.status === "Completed" ? "status-done" : "status-active"}`}>
                    {g.status}
                  </span>
                </div>
                <h4>{g.title}</h4>
                <div className="goal-numbers">
                  <strong>{g.currentValue}</strong> / {g.targetValue} {g.unit}
                  <span className="goal-pct">{pct}%</span>
                </div>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${pct}%` }}></div>
                </div>
                <div className="goal-card-bottom">
                  <small>Target: {g.targetDate}</small>
                  <div className="table-actions">
                    <button
                      className="btn-tbl btn-tbl-edit"
                      onClick={() => handleUpdateProgress(g.id, g.currentValue, g.targetValue)}
                    >
                      +1 {g.unit}
                    </button>
                    <button
                      className="btn-tbl btn-tbl-delete"
                      onClick={() => handleDeleteGoal(g.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 7. FITNESS TRACKER COMPONENT
// ==========================================
function FitnessTracker({ token }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showLogForm, setShowLogForm] = useState(false);
  const [newAct, setNewAct] = useState({
    activityType: "Running",
    title: "",
    duration: 30,
    distance: 3.5,
    calories: 220,
    date: new Date().toISOString().split("T")[0],
    notes: ""
  });
  const [statusMsg, setStatusMsg] = useState("");

  const loadActivities = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/fitness`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setActivities(data.activities || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const handleLogActivity = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/fitness`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(newAct)
      });
      if (res.ok) {
        setStatusMsg("Activity logged to your fitness tracker!");
        setShowLogForm(false);
        setNewAct({
          activityType: "Running",
          title: "",
          duration: 30,
          distance: 3.5,
          calories: 220,
          date: new Date().toISOString().split("T")[0],
          notes: ""
        });
        loadActivities();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteActivity = async (id) => {
    if (!window.confirm("Remove this logged activity?")) return;
    try {
      await fetch(`${API_BASE}/api/fitness/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      loadActivities();
    } catch (err) {
      console.error(err);
    }
  };

  const totalCalories = activities.reduce((acc, a) => acc + (a.calories || 0), 0);
  const totalMinutes = activities.reduce((acc, a) => acc + (a.duration || 0), 0);
  const totalKm = activities.reduce((acc, a) => acc + (a.distance || 0), 0).toFixed(1);

  return (
    <div className="dashboard-container">
      <div className="dash-header">
        <div>
          <h2>Fitness Tracking</h2>
          <p>Log and track your workouts, running, cycling, and fitness stats</p>
        </div>
        <button className="btn-action-primary" onClick={() => setShowLogForm(!showLogForm)}>
          {showLogForm ? "Close" : "+ Log Workout / Activity"}
        </button>
      </div>

      {statusMsg && <div className="alert alert-success">{statusMsg}</div>}

      {/* Summary KPI Cards */}
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-title">Activities Logged</span>
          <span className="metric-val">{activities.length} sessions</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Total Active Time</span>
          <span className="metric-val">{totalMinutes} mins</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Calories Burned</span>
          <span className="metric-val text-accent">{totalCalories} kcal</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Total Distance</span>
          <span className="metric-val">{totalKm} km</span>
        </div>
      </div>

      {showLogForm && (
        <div className="details-panel edit-panel" style={{ marginBottom: "24px" }}>
          <h3>Log New Fitness Activity</h3>
          <form onSubmit={handleLogActivity}>
            <div className="form-row">
              <div className="input-group">
                <label>Activity Type *</label>
                <select
                  value={newAct.activityType}
                  onChange={(e) => setNewAct({ ...newAct, activityType: e.target.value })}
                >
                  <option value="Running">🏃 Running</option>
                  <option value="Cycling">🚴 Cycling</option>
                  <option value="Workout">🏋️ Workout / Gym</option>
                  <option value="Walking">🚶 Walking</option>
                  <option value="Yoga">🧘 Yoga & Stretching</option>
                  <option value="Swimming">🏊 Swimming</option>
                </select>
              </div>

              <div className="input-group">
                <label>Session Title</label>
                <input
                  type="text"
                  placeholder="e.g. Morning 5K Pace"
                  value={newAct.title}
                  onChange={(e) => setNewAct({ ...newAct, title: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Date</label>
                <input
                  type="date"
                  value={newAct.date}
                  onChange={(e) => setNewAct({ ...newAct, date: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="input-group">
                <label>Duration (minutes) *</label>
                <input
                  type="number"
                  value={newAct.duration}
                  onChange={(e) => setNewAct({ ...newAct, duration: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label>Distance (km)</label>
                <input
                  type="number"
                  step="0.1"
                  value={newAct.distance}
                  onChange={(e) => setNewAct({ ...newAct, distance: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Calories Burned (kcal)</label>
                <input
                  type="number"
                  value={newAct.calories}
                  onChange={(e) => setNewAct({ ...newAct, calories: e.target.value })}
                />
              </div>
            </div>

            <div className="input-group">
              <label>Personal Workout Notes</label>
              <textarea
                rows="2"
                placeholder="How did you feel? Weather, pace, heart rate thoughts..."
                value={newAct.notes}
                onChange={(e) => setNewAct({ ...newAct, notes: e.target.value })}
              />
            </div>

            <div className="btn-group">
              <button type="submit" className="btn-action-primary">Log Activity</button>
              <button type="button" className="btn-secondary" onClick={() => setShowLogForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Activities Table */}
      {loading ? (
        <div className="loading-state">Loading your activity history...</div>
      ) : activities.length === 0 ? (
        <div className="empty-state">
          <p>No activities recorded yet. Click <strong>"+ Log Workout / Activity"</strong> above to record your first run or workout!</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Title</th>
                <th>Date</th>
                <th>Duration</th>
                <th>Distance</th>
                <th>Calories</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((a) => (
                <tr key={a.id}>
                  <td>
                    <span className="activity-badge">{a.activityType}</span>
                  </td>
                  <td><strong>{a.title}</strong></td>
                  <td>{a.date}</td>
                  <td>{a.duration} mins</td>
                  <td>{a.distance ? `${a.distance} km` : "-"}</td>
                  <td><span className="cal-text">{a.calories} kcal</span></td>
                  <td className="goal-col">{a.notes || "-"}</td>
                  <td>
                    <button
                      className="btn-tbl btn-tbl-delete"
                      onClick={() => handleDeleteActivity(a.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 8. RESOURCES COMPONENT
// ==========================================
function VideoPlayer({ url }) {
  if (!url) return null;
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    return (
      <div className="video-responsive">
        <iframe
          src={`https://www.youtube.com/embed/${ytMatch[1]}`}
          title="Resource Video"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?([0-9]+)/);
  if (vimeoMatch) {
    return (
      <div className="video-responsive">
        <iframe
          src={`https://player.vimeo.com/video/${vimeoMatch[1]}`}
          title="Resource Video"
          frameBorder="0"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <div className="video-responsive">
      <video controls src={url} style={{ width: "100%", height: "100%", objectFit: "contain" }}>
        Your browser does not support HTML5 video.
      </video>
    </div>
  );
}

function HealthResources({ token, user }) {
  const [resources, setResources] = useState([]);
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [selectedRes, setSelectedRes] = useState(null);

  const loadResources = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/resources?category=${category}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setResources(data.resources || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token, category]);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  return (
    <div className="dashboard-container">
      <div className="dash-header">
        <div>
          <h2>Health & Wellness Resources</h2>
          <p>Articles, guides, and tips on Nutrition, Fitness, and Mental Health</p>
        </div>
        {user?.role === "admin" && (
          <Link to="/admin/dashboard" state={{ tab: "resources" }} className="btn-action-primary">
            + Manage Resources
          </Link>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="filter-pills">
        {["All", "Nutrition", "Fitness", "Mental Health"].map((cat) => (
          <button
            key={cat}
            className={`filter-pill ${category === cat ? "active-pill" : ""}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-state">Loading health resources...</div>
      ) : (
        <div className="cards-grid">
          {resources.map((r) => (
            <div key={r.id} className="resource-card">
              {r.imageUrl && (
                <div className="res-card-media">
                  <img src={r.imageUrl} alt={r.title} />
                  {r.videoUrl && <span className="res-video-overlay">▶ Video</span>}
                </div>
              )}
              <div className="res-card-top">
                <div>
                  <span className={`res-cat-tag cat-${(r.category || "").toLowerCase().replace(/\s+/g, "")}`}>
                    {r.category}
                  </span>
                  {r.videoUrl && !r.imageUrl && (
                    <span className="res-video-tag">▶ Video Guide</span>
                  )}
                </div>
                <span className="res-read-time">{r.readTime || "3 min read"}</span>
              </div>
              <h4>{r.title}</h4>
              <p className="res-summary">{r.summary}</p>
              <button className="btn-read-more" onClick={() => setSelectedRes(r)}>
                {r.videoUrl ? "Watch Video & Read Guide →" : "Read Guide & Tips →"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Reader Modal */}
      {selectedRes && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "680px" }}>
            <div className="modal-header">
              <div>
                <span className="pill pill-user">{selectedRes.category}</span>
                <h3 style={{ marginTop: "6px" }}>{selectedRes.title}</h3>
              </div>
              <button className="btn-close" onClick={() => setSelectedRes(null)}>×</button>
            </div>
            <div className="res-modal-body">
              {/* Video Player */}
              {selectedRes.videoUrl && (
                <div className="res-modal-media">
                  <VideoPlayer url={selectedRes.videoUrl} />
                </div>
              )}

              {/* Main Image */}
              {selectedRes.imageUrl && !selectedRes.videoUrl && (
                <div className="res-modal-media">
                  <img src={selectedRes.imageUrl} alt={selectedRes.title} className="res-modal-img" />
                </div>
              )}

              {selectedRes.imageUrl && selectedRes.videoUrl && (
                <div className="res-modal-media" style={{ marginBottom: "12px" }}>
                  <img src={selectedRes.imageUrl} alt={selectedRes.title} className="res-modal-img" style={{ maxHeight: "180px" }} />
                </div>
              )}

              <p className="res-full-content">{selectedRes.content}</p>

              {selectedRes.tips && selectedRes.tips.length > 0 && (
                <div className="res-tips-box">
                  <h4>Key Takeaways & Actionable Tips:</h4>
                  <ul>
                    {selectedRes.tips.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="btn-group">
              <button className="btn-action-primary" onClick={() => setSelectedRes(null)}>
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 9. SOCIAL COMMUNITY COMPONENT
// ==========================================
function SocialCommunity({ token, user }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [activityTag, setActivityTag] = useState("Running");
  const [commentInputs, setCommentInputs] = useState({});

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/community`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setPosts(data.posts || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/api/community`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ content, activityTag })
      });
      if (res.ok) {
        setContent("");
        loadFeed();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLike = async (postId) => {
    try {
      await fetch(`${API_BASE}/api/community/${postId}/like`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      loadFeed();
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async (postId) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    try {
      await fetch(`${API_BASE}/api/community/${postId}/comment`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ text })
      });
      setCommentInputs({ ...commentInputs, [postId]: "" });
      loadFeed();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="dash-header">
        <div>
          <h2>HealthWise Community</h2>
          <p>Connect with other members, share achievements, and stay motivated</p>
        </div>
      </div>

      {/* Post Creator Box */}
      <div className="post-creator-card">
        <h4>Share a Fitness Win or Health Update</h4>
        <form onSubmit={handleCreatePost}>
          <textarea
            rows="3"
            placeholder="What fitness or health goal did you work on today? Share tips or cheer on others!"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />
          <div className="post-creator-bottom">
            <div className="tag-selector">
              <span>Tag: </span>
              <select
                value={activityTag}
                onChange={(e) => setActivityTag(e.target.value)}
              >
                <option value="Running">🏃 Running</option>
                <option value="Cycling">🚴 Cycling</option>
                <option value="Workout">🏋️ Workout</option>
                <option value="Nutrition">🥗 Nutrition</option>
                <option value="Wellness">🌱 General Wellness</option>
              </select>
            </div>
            <button type="submit" className="btn-action-primary">
              Post to Community
            </button>
          </div>
        </form>
      </div>

      {/* Community Feed */}
      {loading ? (
        <div className="loading-state">Loading community feed...</div>
      ) : posts.length === 0 ? (
        <div className="empty-state">No posts yet. Be the first to share your health journey!</div>
      ) : (
        <div className="feed-list">
          {posts.map((p) => {
            const hasLiked = (p.likes || []).includes(user?.userId || user?.id);
            return (
              <div key={p.id} className="feed-post-card">
                <div className="post-header">
                  <div className="post-author-info">
                    <span className="post-avatar">
                      {p.authorName ? p.authorName.charAt(0).toUpperCase() : "U"}
                    </span>
                    <div>
                      <strong>{p.authorName}</strong>
                      <span className="post-date">
                        {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "Today"}
                      </span>
                    </div>
                  </div>
                  <span className="activity-badge">{p.activityTag}</span>
                </div>

                <p className="post-body">{p.content}</p>

                <div className="post-actions">
                  <button
                    className={`btn-like ${hasLiked ? "liked" : ""}`}
                    onClick={() => handleLike(p.id)}
                  >
                    ❤️ {p.likes ? p.likes.length : 0} Cheers
                  </button>
                  <span className="comment-count">
                    💬 {p.comments ? p.comments.length : 0} Comments
                  </span>
                </div>

                {/* Comments Section */}
                <div className="comments-section">
                  {p.comments && p.comments.map((c, idx) => (
                    <div key={idx} className="comment-bubble">
                      <strong>{c.authorName}: </strong>
                      <span>{c.text}</span>
                    </div>
                  ))}

                  <div className="comment-input-row">
                    <input
                      type="text"
                      placeholder="Write an encouraging comment..."
                      value={commentInputs[p.id] || ""}
                      onChange={(e) => setCommentInputs({ ...commentInputs, [p.id]: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleComment(p.id);
                      }}
                    />
                    <button
                      className="btn-comment"
                      onClick={() => handleComment(p.id)}
                    >
                      Reply
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 10. ADMIN DASHBOARD
// ==========================================
function AdminDashboard({ token, onLogout }) {
  const location = useLocation();
  const [adminTab, setAdminTab] = useState(location.state?.tab || "users");
  const [users, setUsers] = useState([]);
  const [resources, setResources] = useState([]);
  const [stats, setStats] = useState({ totalUsers: 0, totalAdmins: 0, totalMembers: 0, totalGoals: 0, totalActivities: 0, totalPosts: 0, totalResources: 0 });
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  // Resource Management States
  const [showAddRes, setShowAddRes] = useState(false);
  const [previewRes, setPreviewRes] = useState(null);
  const [resForm, setResForm] = useState({
    title: "",
    category: "Nutrition",
    type: "Article",
    readTime: "4 min read",
    imageUrl: "",
    videoUrl: "",
    summary: "",
    content: "",
    tips: ""
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrMsg("");
    try {
      const [uRes, sRes, rRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/users`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/admin/stats`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/resources?category=All`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (!uRes.ok || !sRes.ok) {
        if (uRes.status === 401 || uRes.status === 403 || sRes.status === 401 || sRes.status === 403) {
          onLogout();
          throw new Error("Your session expired. Please log in again.");
        }
        const errBody = await (uRes.ok ? sRes : uRes).json().catch(() => ({}));
        throw new Error(errBody.message || "Unable to load platform records.");
      }

      const uData = await parseJsonResponse(uRes);
      const sData = await parseJsonResponse(sRes);
      const rData = await parseJsonResponse(rRes).catch(() => ({ resources: [] }));
      setUsers(uData.users || []);
      setStats(sData.stats || {});
      setResources(rData.resources || []);
    } catch (err) {
      setErrMsg(
        err.message === "Failed to fetch"
          ? "Cannot reach backend server. Ensure the server is running and API URL is configured."
          : err.message || "Unable to load platform records."
      );
    } finally {
      setLoading(false);
    }
  }, [token, onLogout]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (id, uname) => {
    if (!window.confirm(`Delete account for user "${uname}"?`)) return;
    setMsg("");
    setErrMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/admin/users/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        setErrMsg(data.message || "Failed to delete user.");
      } else {
        setMsg(`User "${uname}" removed successfully.`);
        loadData();
      }
    } catch (err) {
      setErrMsg("Server error during deletion.");
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErrMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/admin/users/${editingUser.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(editingUser)
      });
      const data = await res.json();
      if (!res.ok) {
        setErrMsg(data.message || "Failed to update user.");
      } else {
        setMsg(`Details for ${editingUser.username} updated.`);
        setEditingUser(null);
        loadData();
      }
    } catch (err) {
      setErrMsg("Server error updating user.");
    }
  };

  const handleAddResource = async (e) => {
    e.preventDefault();
    setMsg("");
    setErrMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/admin/resources`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(resForm)
      });
      const data = await res.json();
      if (!res.ok) {
        setErrMsg(data.message || "Failed to publish resource.");
      } else {
        setMsg(`Resource "${resForm.title}" published successfully!`);
        setShowAddRes(false);
        setResForm({
          title: "",
          category: "Nutrition",
          type: "Article",
          readTime: "4 min read",
          imageUrl: "",
          videoUrl: "",
          summary: "",
          content: "",
          tips: ""
        });
        loadData();
      }
    } catch (err) {
      setErrMsg("Server error creating resource.");
    }
  };

  const handleDeleteResource = async (id, title) => {
    if (!window.confirm(`Are you sure you want to remove resource "${title}"?`)) return;
    setMsg("");
    setErrMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/admin/resources/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        setErrMsg(data.message || "Failed to remove resource.");
      } else {
        setMsg(`Resource "${title}" removed successfully.`);
        loadData();
      }
    } catch (err) {
      setErrMsg("Server error deleting resource.");
    }
  };

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    return (
      u.username?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.fullName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="dashboard-container admin-dash">
      <div className="dash-header">
        <div>
          <h2>HealthWise Admin Console</h2>
          <p>Administer user profiles, health goals, and platform activity</p>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {errMsg && <div className="alert alert-error">{errMsg}</div>}

      {/* Platform Statistics */}
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-title">Total Users</span>
          <span className="metric-val">{stats.totalUsers || 0}</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Active Goals</span>
          <span className="metric-val text-accent">{stats.totalGoals || 0}</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Fitness Activities</span>
          <span className="metric-val">{stats.totalActivities || 0}</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Health Resources</span>
          <span className="metric-val text-accent">{stats.totalResources || resources.length}</span>
        </div>
      </div>

      {/* Admin Tab Switcher */}
      <div className="admin-tabs">
        <button
          className={`admin-tab-btn ${adminTab === "users" ? "active" : ""}`}
          onClick={() => setAdminTab("users")}
        >
          User Accounts ({users.length})
        </button>
        <button
          className={`admin-tab-btn ${adminTab === "resources" ? "active" : ""}`}
          onClick={() => setAdminTab("resources")}
        >
          Health Resources ({resources.length})
        </button>
      </div>

      {/* TAB 1: USERS */}
      {adminTab === "users" && (
        <div>
          <div className="search-bar">
            <input
              type="text"
              placeholder="Search by username, full name, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="loading-state">Loading user records...</div>
          ) : (
            <div className="table-responsive">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Age</th>
                    <th>Height / Weight</th>
                    <th>Goal</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: "center", padding: "24px" }}>
                        No matching users found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((u) => (
                      <tr key={u.id}>
                        <td><strong>{u.username}</strong></td>
                        <td>{u.fullName || "-"}</td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`role-tag ${u.role === "admin" ? "tag-admin" : "tag-user"}`}>
                            {u.role}
                          </span>
                        </td>
                        <td>{u.age || "-"}</td>
                        <td>{u.height || "-"} / {u.weight || "-"}</td>
                        <td className="goal-col">{u.fitnessGoal || "-"}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              className="btn-tbl btn-tbl-edit"
                              onClick={() => setEditingUser({ ...u })}
                            >
                              Edit
                            </button>
                            {u.role !== "admin" && (
                              <button
                                className="btn-tbl btn-tbl-delete"
                                onClick={() => handleDelete(u.id, u.username)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: HEALTH RESOURCES WITH ADD & REMOVE BUTTONS (IMAGE & VIDEO) */}
      {adminTab === "resources" && (
        <div>
          <div className="admin-tab-header">
            <div>
              <h3>Health & Wellness Resources</h3>
              <p style={{ margin: "2px 0 0 0", color: "#64748b", fontSize: "0.85rem" }}>
                Add, manage, or remove articles, workout videos, and health guides directly on the platform.
              </p>
            </div>
            <button
              className="btn-action-primary"
              onClick={() => setShowAddRes(!showAddRes)}
            >
              {showAddRes ? "Close Form" : "+ Add Resource"}
            </button>
          </div>

          {/* Add Resource Form Modal / Panel */}
          {showAddRes && (
            <div className="details-panel edit-panel" style={{ marginBottom: "22px" }}>
              <h3>+ Add New Health Resource</h3>
              <p style={{ color: "#64748b", fontSize: "0.85rem", marginTop: "-6px", marginBottom: "14px" }}>
                Include images and video embeds (YouTube / Vimeo / direct video) to enhance user learning.
              </p>
              <form onSubmit={handleAddResource}>
                <div className="form-row">
                  <div className="input-group">
                    <label>Resource Title *</label>
                    <input
                      type="text"
                      placeholder="e.g. 15-Minute Daily Core Workout"
                      value={resForm.title}
                      onChange={(e) => setResForm({ ...resForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label>Category</label>
                    <select
                      value={resForm.category}
                      onChange={(e) => setResForm({ ...resForm, category: e.target.value })}
                    >
                      <option value="Nutrition">Nutrition</option>
                      <option value="Fitness">Fitness</option>
                      <option value="Mental Health">Mental Health</option>
                      <option value="General Health">General Health</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label>Resource Type</label>
                    <select
                      value={resForm.type}
                      onChange={(e) => setResForm({ ...resForm, type: e.target.value })}
                    >
                      <option value="Article">Article</option>
                      <option value="Video">Video</option>
                      <option value="Guide">Guide</option>
                      <option value="Tip">Tip</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label>Read / Watch Time</label>
                    <input
                      type="text"
                      placeholder="e.g. 5 min read or 8 min video"
                      value={resForm.readTime}
                      onChange={(e) => setResForm({ ...resForm, readTime: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="input-group">
                    <label>Image URL (Optional)</label>
                    <input
                      type="url"
                      placeholder="e.g. https://images.unsplash.com/photo-..."
                      value={resForm.imageUrl}
                      onChange={(e) => setResForm({ ...resForm, imageUrl: e.target.value })}
                    />
                    {resForm.imageUrl && (
                      <div className="media-preview-box">
                        <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block", marginBottom: "4px" }}>Image Preview:</span>
                        <img
                          src={resForm.imageUrl}
                          alt="Preview"
                          style={{ maxHeight: "120px", borderRadius: "6px", maxWidth: "100%", objectFit: "cover" }}
                          onError={(e) => { e.target.style.display = "none"; }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="input-group">
                    <label>Video URL (YouTube / Vimeo / MP4)</label>
                    <input
                      type="url"
                      placeholder="e.g. https://www.youtube.com/watch?v=..."
                      value={resForm.videoUrl}
                      onChange={(e) => setResForm({ ...resForm, videoUrl: e.target.value })}
                    />
                    {resForm.videoUrl && (
                      <div className="media-preview-box" style={{ maxWidth: "260px" }}>
                        <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block", marginBottom: "4px" }}>Video Preview:</span>
                        <VideoPlayer url={resForm.videoUrl} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="input-group">
                  <label>Short Summary</label>
                  <input
                    type="text"
                    placeholder="Brief 1-2 sentence overview shown on the card"
                    value={resForm.summary}
                    onChange={(e) => setResForm({ ...resForm, summary: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label>Full Content / Description *</label>
                  <textarea
                    rows="4"
                    placeholder="Provide full article text, workout details, or video breakdown..."
                    value={resForm.content}
                    onChange={(e) => setResForm({ ...resForm, content: e.target.value })}
                    required={!resForm.videoUrl}
                  />
                </div>

                <div className="input-group">
                  <label>Actionable Takeaways / Tips (one per line)</label>
                  <textarea
                    rows="3"
                    placeholder="Keep core engaged&#10;Drink 500ml water after exercise&#10;Rest 30 seconds between sets"
                    value={resForm.tips}
                    onChange={(e) => setResForm({ ...resForm, tips: e.target.value })}
                  />
                </div>

                <div className="btn-group">
                  <button type="submit" className="btn-action-primary">
                    Publish Resource
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => setShowAddRes(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Resources Table with Add/Remove button */}
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Media</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Read/Watch Time</th>
                  <th>Media Included</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {resources.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center", padding: "24px" }}>
                      No resources available. Click "+ Add Resource" above to add one.
                    </td>
                  </tr>
                ) : (
                  resources.map((r) => (
                    <tr key={r.id}>
                      <td>
                        {r.imageUrl ? (
                          <img src={r.imageUrl} alt={r.title} className="table-thumb" />
                        ) : r.videoUrl ? (
                          <span className="media-badge media-badge-video">▶ Video</span>
                        ) : (
                          <span className="media-badge media-badge-text">📄 Text</span>
                        )}
                      </td>
                      <td><strong>{r.title}</strong></td>
                      <td>
                        <span className={`res-cat-tag cat-${(r.category || "").toLowerCase().replace(/\s+/g, "")}`}>
                          {r.category}
                        </span>
                      </td>
                      <td>{r.type}</td>
                      <td>{r.readTime || "-"}</td>
                      <td>
                        {r.videoUrl && r.imageUrl ? (
                          <span className="media-badge media-badge-video">Video + Image</span>
                        ) : r.videoUrl ? (
                          <span className="media-badge media-badge-video">Video</span>
                        ) : r.imageUrl ? (
                          <span className="media-badge media-badge-img">Image</span>
                        ) : (
                          <span className="media-badge media-badge-text">Text</span>
                        )}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="btn-tbl btn-tbl-edit"
                            onClick={() => setPreviewRes(r)}
                          >
                            Preview
                          </button>
                          <button
                            className="btn-tbl btn-tbl-delete"
                            onClick={() => handleDeleteResource(r.id, r.title)}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit User Details Modal */}
      {editingUser && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <h3>Edit User: {editingUser.username}</h3>
              <button className="btn-close" onClick={() => setEditingUser(null)}>×</button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="form-row">
                <div className="input-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={editingUser.fullName || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={editingUser.email || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                    required
                  />
                </div>

                <div className="input-group">
                  <label>Role</label>
                  <input
                    type="text"
                    value={editingUser.role}
                    disabled
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="input-group">
                  <label>Age</label>
                  <input
                    type="number"
                    value={editingUser.age || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, age: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label>Blood Group</label>
                  <select
                    value={editingUser.bloodGroup || "O+"}
                    onChange={(e) => setEditingUser({ ...editingUser, bloodGroup: e.target.value })}
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div className="input-group">
                  <label>Height</label>
                  <input
                    type="text"
                    value={editingUser.height || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, height: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label>Weight</label>
                  <input
                    type="text"
                    value={editingUser.weight || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, weight: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label>Body Type / Build</label>
                  <input
                    type="text"
                    value={editingUser.Body || editingUser.body || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, body: e.target.value, Body: e.target.value })}
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Fitness & Health Goal</label>
                <textarea
                  rows="2"
                  value={editingUser.fitnessGoal || ""}
                  onChange={(e) => setEditingUser({ ...editingUser, fitnessGoal: e.target.value })}
                />
              </div>

              <div className="btn-group">
                <button type="submit" className="btn-action-primary">Save Changes</button>
                <button type="button" className="btn-secondary" onClick={() => setEditingUser(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Resource Modal with Image & Video */}
      {previewRes && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "680px" }}>
            <div className="modal-header">
              <div>
                <span className="pill pill-user">{previewRes.category}</span>
                <h3 style={{ marginTop: "6px" }}>{previewRes.title}</h3>
              </div>
              <button className="btn-close" onClick={() => setPreviewRes(null)}>×</button>
            </div>
            <div className="res-modal-body">
              {/* Video Player */}
              {previewRes.videoUrl && (
                <div className="res-modal-media">
                  <VideoPlayer url={previewRes.videoUrl} />
                </div>
              )}

              {/* Main Image */}
              {previewRes.imageUrl && !previewRes.videoUrl && (
                <div className="res-modal-media">
                  <img src={previewRes.imageUrl} alt={previewRes.title} className="res-modal-img" />
                </div>
              )}

              {previewRes.imageUrl && previewRes.videoUrl && (
                <div className="res-modal-media" style={{ marginBottom: "12px" }}>
                  <img src={previewRes.imageUrl} alt={previewRes.title} className="res-modal-img" style={{ maxHeight: "180px" }} />
                </div>
              )}

              <p className="res-full-content">{previewRes.content}</p>

              {previewRes.tips && previewRes.tips.length > 0 && (
                <div className="res-tips-box">
                  <h4>Key Takeaways & Actionable Tips:</h4>
                  <ul>
                    {previewRes.tips.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="btn-group">
              <button className="btn-action-primary" onClick={() => setPreviewRes(null)}>
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 11. MAIN APP ROUTING COMPONENT
// ==========================================
function App() {
  const [token, setToken] = useState(() => localStorage.getItem("healthwise_token") || "");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("healthwise_user");
    return saved ? JSON.parse(saved) : null;
  });

  const handleLoginSuccess = (newToken, newUserObj) => {
    setToken(newToken);
    setUser(newUserObj);
    localStorage.setItem("healthwise_token", newToken);
    localStorage.setItem("healthwise_user", JSON.stringify(newUserObj));
  };

  const handleLogout = useCallback(() => {
    setToken("");
    setUser(null);
    localStorage.removeItem("healthwise_token");
    localStorage.removeItem("healthwise_user");
  }, []);

  const isAdmin = user?.role === "admin";

  return (
    <div className="app-layout">
      <Navbar token={token} user={user} onLogout={handleLogout} />

      <main className="content-area">
        <Routes>
          {/* Public Authentication Routes */}
          <Route
            path="/login"
            element={
              token ? (
                <Navigate to={isAdmin ? "/admin/dashboard" : "/dashboard"} replace />
              ) : (
                <UserLogin onLoginSuccess={handleLoginSuccess} />
              )
            }
          />
          <Route
            path="/admin/login"
            element={
              token && isAdmin ? (
                <Navigate to="/admin/dashboard" replace />
              ) : (
                <AdminLogin onLoginSuccess={handleLoginSuccess} />
              )
            }
          />
          <Route
            path="/register"
            element={
              token ? (
                <Navigate to={isAdmin ? "/admin/dashboard" : "/dashboard"} replace />
              ) : (
                <Register />
              )
            }
          />

          {/* User Protected Routes */}
          <Route
            path="/dashboard"
            element={
              token ? (
                <UserDashboard token={token} onLogout={handleLogout} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/goals"
            element={
              token ? (
                <GoalSetting token={token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/fitness"
            element={
              token ? (
                <FitnessTracker token={token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/resources"
            element={
              token ? (
                <HealthResources token={token} user={user} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/community"
            element={
              token ? (
                <SocialCommunity token={token} user={user} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          {/* Admin Protected Route */}
          <Route
            path="/admin/dashboard"
            element={
              token && isAdmin ? (
                <AdminDashboard token={token} onLogout={handleLogout} />
              ) : (
                <Navigate to="/admin/login" replace />
              )
            }
          />

          {/* Root Redirect */}
          <Route
            path="*"
            element={
              <Navigate
                to={token ? (isAdmin ? "/admin/dashboard" : "/dashboard") : "/login"}
                replace
              />
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
