import React, { useState, useEffect } from "react";
import BASE_URL from "../api";

function Collectors() {
  const [activeTab, setActiveTab] = useState("approved");
  const [approvedCollectors, setApprovedCollectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetch(`${BASE_URL}/api/admin/collectors`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setApprovedCollectors(data.data);
        } else {
          setError(data.message || "Failed to load collectors");
        }
      })
      .catch((err) => {
        console.error(err);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading collectors...</p>;
  if (error) return <p style={{ color: "red" }}>Error: {error}</p>;

  return (
    <div>
      <h2 style={{ marginBottom: "20px" }}>Collectors Management</h2>

      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <button
          onClick={() => setActiveTab("approved")}
          style={{
            padding: "10px 20px",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            background: activeTab === "approved" ? "#1B4332" : "#E9ECEF",
            color: activeTab === "approved" ? "#FFFFFF" : "#000000",
          }}
        >
          Collectors
        </button>
      </div>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          background: "#FFFFFF",
        }}
      >
        <thead>
          <tr style={{ background: "#1B4332", color: "#FFFFFF" }}>
            <th style={thStyle}>Name</th>
            <th style={thStyle}>Email</th>
            <th style={thStyle}>Phone</th>
            <th style={thStyle}>Availability</th>
            <th style={thStyle}>Registered Date</th>
          </tr>
        </thead>
        <tbody>
          {approvedCollectors.map((collector) => (
            <tr key={collector.id}>
              <td style={tdStyle}>{collector.name}</td>
              <td style={tdStyle}>{collector.email}</td>
              <td style={tdStyle}>{collector.phone_number || "—"}</td>
              <td style={tdStyle}>
                <span
                  style={{
                    padding: "5px 10px",
                    borderRadius: "5px",
                    color: "#FFFFFF",
                    background: collector.isAvailable ? "#27AE60" : "#EB5757",
                  }}
                >
                  {collector.isAvailable ? "Available" : "Unavailable"}
                </span>
              </td>
              <td style={tdStyle}>
                {new Date(collector.createdAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
          {approvedCollectors.length === 0 && (
            <tr>
              <td colSpan="5" style={{ padding: "20px", textAlign: "center" }}>
                No collectors found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const thStyle = { padding: "12px", textAlign: "left" };
const tdStyle = { padding: "12px", borderBottom: "1px solid #E9ECEF" };

export default Collectors;
