let isGlobe = true;
let activeRouteCoords = [];
let parkedMarker = null;

// Initialize 3D WebGL Globe
const map = new maplibregl.Map({
  container: "map",
  style: "https://demotiles.maplibre.org/style.json",
  center: [77.2090, 28.6139],
  zoom: 2.4,
  pitch: 20,
  projection: "globe"
});

map.addControl(new maplibregl.NavigationControl(), "bottom-right");

map.on("style.load", () => {
  if (map.setFog) {
    map.setFog({ range: [0.8, 8], color: "#0f172a", "horizon-blend": 0.15 });
  }
  map.addSource("active-route", {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] }
  });
  map.addLayer({
    id: "active-route-line",
    type: "line",
    source: "active-route",
    paint: { "line-color": "#38bdf8", "line-width": 6, "line-opacity": 0.9 }
  });
});

// Collapse / Expand Bottom Sheet
document.getElementById("drawerToggleBtn").addEventListener("click", () => {
  document.getElementById("sidePanel").classList.toggle("collapsed");
});

// Tabs
document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab, .tab-pane").forEach(el => el.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    document.getElementById("sidePanel").classList.remove("collapsed");
  });
});

// Travel Modes
document.querySelectorAll(".mode-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    NavRouting.currentMode = btn.dataset.mode;
  });
});

// Bluetooth Pairing
async function handleBluetoothConnect() {
  const res = await DeviceConnect.pairBluetooth();
  const badge = document.getElementById("btStatusBadge");
  const quickBtn = document.getElementById("btQuickBtn");
  const info = document.getElementById("btDeviceInfo");

  if (res.ok) {
    badge.textContent = "Connected";
    badge.className = "badge-live";
    quickBtn.textContent = `📶 BT: ${res.name}`;
    quickBtn.classList.add("active");
    info.textContent = `Paired to ${res.name} (ID: ${res.id.slice(0, 8)}...)`;
  } else {
    info.textContent = res.msg;
  }
}
document.getElementById("btConnectBtn").addEventListener("click", handleBluetoothConnect);
document.getElementById("btQuickBtn").addEventListener("click", handleBluetoothConnect);

// Consent-Based Phone Locator
document.getElementById("copyCodeBtn").addEventListener("click", () => {
  navigator.clipboard?.writeText("DEL-849");
  document.getElementById("copyCodeBtn").textContent = "Copied!";
});

document.getElementById("trackFriendBtn").addEventListener("click", () => {
  const code = document.getElementById("friendCodeInput").value;
  const peer = DeviceConnect.addTrustedPhone(code, map);
  if (!peer) return;

  const list = document.getElementById("trackedPhonesList");
  const item = document.createElement("div");
  item.className = "tracked-item";
  item.innerHTML = `<span>📱 <strong>${peer.name}</strong> (${peer.battery})</span><span>${peer.status}</span>`;
  item.onclick = () => map.flyTo({ center: peer.coords, zoom: 14 });
  list.prepend(item);
  document.getElementById("friendCodeInput").value = "";
});

// Globe & 3D Tilt
document.getElementById("toggleGlobeBtn").addEventListener("click", () => {
  isGlobe = !isGlobe;
  map.setProjection({ type: isGlobe ? "globe" : "mercator" });
});
document.getElementById("pitch3dBtn").addEventListener("click", () => {
  map.easeTo({ pitch: map.getPitch() > 30 ? 0 : 60, duration: 700 });
});

// Search
document.getElementById("searchBtn").addEventListener("click", async () => {
  const q = document.getElementById("searchInput").value.trim();
  if (!q) return;
  AppStorage.logHistory(q);

  const coordMatch = q.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (coordMatch) {
    map.flyTo({ center: [parseFloat(coordMatch[2]), parseFloat(coordMatch[1])], zoom: 14 });
    return;
  }

  const coords = await NavRouting.geocode(q);
  if (coords) {
    map.flyTo({ center: coords, zoom: 14 });
    new maplibregl.Popup()
      .setLngLat(coords)
      .setHTML(`<strong>${q}</strong><br/>⭐ 4.7 • Open Now • ♿ Step-Free`)
      .addTo(map);
    const weather = await MapOverlays.fetchLiveWeather(coords[1], coords[0]);
    document.getElementById("envWidget").innerHTML = `<strong>${q}</strong><br/><span class="muted-text">${weather}</span>`;
  }
});

// Turn-by-Turn Navigation
document.getElementById("calcRouteBtn").addEventListener("click", async () => {
  const p1 = await NavRouting.geocode(document.getElementById("startInput").value);
  const stopVal = document.getElementById("stopInput").value.trim();
  const p2 = stopVal ? await NavRouting.geocode(stopVal) : null;
  const p3 = await NavRouting.geocode(document.getElementById("endInput").value);
  if (!p1 || !p3) return;

  const route = await NavRouting.getRoute(p2 ? [p1, p2, p3] : [p1, p3]);
  if (!route) return;

  activeRouteCoords = route.geometry.coordinates;
  map.getSource("active-route").setData({ type: "Feature", geometry: route.geometry });
  map.fitBounds([p1, p3], { padding: 80, pitch: 50 });

  const km = (route.distance / 1000).toFixed(1);
  const mins = Math.round(route.duration / 60);
  const costs = NavRouting.estimateCost(km, parseFloat(document.getElementById("mileageInput").value), document.getElementById("avoidTolls").checked);

  document.getElementById("tripBreakdown").textContent = `Distance: ${km} km | Est: ₹${costs.fuel} + ₹${costs.toll} Toll`;
  document.getElementById("etaText").textContent = `${mins} min • ${km} km`;
  document.getElementById("costText").textContent = `₹${costs.fuel} Fuel • ₹${costs.toll} Toll`;
  document.getElementById("navHud").classList.remove("hidden");
  NavRouting.speak(`Route ready. ${mins} minutes to destination.`);

  clearInterval(NavRouting.navInterval);
  NavRouting.navInterval = setInterval(() => {
    const spd = Math.floor(42 + Math.random() * 24);
    document.getElementById("currSpeed").textContent = spd;
    document.getElementById("flyoverBadge").textContent = `🛣️ Upper Deck • 🚦 Signal: ${Math.floor(5 + Math.random() * 25)}s Green`;
  }, 2500);
});

document.getElementById("stopNavBtn").addEventListener("click", () => {
  clearInterval(NavRouting.navInterval);
  document.getElementById("navHud").classList.add("hidden");
});

// Parked Car, Measure, GPX & Modals
document.getElementById("saveParkBtn").addEventListener("click", () => {
  const c = map.getCenter();
  document.getElementById("parkedStatus").textContent = AppStorage.saveParkedCar(c);
  if (parkedMarker) parkedMarker.remove();
  parkedMarker = new maplibregl.Marker({ color: "#f59e0b" }).setLngLat(c).addTo(map);
});

document.getElementById("measureBtn").addEventListener("click", () => {
  MapOverlays.measuring = !MapOverlays.measuring;
  MapOverlays.measureCoords = [];
  document.getElementById("measureOutput").textContent = MapOverlays.measuring ? "Click points on the globe..." : "Measurement off.";
});

map.on("click", (e) => {
  if (!MapOverlays.measuring) return;
  MapOverlays.measureCoords.push([e.lngLat.lng, e.lngLat.lat]);
  new maplibregl.Marker({ color: "#10b981", scale: 0.7 }).setLngLat(e.lngLat).addTo(map);
  document.getElementById("measureOutput").textContent = `Total: ${MapOverlays.computeTotalDistance(MapOverlays.measureCoords)} km`;
});

document.getElementById("gpxBtn").addEventListener("click", () => {
  AppStorage.exportGPX(activeRouteCoords.length ? activeRouteCoords : [[77.2090, 28.6139], [77.2295, 28.6129]]);
});

function openModal(title, html) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").innerHTML = html;
  document.getElementById("overlayModal").classList.remove("hidden");
}
document.getElementById("closeModalBtn").addEventListener("click", () => document.getElementById("overlayModal").classList.add("hidden"));

document.getElementById("reportHazardBtn").addEventListener("click", () => {
  openModal("⚠️ Report Hazard", `<button class="btn-warning" onclick="alert('Hazard pinned!')">💥 Accident / Closure / Pothole</button>`);
});
document.getElementById("streetViewBtn").addEventListener("click", () => {
  const c = map.getCenter();
  openModal("📷 Street View", `<p>360° Preview at ${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}</p>`);
});
document.getElementById("arWalkBtn").addEventListener("click", () => {
  openModal("📱 AR Walk Mode", `<div style="text-align:center;padding:20px;"><h1>⬆️</h1><p>Walk straight 120m</p></div>`);
});

document.getElementById("incognitoBtn").addEventListener("click", (e) => {
  const on = AppStorage.toggleIncognito();
  e.target.classList.toggle("active", on);
  e.target.textContent = on ? "🕵️ Incognito: ON" : "🕵️ Incognito";
});
document.getElementById("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("theme-dark");
  document.body.classList.toggle("theme-light");
});
document.getElementById("driveModeBtn").addEventListener("click", () => document.body.classList.toggle("drive-mode"));
document.getElementById("offlineDownloadBtn").addEventListener("click", () => {
  document.getElementById("offlineStatus").textContent = "Offline PWA Cache: Region Saved!";
});
document.getElementById("clearHistoryBtn").addEventListener("click", () => AppStorage.clearHistory());

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
