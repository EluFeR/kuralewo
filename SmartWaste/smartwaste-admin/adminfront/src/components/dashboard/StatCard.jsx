function StatCard({ title, value, color }) {
  return (
    <div
      style={{
        background: "white",
        padding: "20px",
        borderRadius: "12px",
        border: "1px solid #E9ECEF",
        transition: "0.2s",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-3px)";
        e.currentTarget.style.boxShadow = "0 8px 20px rgba(0,0,0,0.08)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <p style={{ color: "#666", fontSize: "14px" }}>{title}</p>

      <h2
        style={{
          marginTop: "10px",
          fontSize: "28px",
          fontWeight: "700",
          color: color || "#2D9CDB",
        }}
      >
        {value}
      </h2>
    </div>
  );
}

export default StatCard;
