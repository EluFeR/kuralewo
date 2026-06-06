const { User, PickupRequest, Payment, Collector } = require("../config/db");

// GET /api/admin/dashboard
const getDashboard = async (req, res, next) => {
  try {
    const [
      totalCitizens,
      totalCollectors,
      wasteResult,
      revenueResult,
      totalCollections,
    ] = await Promise.all([
      // Users table has role as enum — cast it to text for comparison
      User.count({ where: { isVerified: true } }), // all verified users are citizens
      Collector.count(), // collectors are in their own table
      PickupRequest.findAll({ attributes: ["kg"], raw: true }),
      Payment.findAll({ attributes: ["amount"], raw: true }),
      PickupRequest.count(),
    ]);

    const totalWasteCollected = wasteResult.reduce(
      (s, p) => s + (Number(p.kg) || 0),
      0,
    );
    const totalRevenue = revenueResult.reduce(
      (s, p) => s + (Number(p.amount) || 0),
      0,
    );

    res.status(200).json({
      success: true,
      data: {
        totalCitizens,
        totalCollectors,
        totalWasteCollected: Math.round(totalWasteCollected),
        totalRevenue: Math.round(totalRevenue),
        totalCollections,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboard };
