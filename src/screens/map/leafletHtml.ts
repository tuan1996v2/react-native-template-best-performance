export const buildLeafletHtml = (initialLat: number, initialLng: number, isDark: boolean) => `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; overflow: hidden; background: ${
      isDark ? '#0F172A' : '#F1F5F9'
    }; }
    /* Dark theme thuần CSS trên tile gốc — 100% Free, không phụ thuộc CartoDB API key */
    .dark-tiles {
      filter: invert(92%) hue-rotate(180deg) brightness(95%) contrast(90%);
    }
    .custom-pin {
      width: 30px;
      height: 30px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 4px 10px rgba(0,0,0,0.35);
    }
    .custom-pin span {
      transform: rotate(45deg);
      color: #FFFFFF;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-weight: 800;
      font-size: 13px;
      line-height: 1;
    }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.7; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function () {
      // Toàn bộ tile miễn phí 100%, không cần API key hay đăng ký tài khoản:
      // - Esri World Street Map: CDN nhanh toàn cầu, hỗ trợ tốt WebView, chi tiết đường VN
      // - OpenStreetMap Standard: dự phòng tự động nếu Esri lỗi
      // - Esri World Imagery: lớp vệ tinh miễn phí
      var LAYERS = {
        esri: {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
          attribution: '&copy; Esri, HERE, Garmin, OSM'
        },
        osm: {
          url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          attribution: '&copy; OpenStreetMap contributors'
        },
        satellite: {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          attribution: '&copy; Esri World Imagery'
        }
      };

      var currentDark = ${isDark ? 'true' : 'false'};
      var currentStyle = 'esri';
      var errorCount = 0;

      var map = L.map('map', {
        zoomControl: false,
        attributionControl: true
      }).setView([${initialLat}, ${initialLng}], 14);

      var tileLayer = L.tileLayer(LAYERS.esri.url, {
        maxZoom: 19,
        attribution: LAYERS.esri.attribution
      }).addTo(map);

      function syncTileFilter() {
        var pane = map.getPane('tilePane');
        if (!pane) return;
        if (currentDark && currentStyle !== 'satellite') {
          pane.classList.add('dark-tiles');
        } else {
          pane.classList.remove('dark-tiles');
        }
      }
      syncTileFilter();

      // Tự động fallback sang OSM nếu tile primary gặp lỗi mạng
      tileLayer.on('tileerror', function () {
        errorCount++;
        if (errorCount >= 4 && currentStyle === 'esri') {
          currentStyle = 'osm';
          errorCount = 0;
          tileLayer.setUrl(LAYERS.osm.url);
          syncTileFilter();
          post({ type: 'TILE_FALLBACK', layer: 'osm' });
        }
      });

      var markers = { A: null, B: null };
      var routeLine = null;
      var straightLine = null;

      function post(payload) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }

      function createPinIcon(label, color) {
        return L.divIcon({
          className: '',
          html: '<div class="custom-pin" style="background:' + color + ';"><span>' + label + '</span></div>',
          iconSize: [30, 30],
          iconAnchor: [15, 30],
          popupAnchor: [0, -30]
        });
      }

      map.on('click', function (e) {
        post({ type: 'MAP_CLICK', lat: e.latlng.lat, lng: e.latlng.lng });
      });
      map.on('mousedown', function () {
        post({ type: 'MAP_INTERACT' });
      });
      map.on('dragstart', function () {
        post({ type: 'MAP_INTERACT' });
      });

      window.__MAP_API__ = {
        setTheme: function (dark) {
          currentDark = !!dark;
          document.body.style.background = currentDark ? '#0F172A' : '#F1F5F9';
          syncTileFilter();
        },
        setMapLayer: function (styleKey) {
          if (!LAYERS[styleKey]) return;
          currentStyle = styleKey;
          errorCount = 0;
          tileLayer.setUrl(LAYERS[styleKey].url);
          syncTileFilter();
        },
        setMarker: function (slot, lat, lng, title) {
          var color = slot === 'A' ? '#4F46E5' : '#EF4444';
          if (markers[slot]) {
            markers[slot].setLatLng([lat, lng]);
          } else {
            var m = L.marker([lat, lng], {
              icon: createPinIcon(slot, color),
              draggable: true
            }).addTo(map);
            m.on('dragend', function (ev) {
              var pos = ev.target.getLatLng();
              post({ type: 'MARKER_DRAG', slot: slot, lat: pos.lat, lng: pos.lng });
            });
            m.on('click', function () {
              post({ type: 'MARKER_CLICK', slot: slot, lat: m.getLatLng().lat, lng: m.getLatLng().lng });
            });
            markers[slot] = m;
          }
          if (title) {
            markers[slot].bindPopup('<b>Điểm ' + slot + '</b><br/>' + title);
          }
        },
        removeMarker: function (slot) {
          if (markers[slot]) {
            map.removeLayer(markers[slot]);
            markers[slot] = null;
          }
        },
        drawRoute: function (coords, straightPair) {
          if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
          if (straightLine) { map.removeLayer(straightLine); straightLine = null; }
          if (straightPair && straightPair.length === 2) {
            straightLine = L.polyline(straightPair, {
              color: '#94A3B8',
              weight: 2.5,
              dashArray: '6, 8',
              opacity: 0.85
            }).addTo(map);
          }
          if (coords && coords.length > 1) {
            routeLine = L.polyline(coords, {
              color: '#4F46E5',
              weight: 5,
              opacity: 0.94,
              lineCap: 'round',
              lineJoin: 'round'
            }).addTo(map);
            map.fitBounds(routeLine.getBounds(), { padding: [54, 54] });
          } else if (straightPair && straightPair.length === 2) {
            map.fitBounds(L.latLngBounds(straightPair), { padding: [54, 54] });
          }
        },
        clearRoute: function () {
          if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
          if (straightLine) { map.removeLayer(straightLine); straightLine = null; }
        },
        flyTo: function (lat, lng, zoom) {
          map.flyTo([lat, lng], zoom || 15, { duration: 0.6 });
        },
        fitAll: function () {
          var pts = [];
          if (markers.A) pts.push(markers.A.getLatLng());
          if (markers.B) pts.push(markers.B.getLatLng());
          if (pts.length === 2) {
            map.fitBounds(L.latLngBounds(pts), { padding: [56, 56] });
          } else if (pts.length === 1) {
            map.flyTo(pts[0], 15, { duration: 0.5 });
          }
        },
        zoomIn: function () { map.zoomIn(); },
        zoomOut: function () { map.zoomOut(); }
      };

      post({ type: 'MAP_READY' });
    })();
  </script>
</body>
</html>
`;
