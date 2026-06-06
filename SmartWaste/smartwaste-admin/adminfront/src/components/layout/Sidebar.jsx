import { Link, useLocation } from "react-router-dom";
import logo from "../../assets/logo.png";

function Sidebar() {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <div
      style={{
        width: "250px",
        height: "100vh",
        background: "#1B4332",
        color: "white",
        display: "flex",
        flexDirection: "column",
        padding: "20px",
        boxSizing: "border-box",
      }}
    >
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          marginBottom: "30px",
        }}
      >
        <img src={logo} alt="logo" style={{ width: "65px", height: "65px" }} />
        <h2 style={{ fontSize: "20px", margin: 0 }}>Smart Waste</h2>
      </div>

      {/* NAV */}
      <nav style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <Link style={linkStyle(isActive("/"))} to="/dashboard">
          Dashboard
        </Link>
        <Link style={linkStyle(isActive("/citizens"))} to="/citizens">
          Citizens
        </Link>
        <Link style={linkStyle(isActive("/collectors"))} to="/collectors">
          Collectors
        </Link>
        <Link style={linkStyle(isActive("/analytics"))} to="/analytics">
          Analytics
        </Link>
      </nav>
    </div>
  );
}

const linkStyle = (active) => ({
  color: "white",
  textDecoration: "none",
  padding: "10px",
  borderRadius: "8px",
  backgroundColor: active ? "#2D9CDB" : "transparent",
});

export default Sidebar;
