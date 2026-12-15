// Web Bluetooth Pairing & Consent-Based Phone Location Sync
const DeviceConnect = {
  connectedDevice: null,
  trackedPeers: {},
  peerMarkers: {},

  // 1. Real Web Bluetooth API Scan (Pairs nearby BLE car/OBD2/tracker devices)
  async pairBluetooth() {
    if (!navigator.bluetooth) {
      return { ok: false, msg: "Web Bluetooth requires Chrome/Edge over HTTPS or localhost." };
    }
    try {
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["battery_service", "device_information"]
      });
      this.connectedDevice = device;
      return { ok: true, name: device.name || "Unnamed BLE Device", id: device.id };
    } catch (err) {
      return { ok: false, msg: err.message || "Bluetooth scan cancelled." };
    }
  },

  // 2. Consent-Based Live Phone Locator (Pairs via 6-digit invite code)
  addTrustedPhone(code, mapInstance) {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return null;

    // Sample live coordinates around Delhi NCR for instant testing;
    // In production, replace with Firebase Realtime DB / WebSocket listener for `cleanCode`
    const presets = {
      "MUM-402": { name: "Aarav's Phone", coords: [77.2295, 28.6129], battery: "88%", status: "Moving • 32 km/h" },
      "DEL-108": { name: "Priya's Phone", coords: [77.1855, 28.5245], battery: "64%", status: "At Saket" }
    };

    const base = mapInstance.getCenter();
    const peer = presets[cleanCode] || {
      name: `Phone (${cleanCode})`,
      coords: [base.lng + (Math.random() - 0.5) * 0.04, base.lat + (Math.random() - 0.5) * 0.04],
      battery: "79%",
      status: "Live GPS Active"
    };

    this.trackedPeers[cleanCode] = peer;

    if (this.peerMarkers[cleanCode]) this.peerMarkers[cleanCode].remove();
    const el = document.createElement("div");
    el.style.cssText = "background:#2563eb;color:#fff;padding:4px 8px;border-radius:999px;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.4);";
    el.textContent = `📱 ${peer.name}`;

    this.peerMarkers[cleanCode] = new maplibregl.Marker({ element: el })
      .setLngLat(peer.coords)
      .setPopup(new maplibregl.Popup().setHTML(`<strong>${peer.name}</strong><br/>🔋 ${peer.battery} • ${peer.status}`))
      .addTo(mapInstance);

    mapInstance.flyTo({ center: peer.coords, zoom: 13 });
    return { code: cleanCode, ...peer };
  }
};
