const CO2_FACTORS = {
  Plastic: 1.5, Paper: 0.9, Glass: 0.3,
  Metal: 2.5, "E-Waste": 4.0, Organic: 0.5, Mixed: 0.4,
};
const WATER_FACTORS = {
  Plastic: 10, Paper: 25, Glass: 2,
  Metal: 40, "E-Waste": 15, Organic: 5, Mixed: 3,
};

const calculateEnvironmentalImpact = (categoryData) => {
  let totalCO2Saved = 0;
  let totalWaterSaved = 0;

  const breakdown = categoryData.map((item) => {
    const weight = parseFloat(item.totalWeight) || 0;
    const co2Saved = weight * (CO2_FACTORS[item._id] || 0.3);
    const waterSaved = weight * (WATER_FACTORS[item._id] || 3);
    totalCO2Saved += co2Saved;
    totalWaterSaved += waterSaved;
    return {
      category: item._id,
      weightKg: Math.round(weight),
      co2SavedKg: Math.round(co2Saved),
      waterSavedLiters: Math.round(waterSaved),
    };
  });

  return {
    summary: {
      totalCO2SavedKg: Math.round(totalCO2Saved),
      totalCO2SavedTons: (totalCO2Saved / 1000).toFixed(2),
      totalWaterSavedLiters: Math.round(totalWaterSaved),
      treesEquivalent: Math.round(totalCO2Saved / 22),
    },
    breakdown,
  };
};

const detectTrend = (monthlyData) => {
  if (monthlyData.length < 3) return "insufficient_data";
  const amounts = monthlyData.map((m) => parseFloat(m.amount) || 0);
  const recent = amounts.slice(-3);
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const recentAvg = avg(recent);
  const overallAvg = avg(amounts);
  if (recentAvg > overallAvg * 1.1) return "increasing";
  if (recentAvg < overallAvg * 0.9) return "decreasing";
  return "stable";
};

const calcGrowthRate = (monthlyData) => {
  const filled = monthlyData.filter((m) => parseFloat(m.amount) > 0);
  if (filled.length < 2) return 0;
  const first = parseFloat(filled[0].amount);
  const last = parseFloat(filled[filled.length - 1].amount);
  return (((last - first) / first) * 100).toFixed(1);
};

const generateAIInsights = ({ categories, monthly, collectors }) => {
  const insights = [];
  const recommendations = [];
  const alerts = [];

  const totalWeight = categories.reduce((s, c) => s + parseFloat(c.value), 0);
  const topCategory = categories[0];

  if (topCategory) {
    const pct = ((parseFloat(topCategory.value) / totalWeight) * 100).toFixed(1);
    insights.push({
      type: "waste_composition",
      title: "Dominant Waste Category",
      message: `${topCategory._id} accounts for ${pct}% of all collected waste.`,
      priority: "info",
    });
    if (topCategory._id === "Organic") {
      recommendations.push({
        type: "recycling",
        title: "Composting Opportunity",
        message: "High organic waste volume suggests a composting program could reduce landfill dependency.",
        impact: "high",
      });
    }
    if (topCategory._id === "Plastic") {
      recommendations.push({
        type: "recycling",
        title: "Plastic Recycling Partnership",
        message: "High plastic volume — a recycling partnership could increase revenue and diversion rates.",
        impact: "high",
      });
    }
  }

  const recyclableCategories = ["Plastic", "Paper", "Glass", "Metal", "E-Waste"];
  const recyclableWeight = categories
    .filter((c) => recyclableCategories.includes(c._id))
    .reduce((s, c) => s + parseFloat(c.value), 0);
  const recyclableRatio = totalWeight > 0
    ? ((recyclableWeight / totalWeight) * 100).toFixed(1)
    : 0;

  if (Number(recyclableRatio) < 30) {
    alerts.push({
      type: "diversion_rate",
      title: "Low Recyclable Diversion Rate",
      message: `Only ${recyclableRatio}% recyclable. Consider citizen education campaigns to improve sorting.`,
      severity: "warning",
    });
  } else if (Number(recyclableRatio) > 60) {
    insights.push({
      type: "diversion_rate",
      title: "Excellent Recycling Performance",
      message: `${recyclableRatio}% recyclable diversion rate — above the 60% sustainability target.`,
      priority: "success",
    });
  }

  const trend = detectTrend(monthly);
  const growthRate = calcGrowthRate(monthly);
  const peakMonth = monthly.reduce(
    (max, curr) => (parseFloat(curr.amount) > parseFloat(max.amount || 0) ? curr : max), {}
  );

  insights.push({
    type: "trend",
    title: "Collection Volume Trend",
    message:
      trend === "increasing"
        ? `Waste collection is trending upward (+${growthRate}% growth). Consider scaling collector capacity.`
        : trend === "decreasing"
        ? `Collection volume decreased by ${Math.abs(growthRate)}%. Investigate citizen engagement.`
        : "Collection volume is stable — predictable patterns allow optimized scheduling.",
    priority: trend === "decreasing" ? "warning" : "info",
  });

  if (peakMonth._id) {
    insights.push({
      type: "peak_period",
      title: "Peak Collection Month",
      message: `${peakMonth._id} had the highest volume (${Math.round(parseFloat(peakMonth.amount))} kg). Pre-position resources next cycle.`,
      priority: "info",
    });
  }

  if (collectors.length > 0) {
    const avgEfficiency =
      collectors.reduce((s, c) => s + parseFloat(c.efficiency || 0), 0) / collectors.length;

    if (avgEfficiency < 60) {
      alerts.push({
        type: "collector_efficiency",
        title: "Collector Efficiency Below Target",
        message: `Average efficiency is ${avgEfficiency.toFixed(1)}%, below the 60% target. Route optimization may help.`,
        severity: "warning",
      });
      recommendations.push({
        type: "operations",
        title: "Route Optimization",
        message: "Implement GPS-based route optimization to reduce travel time and increase pickups per shift.",
        impact: "medium",
      });
    }

    const underperforming = collectors.filter(
      (c) => parseFloat(c.efficiency) < avgEfficiency * 0.7
    );
    if (underperforming.length > 0) {
      alerts.push({
        type: "underperforming_collectors",
        title: `${underperforming.length} Underperforming Collector(s)`,
        message: `${underperforming.map((c) => c.name).join(", ")} are significantly below average efficiency.`,
        severity: "error",
      });
    }
  }

  recommendations.push({
    type: "citizen_engagement",
    title: "Waste Reduction Campaign",
    message: "Regular citizen awareness campaigns can reduce mixed waste and improve recyclable sorting.",
    impact: "medium",
  });

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      totalWasteKg: Math.round(totalWeight),
      recyclableRatePct: Number(recyclableRatio),
      collectionTrend: trend,
      growthRatePct: Number(growthRate),
    },
    insights,
    recommendations,
    alerts,
  };
};

module.exports = { calculateEnvironmentalImpact, generateAIInsights };
