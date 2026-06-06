const express = require("express");
const router  = express.Router();

// POST /api/chapa/pay  — initialize a Chapa payment
router.post("/pay", async (req, res) => {
  try {
    const { amount, email, first_name, last_name, tx_ref, callback_url, return_url } = req.body;
    const CHAPA_KEY = process.env.CHAPA_SECRET_KEY;
    if (!CHAPA_KEY) return res.status(503).json({ error: "Chapa not configured." });

    const response = await fetch("https://api.chapa.co/v1/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CHAPA_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount, currency: "ETB", email, first_name, last_name,
        tx_ref: tx_ref || `TX-${Date.now()}`,
        callback_url: callback_url || "",
        return_url:   return_url   || "",
      }),
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/chapa/verify/:tx_ref
router.get("/verify/:tx_ref", async (req, res) => {
  try {
    const CHAPA_KEY = process.env.CHAPA_SECRET_KEY;
    if (!CHAPA_KEY) return res.status(503).json({ error: "Chapa not configured." });

    const response = await fetch(
      `https://api.chapa.co/v1/transaction/verify/${req.params.tx_ref}`,
      { headers: { Authorization: `Bearer ${CHAPA_KEY}` } }
    );
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
