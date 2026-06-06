import { useState, useEffect } from "react";
import BASE_URL from "../api";

function Citizens() {
  const [search, setSearch] = useState("");
  const [citizens, setCitizens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCitizens = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setError("No token found. Please login as Admin.");
          setLoading(false);
          return;
        }

        const res = await fetch(`${BASE_URL}/api/admin/citizens`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        const data = await res.json();

        if (!res.ok)
          throw new Error(data.message || "Failed to fetch citizens");
        if (data.success) setCitizens(data.data || []);
        else setError(data.message || "Failed to load data");
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCitizens();
  }, []);

  const filteredCitizens = citizens.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) return <p>Loading citizens...</p>;
  if (error) return <p style={{ color: "red" }}>Error: {error}</p>;

  return (
    <div>
      <h2>Citizens Management</h2>
      <input
        type="text"
        placeholder="Search by name or email..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          padding: "10px",
          width: "300px",
          marginBottom: "20px",
          borderRadius: "6px",
        }}
      />
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#1B4332", color: "white" }}>
            <th style={thStyle}>Name</th>
            <th style={thStyle}>Email</th>
            <th style={thStyle}>Phone</th>
            <th style={thStyle}>City</th>
            <th style={thStyle}>Registered On</th>
          </tr>
        </thead>
        <tbody>
          {filteredCitizens.map((citizen) => (
            <tr key={citizen.id}>
              <td style={tdStyle}>{citizen.name}</td>
              <td style={tdStyle}>{citizen.email}</td>
              <td style={tdStyle}>{citizen.phone_number || "—"}</td>
              <td style={tdStyle}>{citizen.city || "—"}</td>
              <td style={tdStyle}>
                {new Date(citizen.createdAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
          {filteredCitizens.length === 0 && (
            <tr>
              <td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>
                No citizens found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const thStyle = { padding: "12px", textAlign: "left" };
const tdStyle = { padding: "12px", borderBottom: "1px solid #ddd" };

export default Citizens;
