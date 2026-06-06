import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import BASE_URL from "../api";

function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalCitizens: 0,
    totalCollectors: 0,
    pendingApprovals: 0,
    totalWaste: 0,
    totalRevenue: 0,
    totalCollections: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("No token found. Please login as Admin.");
      setLoading(false);
      return;
    }

    Promise.all([
      fetch(`${BASE_URL}/api/admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()),
      // Fetch pending collectors count separately
      fetch(`${BASE_URL}/api/admin/collectors`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()),
    ])
      .then(([dashboard, collectors]) => {
        const d = dashboard.success ? dashboard.data : {};
        const pendingApprovals = collectors.success
          ? (collectors.data || []).filter((c) => c.status === "pending").length
          : 0;

        setStats({
          totalCitizens: d.totalCitizens ?? 0,
          totalCollectors: d.totalCollectors ?? 0,
          totalWaste: d.totalWasteCollected ?? 0,
          totalRevenue: d.totalRevenue ?? 0,
          totalCollections: d.totalCollections ?? 0,
          pendingApprovals,
        });
      })
      .catch((err) => {
        console.error(err);
        setError("Failed to load dashboard data.");
      })
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { title: "Total Citizens", value: stats.totalCitizens, route: "/citizens" },
    {
      title: "Total Collectors",
      value: stats.totalCollectors,
      route: "/collectors",
    },
    {
      title: "Pending Approvals",
      value: stats.pendingApprovals,
      route: "/collectors?tab=pending",
    },
    {
      title: "Total Waste Collected",
      value: `${stats.totalWaste} kg`,
      route: "/analytics",
    },
    {
      title: "Total Revenue",
      value: `ETB ${stats.totalRevenue?.toLocaleString()}`,
      route: "/analytics",
    },
    {
      title: "Total Collections",
      value: stats.totalCollections,
      route: "/analytics",
    },
  ];

  if (loading) return <p>Loading dashboard...</p>;
  if (error) return <p style={{ color: "red" }}>Error: {error}</p>;

  return (
    <div>
      <h2 style={{ marginBottom: "20px" }}>
        Smart Waste Management System Summary
      </h2>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: "20px",
        }}
      >
        {cards.map((item, index) => (
          <div
            key={index}
            onClick={() => navigate(item.route)}
            style={{
              background: "#FFFFFF",
              border: "1px solid #E9ECEF",
              borderRadius: "10px",
              padding: "20px",
              minHeight: "120px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              cursor: "pointer",
              transition: "transform 0.2s",
            }}
            onMouseOver={(e) =>
              (e.currentTarget.style.transform = "scale(1.02)")
            }
            onMouseOut={(e) => (e.currentTarget.style.transform = "scale(1)")}
          >
            <h3
              style={{
                margin: 0,
                color: "#555",
                fontSize: "16px",
                marginBottom: "10px",
              }}
            >
              {item.title}
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: "24px",
                fontWeight: "bold",
                color: "#1B4332",
              }}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Dashboard;
