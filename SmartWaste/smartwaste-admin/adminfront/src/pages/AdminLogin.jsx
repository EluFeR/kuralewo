import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

const AdminLogin = ({ onSuccess }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: "" });
    if (generalError) setGeneralError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setGeneralError("");

    const newErrors = {};
    if (!form.email.trim()) newErrors.email = "Email is required";
    if (!form.password) newErrors.password = "Password is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/admin/login",
        form,
      );

      if (response.data.success) {
        const adminUser = { ...response.data.user, role: "admin" };
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("user", JSON.stringify(adminUser));

        if (onSuccess) onSuccess(adminUser);
        navigate("/dashboard");
      }
    } catch (error) {
      const errorMsg =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Invalid email or password. Please try again.";
      setGeneralError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (hasError) => ({
    width: "100%",
    padding: "0.65rem 0.9rem",
    borderRadius: "8px",
    border: `1px solid ${hasError ? "#dc3545" : "#ccc"}`,
    fontSize: "0.9rem",
    outline: "none",
    boxSizing: "border-box",
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f8fff8",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1rem",
      }}
    >
      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: "16px",
          border: "1px solid #e0e0e0",
          padding: "2rem 1.75rem",
          width: "100%",
          maxWidth: "420px",
          boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <img
            src="/recycle-logo.jpg"
            alt="Logo"
            style={{
              width: "80px",
              objectFit: "contain",
              marginBottom: "12px",
            }}
          />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              marginBottom: "4px",
            }}
          >
            <svg width="22" height="22" fill="#3C8D3E" viewBox="0 0 16 16">
              <path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2zm3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z" />
            </svg>
            <h2
              style={{
                margin: 0,
                fontWeight: 700,
                color: "#3C8D3E",
                fontSize: "1.5rem",
              }}
            >
              Admin Login
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: "0.875rem", color: "#888" }}>
            Sign in to manage the waste platform
          </p>
        </div>

        {/* Admin badge */}
        <div
          style={{
            backgroundColor: "#f0faf0",
            border: "1px solid #c3e6c3",
            borderRadius: "8px",
            padding: "0.6rem 1rem",
            marginBottom: "1.25rem",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <svg width="15" height="15" fill="#3C8D3E" viewBox="0 0 16 16">
            <path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2zm3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z" />
          </svg>
          <span
            style={{ fontSize: "0.8rem", color: "#2e7d32", fontWeight: 600 }}
          >
            Administrator Access
          </span>
        </div>

        {/* Error */}
        {generalError && (
          <div
            style={{
              backgroundColor: "#fff5f5",
              border: "1px solid #f5c6cb",
              borderRadius: "8px",
              padding: "0.6rem 1rem",
              marginBottom: "1rem",
              fontSize: "0.875rem",
              color: "#dc3545",
              textAlign: "center",
            }}
          >
            {generalError}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ marginBottom: "1rem" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "#444",
                marginBottom: "6px",
              }}
            >
              Email Address
            </label>
            <input
              type="email"
              name="email"
              placeholder="Enter your admin email"
              value={form.email}
              onChange={handleChange}
              style={inputStyle(errors.email)}
              onFocus={(e) => (e.target.style.borderColor = "#3C8D3E")}
              onBlur={(e) =>
                (e.target.style.borderColor = errors.email ? "#dc3545" : "#ccc")
              }
            />
            {errors.email && (
              <small style={{ color: "#dc3545", fontSize: "12px" }}>
                {errors.email}
              </small>
            )}
          </div>

          {/* Password */}
          <div style={{ marginBottom: "1.25rem" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "#444",
                marginBottom: "6px",
              }}
            >
              Password
            </label>
            <input
              type="password"
              name="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              style={inputStyle(errors.password)}
              onFocus={(e) => (e.target.style.borderColor = "#3C8D3E")}
              onBlur={(e) =>
                (e.target.style.borderColor = errors.password
                  ? "#dc3545"
                  : "#ccc")
              }
            />
            {errors.password && (
              <small style={{ color: "#dc3545", fontSize: "12px" }}>
                {errors.password}
              </small>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "0.75rem",
              backgroundColor: loading ? "#7dba7e" : "#3C8D3E",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontSize: "1rem",
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* Footer */}
        <p
          style={{
            textAlign: "center",
            marginTop: "1rem",
            fontSize: "0.875rem",
            color: "#888",
          }}
        >
          Don't have an admin account?{" "}
          <Link
            to="/admin/signup"
            style={{
              color: "#3C8D3E",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default AdminLogin;
