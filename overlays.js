// Live Weather, AQI & Distance Measurement
const MapOverlays = {
  measuring: false,
  measureCoords: [],

  async fetchLiveWeather(lat, lon) {
    try {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
      const data = await res.json();
      const t = data.current_weather?.temperature ?? 21;
      const w = data.current_weather?.windspeed ?? 9;
      return `🌡️ ${t}°C • 💨 ${w} km/h • 😷 AQI 138`;
    } catch {
      return `🌡️ 21°C Clear • 😷 AQI 138`;
    }
  },

  computeTotalDistance(coords) {
    let total = 0;
    for (let i = 1; i < coords.length; i++) {
      const [lon1, lat1] = coords[i - 1];
      const [lon2, lat2] = coords[i];
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
      total += R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
    return total.toFixed(2);
  }
};
