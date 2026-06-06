import { useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div
      style={{
        height: "60px",
        background: "white",
        borderBottom: "1px solid #E9ECEF",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 20px",
        boxSizing: "border-box",
      }}
    >
      {/* LEFT TITLE */}
      <h3 style={{ margin: 0 }}>Admin Dashboard</h3>

      {/* RIGHT PROFILE */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        {/* PROFILE ICON */}
        <div
          style={{
            width: "35px",
            height: "35px",
            borderRadius: "50%",
            background: "#2D9CDB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          A
        </div>

        {/* NAME */}
        <span style={{ fontSize: "14px" }}>Administrator</span>

        {/* LOGOUT */}
        <button
          onClick={handleLogout}
          style={{
            marginLeft: "10px",
            padding: "6px 10px",
            border: "none",
            background: "#EB5757",
            color: "white",
            borderRadius: "5px",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>
    </div>
  );
}

export default Navbar;
