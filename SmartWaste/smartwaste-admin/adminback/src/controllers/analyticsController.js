const { User, PickupRequest, Collector } = require("../config/db");
const analyticsService = require("../services/analyticsService");

const pickupCategory = (p) => {
  if (Array.isArray(p.wasteTypes) && p.wasteTypes.length > 0)
    return p.wasteTypes[0];
  if (typeof p.wasteTypes === "string") return p.wasteTypes;
  return "Mixed";
};

// GET /api/admin/analytics/waste-categories
const getWasteCategories = async (req, res, next) => {
  try {
    const pickups = await PickupRequest.findAll({ raw: true });
    const tally = {};
    pickups.forEach((p) => {
      const cat = pickupCategory(p);
      tally[cat] = (tally[cat] || 0) + (Number(p.kg) || 0);
    });
    const total = Object.values(tally).reduce((s, v) => s + v, 0);
    const categories = Object.entries(tally)
      .sort((a, b) => b[1] - a[1])
      .map(([name, rawWeight]) => ({
        name,
        value: total > 0 ? Math.round((rawWeight / total) * 100) : 0,
        rawWeight: Math.round(rawWeight * 100) / 100,
      }));
    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/analytics/monthly-waste?year=2026
const getMonthlyWaste = async (req, res, next) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const pickups = await PickupRequest.findAll({ raw: true });
    const filtered = pickups.filter(
      (p) => new Date(p.createdAt).getFullYear() === year,
    );

    const MONTHS = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const tally = Object.fromEntries(MONTHS.map((m) => [m, 0]));
    filtered.forEach((p) => {
      const mon = MONTHS[new Date(p.createdAt).getMonth()];
      tally[mon] += Number(p.kg) || 0;
    });
    const monthlyData = MONTHS.map((month) => ({
      month,
      amount: Math.round(tally[month]),
    }));
    res.status(200).json({ success: true, data: monthlyData });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/analytics/waste-diversion
const getWasteDiversion = async (req, res, next) => {
  try {
    const pickups = await PickupRequest.findAll({ raw: true });
    const RECYCLABLE = new Set([
      "Plastic",
      "Paper",
      "Glass",
      "Metal",
      "E-Waste",
    ]);
    let recyclableWeight = 0,
      totalWeight = 0;
    pickups.forEach((p) => {
      const kg = Number(p.kg) || 0;
      totalWeight += kg;
      if (RECYCLABLE.has(pickupCategory(p))) recyclableWeight += kg;
    });
    const diversionRate =
      totalWeight > 0
        ? ((recyclableWeight / totalWeight) * 100).toFixed(2)
        : "0.00";
    res.status(200).json({
      success: true,
      data: {
        diversionRate: Number(diversionRate),
        recyclableWeight: Math.round(recyclableWeight),
        totalWeight: Math.round(totalWeight),
        landfillDiverted: Math.round(recyclableWeight),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/analytics/collector-efficiency
const getCollectorEfficiency = async (req, res, next) => {
  try {
    const [collectors, pickups] = await Promise.all([
      Collector.findAll({ raw: true }),
      PickupRequest.findAll({ raw: true }),
    ]);
    const result = collectors
      .map((c) => {
        const myPickups = pickups.filter((p) => p.userEmail === c.email);
        const totalWeight = myPickups.reduce(
          (s, p) => s + (Number(p.kg) || 0),
          0,
        );
        const totalTrips = myPickups.length;
        return {
          id: c.id,
          name: c.name,
          total_weight: Math.round(totalWeight),
          total_trips: totalTrips,
          avg_weight_per_trip:
            totalTrips > 0 ? Number((totalWeight / totalTrips).toFixed(1)) : 0,
        };
      })
      .sort((a, b) => b.total_weight - a.total_weight);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/analytics/environmental-impact
const getEnvironmentalImpact = async (req, res, next) => {
  try {
    const pickups = await PickupRequest.findAll({ raw: true });
    const tally = {};
    pickups.forEach((p) => {
      const cat = pickupCategory(p);
      tally[cat] = (tally[cat] || 0) + (Number(p.kg) || 0);
    });
    const categoryData = Object.entries(tally).map(([_id, totalWeight]) => ({
      _id,
      totalWeight,
    }));
    const impact = analyticsService.calculateEnvironmentalImpact(categoryData);
    res.status(200).json({ success: true, data: impact });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/analytics/ai-insights
const getAIInsights = async (req, res, next) => {
  try {
    const year = new Date().getFullYear();
    const [pickups, collectors] = await Promise.all([
      PickupRequest.findAll({ raw: true }),
      Collector.findAll({ raw: true }),
    ]);

    const catTally = {};
    pickups.forEach((p) => {
      const cat = pickupCategory(p);
      catTally[cat] = (catTally[cat] || 0) + (Number(p.kg) || 0);
    });
    const categories = Object.entries(catTally)
      .map(([_id, value]) => ({ _id, value }))
      .sort((a, b) => b.value - a.value);

    const MONTHS = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const monTally = Object.fromEntries(MONTHS.map((m) => [m, 0]));
    pickups
      .filter((p) => new Date(p.createdAt).getFullYear() === year)
      .forEach((p) => {
        const mon = MONTHS[new Date(p.createdAt).getMonth()];
        monTally[mon] += Number(p.kg) || 0;
      });
    const monthly = MONTHS.map((m, i) => ({
      _id: m,
      month_num: i + 1,
      amount: monTally[m],
    }));

    const collectorData = collectors.map((c) => ({
      name: c.name,
      total_collected: 0,
      efficiency: 0,
    }));

    const result = analyticsService.generateAIInsights({
      categories,
      monthly,
      collectors: collectorData,
    });

    const insights = [
      ...result.insights.map((i) => i.message),
      ...result.recommendations.map((r) => r.message),
      ...result.alerts.map((a) => a.message),
    ];

    res.status(200).json({ success: true, insights });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWasteCategories,
  getMonthlyWaste,
  getWasteDiversion,
  getCollectorEfficiency,
  getEnvironmentalImpact,
  getAIInsights,
};
