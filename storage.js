// Offline Storage, GPX, Parked Car & Incognito Privacy
const AppStorage = {
  incognito: false,

  toggleIncognito() {
    this.incognito = !this.incognito;
    return this.incognito;
  },

  saveParkedCar(lngLat) {
    if (this.incognito) return "Incognito ON: Not saved.";
    localStorage.setItem("parked_car", JSON.stringify({ lng: lngLat.lng, lat: lngLat.lat }));
    return `Pinned at ${lngLat.lat.toFixed(4)}, ${lngLat.lng.toFixed(4)}`;
  },

  logHistory(place) {
    if (this.incognito) return;
    const list = JSON.parse(localStorage.getItem("loc_history") || "[]");
    list.unshift({ place, time: new Date().toLocaleTimeString() });
    localStorage.setItem("loc_history", JSON.stringify(list.slice(0, 20)));
  },

  clearHistory() {
    localStorage.removeItem("loc_history");
    localStorage.removeItem("parked_car");
  },

  exportGPX(coords) {
    const pts = coords.map(c => `<trkpt lat="${c[1]}" lon="${c[0]}"></trkpt>`).join("\n");
    const gpx = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1"><trk><name>GlobeNav</name><trkseg>${pts}</trkseg></trk></gpx>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([gpx], { type: "application/gpx+xml" }));
    a.download = "globenav-track.gpx";
    a.click();
  }
};
