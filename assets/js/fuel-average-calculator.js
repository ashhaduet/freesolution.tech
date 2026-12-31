(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const currency = byId("fuel-currency");
  if (!currency) return;

  const product = byId("fuel-product");
  const scenario = byId("fuel-price-scenario");
  const price = byId("fuel-price");
  const distance = byId("fuel-distance");
  const distanceUnit = byId("fuel-distance-unit");
  const fuelUsed = byId("fuel-used");
  const fuelUsedUnit = byId("fuel-used-unit");
  const enginePreset = byId("engine-preset");
  const horsepower = byId("custom-horsepower");
  let activeDistanceUnit = distanceUnit.value;
  let activeFuelUnit = fuelUsedUnit.value;

  const profiles = {
    USD: { symbol: "$", distance: "mi", volume: "gal", products: [["gasoline", "Regular gasoline"], ["diesel", "Diesel"]] },
    CAD: { symbol: "C$", distance: "km", volume: "L", products: [["gasoline", "Petrol"], ["diesel", "Diesel"]] },
    PKR: { symbol: "PKR ", distance: "km", volume: "L", products: [["gasoline", "Petrol"]] }
  };
  const engineProfiles = {
    "660": { cc: "660cc", hp: 50, mixed: 18 },
    "1000": { cc: "1000cc", hp: 70, mixed: 16 },
    "1300": { cc: "1300cc", hp: 95, mixed: 14 },
    "1700": { cc: "1500–1800cc", hp: 130, mixed: 12 },
    "2000": { cc: "2000cc+ / SUV", hp: 220, mixed: 9 }
  };
  const trafficFactors = { highway: 1.1, mixed: 1, heavy: 0.8 };
  const US_GALLON_LITERS = 3.785411784;
  const KM_PER_MILE = 1.609344;
  const MPG_PER_KM_L = US_GALLON_LITERS / KM_PER_MILE;

  const format = (value, maximumFractionDigits = 1) =>
    new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
  const formatMoney = (value) => {
    const symbol = profiles[currency.value].symbol;
    const amount = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
    return `${symbol}${amount}`;
  };
  const readNumber = (field) => {
    const raw = field.value.trim();
    if (raw === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  };

  function defaultPrice() {
    const type = product.value;
    if (currency.value === "USD") {
      const prices = scenario.value === "forecast"
        ? { gasoline: 3.52, diesel: 4.66 }
        : { gasoline: 3.32, diesel: 4.79 };
      return prices[type];
    }
    if (currency.value === "CAD") return type === "diesel" ? 2.02 : 1.75;
    return 305;
  }

  function setPriceNote() {
    const note = byId("fuel-price-source");
    const unit = currency.value === "USD" ? "per US gallon" : "per litre";
    byId("fuel-price-unit").textContent = unit;
    if (currency.value === "USD") {
      note.textContent = scenario.value === "forecast"
        ? "2027 forecast: U.S. EIA December 2026 Short-Term Energy Outlook. Forecasts are not pump-price guarantees."
        : "Latest reference: U.S. EIA weekly survey for Dec 21, 2026. 2027 forecast values are available in the scenario selector.";
    } else if (currency.value === "CAD") {
      note.textContent = "Planning references: C$1.75/L petrol and about C$2.02/L diesel in December 2026. Province, city, and tax change the pump price; a Dec 28 national petrol snapshot was C$1.70/L.";
    } else {
      note.textContent = "Pakistan petrol reference: PKR 305/L, effective Dec 25–28, 2026 (OGRA notification). Replace it when the pump price changes.";
    }
  }

  function syncProductOptions() {
    const options = profiles[currency.value].products;
    const previous = product.value;
    product.replaceChildren(...options.map(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      return option;
    }));
    product.value = options.some(([value]) => value === previous) ? previous : options[0][0];
    scenario.disabled = currency.value !== "USD";
    if (scenario.disabled) scenario.value = "current";
    price.value = defaultPrice();
    setPriceNote();
  }

  function convertInput(field, oldUnit, newUnit, toMetricFactor) {
    const value = readNumber(field);
    if (value === null || oldUnit === newUnit) return;
    field.value = (oldUnit === "mi" || oldUnit === "gal"
      ? value * toMetricFactor
      : value / toMetricFactor).toFixed(2);
  }

  function update() {
    const rawDistance = readNumber(distance);
    const rawPrice = readNumber(price);
    const rawUsed = fuelUsed.value.trim() === "" ? null : readNumber(fuelUsed);
    const status = byId("fuel-calculator-status");
    const distanceLabel = distanceUnit.value === "mi" ? "mile" : "km";
    const volumeLabel = fuelUsedUnit.value === "gal" ? "gallons" : "liters";
    document.querySelectorAll("[data-fuel-distance-label]").forEach((node) => {
      node.textContent = distanceLabel;
    });
    document.querySelectorAll("[data-fuel-volume-label]").forEach((node) => {
      node.textContent = volumeLabel;
    });

    if (rawDistance === null || rawDistance <= 0 || rawPrice === null ||
        (rawUsed === null && fuelUsed.value.trim() !== "") || (rawUsed !== null && rawUsed <= 0)) {
      status.textContent = "Enter a positive distance and valid fuel price. If you add fuel used, enter a positive amount.";
      ["fuel-average-kml", "fuel-average-mpg", "fuel-average-l100", "fuel-needed", "trip-cost", "cost-per-distance", "monthly-cost", "monthly-volume"].forEach((id) => {
        byId(id).textContent = "—";
      });
      return;
    }

    const distanceKm = rawDistance * (distanceUnit.value === "mi" ? KM_PER_MILE : 1);
    const monthlyDistanceKm = distanceKm * 22;
    const preset = engineProfiles[enginePreset.value];
    const trafficFactor = trafficFactors[byId("traffic-condition").value];
    const assumedAverageKmL = preset.mixed * trafficFactor;
    const enteredFuelLiters = rawUsed === null
      ? null
      : rawUsed * (fuelUsedUnit.value === "gal" ? US_GALLON_LITERS : 1);
    const averageKmL = enteredFuelLiters === null ? assumedAverageKmL : distanceKm / enteredFuelLiters;
    const tripFuelLiters = enteredFuelLiters === null ? distanceKm / averageKmL : enteredFuelLiters;
    const pricePerLiter = currency.value === "USD" ? rawPrice / US_GALLON_LITERS : rawPrice;
    const tripCost = tripFuelLiters * pricePerLiter;
    const monthlyFuelLiters = monthlyDistanceKm / averageKmL;
    const monthlyCost = monthlyFuelLiters * pricePerLiter;
    const displayedFuel = (liters) => fuelUsedUnit.value === "gal"
      ? `${format(liters / US_GALLON_LITERS, 2)} gal`
      : `${format(liters, 2)} L`;
    const hp = readNumber(horsepower);
    const trafficName = byId("traffic-condition").selectedOptions[0].textContent;

    byId("fuel-average-kml").textContent = `${format(averageKmL, 1)} km/L`;
    byId("fuel-average-mpg").textContent = `${format(averageKmL * MPG_PER_KM_L, 1)} US mpg`;
    byId("fuel-average-l100").textContent = `${format(100 / averageKmL, 1)} L/100 km`;
    byId("fuel-needed").textContent = displayedFuel(tripFuelLiters);
    byId("trip-cost").textContent = formatMoney(tripCost);
    byId("cost-per-distance").textContent = `${formatMoney(tripCost / rawDistance)} / ${distanceLabel}`;
    byId("monthly-cost").textContent = formatMoney(monthlyCost);
    byId("monthly-volume").textContent = displayedFuel(monthlyFuelLiters);
    byId("fuel-average-heading").textContent = enteredFuelLiters === null
      ? "Estimated fuel average"
      : "Measured real-world fuel average";
    byId("fuel-model-summary").textContent = `${preset.cc} · ${hp && hp > 0 ? `${format(hp, 0)} HP` : "HP not entered"} · ${trafficName}`;
    status.textContent = enteredFuelLiters === null
      ? `Scenario estimate. The traffic setting adjusts the mixed-use baseline by ${byId("traffic-condition").value === "highway" ? "+10%" : byId("traffic-condition").value === "heavy" ? "−20%" : "0%"}.`
      : "Measured average uses the distance and fuel amount you entered; the traffic scenario does not change that measured result.";
  }

  currency.addEventListener("change", () => {
    const next = profiles[currency.value];
    convertInput(distance, activeDistanceUnit, next.distance, KM_PER_MILE);
    convertInput(fuelUsed, activeFuelUnit, next.volume, US_GALLON_LITERS);
    distanceUnit.value = next.distance;
    fuelUsedUnit.value = next.volume;
    activeDistanceUnit = next.distance;
    activeFuelUnit = next.volume;
    syncProductOptions();
    update();
  });
  product.addEventListener("change", () => {
    price.value = defaultPrice();
    setPriceNote();
    update();
  });
  scenario.addEventListener("change", () => {
    price.value = defaultPrice();
    setPriceNote();
    update();
  });
  price.addEventListener("input", update);
  distance.addEventListener("input", update);
  distanceUnit.addEventListener("change", () => {
    convertInput(distance, activeDistanceUnit, distanceUnit.value, KM_PER_MILE);
    activeDistanceUnit = distanceUnit.value;
    update();
  });
  fuelUsed.addEventListener("input", update);
  fuelUsedUnit.addEventListener("change", () => {
    convertInput(fuelUsed, activeFuelUnit, fuelUsedUnit.value, US_GALLON_LITERS);
    activeFuelUnit = fuelUsedUnit.value;
    update();
  });
  enginePreset.addEventListener("change", () => {
    horsepower.value = engineProfiles[enginePreset.value].hp;
    update();
  });
  horsepower.addEventListener("input", update);
  byId("traffic-condition").addEventListener("change", update);

  syncProductOptions();
  horsepower.value = engineProfiles[enginePreset.value].hp;
  update();
})();
