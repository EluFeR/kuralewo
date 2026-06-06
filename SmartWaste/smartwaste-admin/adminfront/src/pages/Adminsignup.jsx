import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

const AdminSignup = ({ onSuccess }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [termsError, setTermsError] = useState("");
  const [showTermsModal, setShowTermsModal] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const TERMS_TEXT = `1. Administrator responsibilities
As an administrator, you are responsible for managing users, data, and platform settings with care and integrity.

2. Data handling
You agree to handle all user data responsibly and in accordance with applicable data protection laws.

3. Credential security
You must not share your admin credentials with unauthorized parties. Any breach must be reported immediately.

4. Misuse
Any misuse of admin privileges may result in immediate account suspension or termination.`;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (generalError) setGeneralError("");
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.fullName.trim()) newErrors.fullName = "Required";
    if (!formData.email.trim()) newErrors.email = "Required";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = "Invalid email";
    if (!formData.password) newErrors.password = "Required";
    else if (formData.password.length < 6)
      newErrors.password = "Minimum 6 characters";
    if (formData.password !== formData.confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";
    if (!agreedToTerms)
      newErrors.terms = "You must agree to the Terms & Conditions";
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formErrors = validate();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      if (formErrors.terms) setTermsError(formErrors.terms);
      return;
    }
    setTermsError("");
    setIsSubmitting(true);
    setGeneralError("");

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/admin/signup",
        {
          name: formData.fullName,
          email: formData.email,
          password: formData.password,
        }
      );
      if (response.data.success) {
        const newAdmin = {
          id: Date.now(),
          name: formData.fullName,
          email: formData.email,
          role: "admin",
        };
        if (onSuccess) onSuccess(newAdmin);
        else localStorage.setItem("user", JSON.stringify(newAdmin));
        setStep(2);
      }
    } catch (error) {
      const errorMsg =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Registration failed. Please try again.";
      setGeneralError(errorMsg);
    } finally {
      setIsSubmitting(false);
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

  const LockIcon = ({ size = 16 }) => (
    <svg width={size} height={size} fill="#3C8D3E" viewBox="0 0 16 16">
      <path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2zm3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z" />
    </svg>
  );

  // ==================== TERMS MODAL ====================
  const TermsModal = () => (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.55)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
      onClick={() => setShowTermsModal(false)}
    >
      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: "16px",
          maxWidth: "540px",
          width: "100%",
          maxHeight: "82vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 24px 64px rgba(0,0,0,0.25)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "1.25rem 1.5rem",
            borderBottom: "1px solid #e8f5e9",
            backgroundColor: "#f0faf0",
          }}
        >
          <div>
            <h5 style={{ margin: 0, fontWeight: 700, color: "#2e7d32" }}>
              Terms & Conditions
            </h5>
            <small style={{ color: "#888" }}>
              Smart Waste Management Platform — Admin
            </small>
          </div>
          <button
            onClick={() => setShowTermsModal(false)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#666",
              fontSize: "1.2rem",
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ overflowY: "auto", padding: "1.5rem", flex: 1 }}>
          <p
            style={{
              color: "#555",
              fontSize: "0.875rem",
              lineHeight: 1.7,
              whiteSpace: "pre-line",
            }}
          >
            {TERMS_TEXT}
          </p>
        </div>
        <div
          style={{
            padding: "1rem 1.5rem",
            borderTop: "1px solid #e8f5e9",
            display: "flex",
            gap: "0.75rem",
            justifyContent: "flex-end",
            backgroundColor: "#fafafa",
          }}
        >
          <button
            onClick={() => setShowTermsModal(false)}
            style={{
              padding: "0.5rem 1.25rem",
              borderRadius: "8px",
              border: "1px solid #ccc",
              backgroundColor: "#fff",
              cursor: "pointer",
              fontSize: "0.875rem",
              color: "#555",
            }}
          >
            Close
          </button>
          <button
            onClick={() => {
              setAgreedToTerms(true);
              setTermsError("");
              setShowTermsModal(false);
            }}
            style={{
              padding: "0.5rem 1.25rem",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "#3C8D3E",
              color: "#fff",
              cursor: "pointer",
              fontSize: "0.875rem",
              fontWeight: 600,
            }}
          >
            I Agree
          </button>
        </div>
      </div>
    </div>
  );

  // ==================== STEP 2 — SUCCESS ====================
  if (step === 2) {
    return (
      <div
        style={{
          minHeight: "100vh",
          backgroundColor: "#f8fff8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem 1rem",
          textAlign: "center",
        }}
      >
        <div>
          <div
            style={{
              width: "90px",
              height: "90px",
              borderRadius: "50%",
              backgroundColor: "#e8f5e9",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 1.5rem",
            }}
          >
            <svg width="48" height="48" fill="#3C8D3E" viewBox="0 0 16 16">
              <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z" />
            </svg>
          </div>
          <h2 style={{ fontWeight: 700, color: "#2e7d32", marginBottom: "0.5rem" }}>
            Admin Account Created!
          </h2>
          <p style={{ color: "#888", marginBottom: "1.5rem" }}>
            Your administrator account has been successfully registered.
          </p>
          <button
            onClick={() => navigate("/login")}
            style={{
              backgroundColor: "#3C8D3E",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              padding: "0.75rem 2.5rem",
              fontSize: "1rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Go to Admin Login
          </button>
        </div>
      </div>
    );
  }

  // ==================== STEP 1 — FORM ====================
  return (
    <>
      {showTermsModal && <TermsModal />}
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
              style={{ width: "80px", objectFit: "contain", marginBottom: "12px" }}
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
              <LockIcon size={22} />
              <h2
                style={{
                  margin: 0,
                  fontWeight: 700,
                  color: "#3C8D3E",
                  fontSize: "1.5rem",
                }}
              >
                Admin Registration
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: "0.875rem", color: "#888" }}>
              Create a new administrator account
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
            <LockIcon size={15} />
            <span style={{ fontSize: "0.8rem", color: "#2e7d32", fontWeight: 600 }}>
              Administrator Access
            </span>
          </div>

          {/* General error */}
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

          <form onSubmit={handleSubmit}>
            {/* Full Name */}
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, color: "#444", marginBottom: "6px" }}>
                Full Name
              </label>
              <input
                type="text"
                name="fullName"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={handleChange}
                style={inputStyle(errors.fullName)}
                onFocus={(e) => (e.target.style.borderColor = "#3C8D3E")}
                onBlur={(e) => (e.target.style.borderColor = errors.fullName ? "#dc3545" : "#ccc")}
              />
              {errors.fullName && <small style={{ color: "#dc3545", fontSize: "12px" }}>{errors.fullName}</small>}
            </div>

            {/* Email */}
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, color: "#444", marginBottom: "6px" }}>
                Email Address
              </label>
              <input
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                style={inputStyle(errors.email)}
                onFocus={(e) => (e.target.style.borderColor = "#3C8D3E")}
                onBlur={(e) => (e.target.style.borderColor = errors.email ? "#dc3545" : "#ccc")}
              />
              {errors.email && <small style={{ color: "#dc3545", fontSize: "12px" }}>{errors.email}</small>}
            </div>

            {/* Password */}
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, color: "#444", marginBottom: "6px" }}>
                Password
              </label>
              <input
                type="password"
                name="password"
                placeholder="Enter password"
                value={formData.password}
                onChange={handleChange}
                style={inputStyle(errors.password)}
                onFocus={(e) => (e.target.style.borderColor = "#3C8D3E")}
                onBlur={(e) => (e.target.style.borderColor = errors.password ? "#dc3545" : "#ccc")}
              />
              {errors.password && <small style={{ color: "#dc3545", fontSize: "12px" }}>{errors.password}</small>}
            </div>

            {/* Confirm Password */}
            <div style={{ marginBottom: "1.25rem" }}>
              <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, color: "#444", marginBottom: "6px" }}>
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm password"
                value={formData.confirmPassword}
                onChange={handleChange}
                style={inputStyle(errors.confirmPassword)}
                onFocus={(e) => (e.target.style.borderColor = "#3C8D3E")}
                onBlur={(e) => (e.target.style.borderColor = errors.confirmPassword ? "#dc3545" : "#ccc")}
              />
              {errors.confirmPassword && <small style={{ color: "#dc3545", fontSize: "12px" }}>{errors.confirmPassword}</small>}
            </div>

            {/* Terms checkbox */}
            <div style={{ marginBottom: "0.35rem" }}>
              <div
                style={{
                  backgroundColor: "#f0faf0",
                  border: `1px solid ${termsError ? "#dc3545" : "#c3e6c3"}`,
                  borderRadius: "8px",
                  padding: "0.75rem 1rem",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                }}
              >
                <input
                  type="checkbox"
                  id="terms"
                  checked={agreedToTerms}
                  onChange={(e) => {
                    setAgreedToTerms(e.target.checked);
                    if (e.target.checked) setTermsError("");
                  }}
                  style={{
                    marginTop: "3px",
                    accentColor: "#3C8D3E",
                    width: "15px",
                    height: "15px",
                    flexShrink: 0,
                    cursor: "pointer",
                  }}
                />
                <label
                  htmlFor="terms"
                  style={{ fontSize: "0.875rem", color: "#444", cursor: "pointer", lineHeight: 1.6 }}
                >
                  I have read and agree to the{" "}
                  <span
                    onClick={(e) => { e.preventDefault(); setShowTermsModal(true); }}
                    style={{ color: "#3C8D3E", fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}
                  >
                    Terms & Conditions
                  </span>{" "}
                  and{" "}
                  <span
                    onClick={(e) => { e.preventDefault(); setShowTermsModal(true); }}
                    style={{ color: "#3C8D3E", fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}
                  >
                    Privacy Policy
                  </span>
                </label>
              </div>
              {termsError && (
                <small style={{ color: "#dc3545", fontSize: "12px", paddingLeft: "4px" }}>
                  {termsError}
                </small>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                width: "100%",
                padding: "0.75rem",
                marginTop: "1rem",
                backgroundColor: isSubmitting ? "#7dba7e" : "#3C8D3E",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontSize: "1rem",
                fontWeight: 600,
                cursor: isSubmitting ? "not-allowed" : "pointer",
              }}
            >
              {isSubmitting ? "Creating Account..." : "Create Admin Account"}
            </button>
          </form>

          {/* Footer */}
          <p style={{ textAlign: "center", marginTop: "1rem", fontSize: "0.875rem", color: "#888" }}>
            Already have an account?{" "}
            <Link
              to="/login"
              style={{ color: "#3C8D3E", fontWeight: 600, textDecoration: "none" }}
            >
              Login
            </Link>
          </p>
        </div>
      </div>
    </>
  );
};

export default AdminSignup;