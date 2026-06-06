import express from "express";

const router = express.Router();

// Chapa payment initiation
router.post("/initialize", async (req, res) => {
  try {
    const { amount, email, first_name, last_name, tx_ref } = req.body;
    if (!amount || !email || !tx_ref) {
      return res
        .status(400)
        .json({ error: "amount, email and tx_ref are required" });
    }

    const response = await fetch(
      "https://api.chapa.co/v1/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount,
          currency: "ETB",
          email,
          first_name: first_name || "User",
          last_name: last_name || "",
          tx_ref,
          callback_url: `${process.env.BASE_URL || "http://localhost:5000"}/api/chapa/verify/${tx_ref}`,
          return_url: `${process.env.FRONTEND_URL || "http://localhost:5173"}/payment/chapa`,
        }),
      },
    );

    const data = await response.json();

    if (!response.ok) {
      return res
        .status(response.status)
        .json({ error: data.message || "Chapa initialization failed" });
    }

    return res.json({
      success: true,
      checkout_url: data.data?.checkout_url,
      tx_ref,
    });
  } catch (error) {
    console.error("Chapa init error:", error.message);
    return res.status(500).json({ error: "Payment initialization failed" });
  }
});

// Chapa payment verification
router.get("/verify/:tx_ref", async (req, res) => {
  try {
    const { tx_ref } = req.params;

    const response = await fetch(
      `https://api.chapa.co/v1/transaction/verify/${tx_ref}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}`,
        },
      },
    );

    const data = await response.json();

    if (!response.ok) {
      return res
        .status(response.status)
        .json({ error: data.message || "Verification failed" });
    }

    return res.json({ success: true, data: data.data });
  } catch (error) {
    console.error("Chapa verify error:", error.message);
    return res.status(500).json({ error: "Payment verification failed" });
  }
});

export default router;
