import { useState, useEffect } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import BASE_URL from "../api";

function Analytics() {
  const [pieData, setPieData] = useState([]);
  const [barData, setBarData] = useState([]);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const COLORS = [
    "#2D9CDB",
    "#EB5757",
    "#27AE60",
    "#F2994A",
    "#9B51E0",
    "#F2C94C",
    "#56CCF2",
  ];

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("No token found. Please login as Admin.");
      setLoading(false);
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const base = `${BASE_URL}/api/admin/analytics`;

    Promise.all([
      fetch(`${base}/waste-categories`, { headers }).then((r) => r.json()),
      fetch(`${base}/monthly-waste`, { headers }).then((r) => r.json()),
      fetch(`${base}/ai-insights`, { headers }).then((r) => r.json()),
    ])
      .then(([cats, monthly, ai]) => {
        if (cats.success) setPieData(cats.data || []);
        if (monthly.success) setBarData(monthly.data || []);
        if (ai.success) setInsights(ai.insights || []);
      })
      .catch((err) => {
        console.error(err);
        setError("Failed to load analytics data.");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading analytics...</p>;
  if (error) return <p style={{ color: "red" }}>Error: {error}</p>;

  return (
    <div>
      <h2 style={{ marginBottom: "20px" }}>Analytics Dashboard</h2>

      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}
      >
        {/* Pie Chart */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #E9ECEF",
            padding: "20px",
            borderRadius: "10px",
          }}
        >
          <h3 style={{ marginBottom: "10px" }}>Waste Categories</h3>
          {pieData.length === 0 ? (
            <p
              style={{ color: "#888", textAlign: "center", paddingTop: "80px" }}
            >
              No data available
            </p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={90}
                    label={({ name, value }) => `${name} ${value}%`}
                    labelLine={true}
                  >
                    {pieData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [`${value}%`, name]} />
                </PieChart>
              </ResponsiveContainer>

              {/* Legend */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "10px",
                  marginTop: "12px",
                }}
              >
                {pieData.map((entry, index) => (
                  <div
                    key={index}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <div
                      style={{
                        width: "12px",
                        height: "12px",
                        borderRadius: "50%",
                        background: COLORS[index % COLORS.length],
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: "13px", color: "#555" }}>
                      {entry.name} — {entry.value}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Bar Chart */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #E9ECEF",
            padding: "20px",
            borderRadius: "10px",
          }}
        >
          <h3 style={{ marginBottom: "10px" }}>Monthly Waste Collection</h3>
          {barData.every((d) => d.amount === 0) ? (
            <p
              style={{ color: "#888", textAlign: "center", paddingTop: "80px" }}
            >
              No data available
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={barData}>
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => [`${value} kg`, "Waste"]} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                  {barData.map((_, index) => (
                    <Cell
                      key={`bar-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* AI Insights */}
      <div
        style={{
          marginTop: "30px",
          background: "#FFFFFF",
          border: "1px solid #E9ECEF",
          borderRadius: "10px",
          padding: "20px",
        }}
      >
        <h3 style={{ marginBottom: "15px" }}>AI Insights</h3>
        {insights.length === 0 ? (
          <p style={{ color: "#888" }}>No insights available yet.</p>
        ) : (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "10px" }}
          >
            {insights.map((text, index) => (
              <div
                key={index}
                style={{
                  padding: "12px 16px",
                  background: "#F8F9FA",
                  borderRadius: "6px",
                  borderLeft: "4px solid #2D9CDB",
                  fontSize: "14px",
                  color: "#333",
                  lineHeight: "1.5",
                }}
              >
                {text}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Analytics;
