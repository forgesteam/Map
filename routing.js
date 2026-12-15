// Multi-Stop OSRM Routing, Voice Prompts & Cost Estimator
const NavRouting = {
  currentMode: "car",
  navInterval: null,

  speak(text) {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  },

  async geocode(query) {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`);
    const data = await res.json();
    return data?.[0] ? [parseFloat(data[0].lon), parseFloat(data[0].lat)] : null;
  },

  async getRoute(coordsList) {
    const profile = this.currentMode === "walk" ? "foot" : (this.currentMode === "bike" ? "bike" : "driving");
    const str = coordsList.map(c => `${c[0]},${c[1]}`).join(";");
    const res = await fetch(`https://router.project-osrm.org/route/v1/${profile}/${str}?overview=full&geometries=geojson&steps=true`);
    const data = await res.json();
    return data.routes?.[0] || null;
  },

  estimateCost(km, mileage, avoidTolls) {
    const rate = this.currentMode === "ev" ? 12 : 102;
    const fuel = Math.round((km / (mileage || 15)) * rate);
    const toll = avoidTolls || this.currentMode !== "car" ? 0 : Math.round(km * 2.5);
    return { fuel, toll };
  }
};
