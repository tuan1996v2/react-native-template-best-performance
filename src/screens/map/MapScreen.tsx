import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import { ActivityIndicator, Keyboard, ScrollView, Text, type TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import * as Clipboard from 'expo-clipboard';
import AppPress from '@/components/ui/appPress/AppPress';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import { toast } from '@/components/ui/alert/useAlertStore';
import NavigationService from '@/navigation/NavigationService';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { buildLeafletHtml } from './leafletHtml';
import createStyles from './MapScreen.styles';
import {
  fetchRoute,
  formatDistance,
  formatDuration,
  haversineDistanceMeters,
  reverseGeocode,
  searchPlaces,
  type LatLng,
  type MapPlace,
  type RouteResult,
  type TravelMode,
} from './mapService';

type PinSlot = 'A' | 'B';
type MapLayer = 'esri' | 'osm' | 'satellite';

interface PinPoint extends LatLng {
  name: string;
  address: string;
}

const DEFAULT_CENTER: LatLng = { lat: 21.028511, lng: 105.854165 }; // Hồ Gươm, Hà Nội

const MAP_LAYERS: { key: MapLayer; label: string }[] = [
  { key: 'esri', label: 'Đường phố' },
  { key: 'osm', label: 'OSM' },
  { key: 'satellite', label: 'Vệ tinh' },
];

const PRESETS = [
  {
    label: 'HN: Hồ Gươm → Lăng Bác',
    a: { lat: 21.028511, lng: 105.854165, name: 'Hồ Hoàn Kiếm', address: 'Hoàn Kiếm, Hà Nội' },
    b: { lat: 21.036897, lng: 105.834667, name: 'Lăng Chủ tịch', address: 'Ba Đình, Hà Nội' },
  },
  {
    label: 'HCM: Bến Thành → Landmark 81',
    a: { lat: 10.772517, lng: 106.698021, name: 'Chợ Bến Thành', address: 'Quận 1, TP.HCM' },
    b: { lat: 10.795047, lng: 106.721853, name: 'Landmark 81', address: 'Bình Thạnh, TP.HCM' },
  },
];

const TRAVEL_MODES: { key: TravelMode; label: string }[] = [
  { key: 'driving', label: 'Ô tô' },
  { key: 'cycling', label: 'Xe đạp' },
  { key: 'foot', label: 'Đi bộ' },
];

const MapScreen = () => {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const mode = useThemeStore(state => state.mode);
  const isDark = mode === 'dark';
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  const webViewRef = useRef<WebView<Record<string, unknown>>>(null);
  const searchInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const mapReadyRef = useRef(false);

  const [activeSlot, setActiveSlot] = useState<PinSlot>('A');
  const [travelMode, setTravelMode] = useState<TravelMode>('driving');
  const [mapLayer, setMapLayer] = useState<MapLayer>('esri');
  const [pinA, setPinA] = useState<PinPoint | null>(null);
  const [pinB, setPinB] = useState<PinPoint | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [isRouting, setIsRouting] = useState(false);
  const [isSheetExpanded, setIsSheetExpanded] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MapPlace[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState<'idle' | 'empty' | 'error'>('idle');
  const [searchDiag, setSearchDiag] = useState('');
  const pinARef = useRef<PinPoint | null>(null);
  pinARef.current = pinA;

  const dismissKeyboard = useCallback(() => {
    searchInputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  const topOverlayInsetStyle = useMemo(() => ({ paddingTop: insets.top + vs(8) }), [insets.top]);
  const bottomInsetStyle = useMemo(
    () => ({ paddingBottom: Math.max(insets.bottom, vs(10)) }),
    [insets.bottom],
  );

  const initialHtml = useMemo(
    () => buildLeafletHtml(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng, isDark),
    // Chỉ tạo HTML 1 lần để WebView không reload khi đổi theme; theme đổi qua __MAP_API__.setTheme
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const inject = useCallback((script: string) => {
    if (!mapReadyRef.current) return;
    webViewRef.current?.injectJavaScript(`${script}; true;`);
  }, []);

  // Đồng bộ Dark / Light tile tức thì không reload WebView
  useEffect(() => {
    inject(`window.__MAP_API__ && window.__MAP_API__.setTheme(${isDark ? 'true' : 'false'})`);
  }, [isDark, inject]);

  // Debounced parallel search với Nominatim / Photon / Open-Meteo (Free)
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setSearchStatus('idle');
      setSearchDiag('');
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    setSearchStatus('idle');

    const timer = setTimeout(async () => {
      try {
        const bias = pinARef.current ?? DEFAULT_CENTER;
        const res = await searchPlaces(q, bias, controller.signal);
        if (!controller.signal.aborted) {
          setSearchResults(res.places);
          setSearchDiag(res.errorSummary ?? '');
          if (res.places.length > 0) {
            setSearchStatus('idle');
          } else {
            setSearchStatus(res.allFailed ? 'error' : 'empty');
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setSearchResults([]);
          setSearchDiag(err instanceof Error ? err.message : 'Network error');
          setSearchStatus('error');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  // Tự động gọi OSRM vẽ tuyến đường khi có đủ điểm A và B
  useEffect(() => {
    if (!pinA || !pinB) {
      setRoute(null);
      inject('window.__MAP_API__ && window.__MAP_API__.clearRoute()');
      return;
    }

    const controller = new AbortController();
    setIsRouting(true);

    fetchRoute(pinA, pinB, travelMode, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        setRoute(result);
        const straight = [
          [pinA.lat, pinA.lng],
          [pinB.lat, pinB.lng],
        ];
        if (result) {
          inject(
            `window.__MAP_API__ && window.__MAP_API__.drawRoute(${JSON.stringify(
              result.coordinates,
            )}, ${JSON.stringify(straight)})`,
          );
        } else {
          inject(
            `window.__MAP_API__ && window.__MAP_API__.drawRoute([], ${JSON.stringify(straight)})`,
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRoute(null);
          const straight = [
            [pinA.lat, pinA.lng],
            [pinB.lat, pinB.lng],
          ];
          inject(
            `window.__MAP_API__ && window.__MAP_API__.drawRoute([], ${JSON.stringify(straight)})`,
          );
          toast.warning('Không tìm được tuyến đường OSRM, đang hiển thị khoảng cách chim bay.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsRouting(false);
      });

    return () => controller.abort();
  }, [pinA, pinB, travelMode, inject]);

  const placePin = useCallback(
    async (slot: PinSlot, coord: LatLng, presetInfo?: { name: string; address: string }) => {
      const setter = slot === 'A' ? setPinA : setPinB;
      const initialName = presetInfo?.name ?? 'Đang lấy tên địa điểm...';
      const initialAddress =
        presetInfo?.address ?? `${coord.lat.toFixed(5)}, ${coord.lng.toFixed(5)}`;

      setter({ ...coord, name: initialName, address: initialAddress });
      inject(
        `window.__MAP_API__ && window.__MAP_API__.setMarker(${JSON.stringify(slot)}, ${
          coord.lat
        }, ${coord.lng}, ${JSON.stringify(initialName)})`,
      );

      if (!presetInfo) {
        const geo = await reverseGeocode(coord);
        setter({ ...coord, name: geo.name, address: geo.address });
        inject(
          `window.__MAP_API__ && window.__MAP_API__.setMarker(${JSON.stringify(slot)}, ${
            coord.lat
          }, ${coord.lng}, ${JSON.stringify(geo.name)})`,
        );
      }
    },
    [inject],
  );

  const handleSelectPlace = useCallback(
    (place: MapPlace) => {
      dismissKeyboard();
      setSearchQuery('');
      setSearchResults([]);
      hapticFeedback.selection();
      placePin(
        activeSlot,
        { lat: place.lat, lng: place.lng },
        { name: place.name, address: place.address },
      );
      inject(`window.__MAP_API__ && window.__MAP_API__.flyTo(${place.lat}, ${place.lng}, 15)`);
      if (activeSlot === 'A' && !pinB) {
        setActiveSlot('B');
      }
    },
    [activeSlot, dismissKeyboard, pinB, placePin, inject],
  );

  const handleApplyPreset = useCallback(
    (preset: (typeof PRESETS)[number]) => {
      dismissKeyboard();
      hapticFeedback.selection();
      placePin('A', { lat: preset.a.lat, lng: preset.a.lng }, preset.a);
      placePin('B', { lat: preset.b.lat, lng: preset.b.lng }, preset.b);
    },
    [dismissKeyboard, placePin],
  );

  const handleSelectLayer = useCallback(
    (layer: MapLayer) => {
      dismissKeyboard();
      hapticFeedback.selection();
      setMapLayer(layer);
      inject(`window.__MAP_API__ && window.__MAP_API__.setMapLayer(${JSON.stringify(layer)})`);
    },
    [dismissKeyboard, inject],
  );

  const handleReset = useCallback(() => {
    dismissKeyboard();
    hapticFeedback.light();
    setPinA(null);
    setPinB(null);
    setRoute(null);
    setActiveSlot('A');
    setIsSheetExpanded(true);
    inject(
      'window.__MAP_API__ && (window.__MAP_API__.removeMarker("A"), window.__MAP_API__.removeMarker("B"), window.__MAP_API__.clearRoute())',
    );
  }, [dismissKeyboard, inject]);

  const handleCopyCoords = useCallback(async (slot: PinSlot, pin: PinPoint) => {
    const text = `${pin.lat.toFixed(6)}, ${pin.lng.toFixed(6)}`;
    await Clipboard.setStringAsync(text);
    hapticFeedback.success();
    toast.success(`Đã sao chép toạ độ điểm ${slot}: ${text}`);
  }, []);

  const handleFocusPin = useCallback(
    (slot: PinSlot, pin: PinPoint) => {
      dismissKeyboard();
      setActiveSlot(slot);
      inject(`window.__MAP_API__ && window.__MAP_API__.flyTo(${pin.lat}, ${pin.lng}, 15)`);
    },
    [dismissKeyboard, inject],
  );

  const handleWebViewMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data) as {
          type: string;
          slot?: PinSlot;
          layer?: MapLayer;
          lat?: number;
          lng?: number;
        };

        if (msg.type === 'MAP_READY') {
          mapReadyRef.current = true;
          inject(`window.__MAP_API__ && window.__MAP_API__.setTheme(${isDark ? 'true' : 'false'})`);
          return;
        }

        if (msg.type === 'TILE_FALLBACK' && msg.layer) {
          setMapLayer(msg.layer);
          return;
        }

        if (msg.type === 'MAP_INTERACT' || msg.type === 'MARKER_CLICK') {
          dismissKeyboard();
          return;
        }

        if (msg.type === 'MAP_CLICK' && msg.lat != null && msg.lng != null) {
          dismissKeyboard();
          hapticFeedback.light();
          placePin(activeSlot, { lat: msg.lat, lng: msg.lng });
          if (activeSlot === 'A' && !pinB) {
            setActiveSlot('B');
          }
          return;
        }

        if (msg.type === 'MARKER_DRAG' && msg.slot && msg.lat != null && msg.lng != null) {
          dismissKeyboard();
          hapticFeedback.selection();
          placePin(msg.slot, { lat: msg.lat, lng: msg.lng });
        }
      } catch {
        // Ignore malformed messages
      }
    },
    [activeSlot, dismissKeyboard, isDark, pinB, placePin, inject],
  );

  const straightMeters = useMemo(() => {
    if (!pinA || !pinB) return 0;
    return haversineDistanceMeters(pinA, pinB);
  }, [pinA, pinB]);

  const showDropdown =
    searchQuery.trim().length >= 2 &&
    (isSearching || searchResults.length > 0 || searchStatus !== 'idle');

  return (
    <AppScreen edges={[]} backgroundColor={theme.background}>
      <View style={styles.root} onTouchStart={dismissKeyboard}>
        {/* Full-Screen Interactive Map (Google Maps / Apple Maps Style) */}
        <WebView<Record<string, unknown>>
          ref={webViewRef}
          source={{ html: initialHtml, baseUrl: 'https://tuancore.app/' }}
          style={styles.webview}
          onMessage={handleWebViewMessage}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
        />

        {/* Floating Top Search Bar + Quick Action Pills */}
        <View style={[styles.topOverlay, topOverlayInsetStyle]} pointerEvents="box-none">
          <View style={styles.searchRow}>
            <AppPress style={styles.backBtn} onPress={NavigationService.back}>
              <Text style={styles.backBtnText}>←</Text>
            </AppPress>
            <AppInputSearch
              ref={searchInputRef}
              containerStyle={styles.searchInputWrap}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={`Tìm điểm ${activeSlot} (vd: Cầu Giấy, 21.02,105.85)...`}
              returnKeyType="search"
              onSubmitEditing={dismissKeyboard}
            />
          </View>

          {showDropdown ? (
            <View style={styles.dropdown}>
              {isSearching ? (
                <View style={styles.dropdownItem}>
                  <ActivityIndicator size="small" color={theme.primary} />
                </View>
              ) : searchResults.length > 0 ? (
                <ScrollView keyboardShouldPersistTaps="handled">
                  {searchResults.map(place => (
                    <AppPress
                      key={place.id}
                      style={styles.dropdownItem}
                      onPress={() => handleSelectPlace(place)}>
                      <Text style={styles.dropdownTitle} numberOfLines={1}>
                        {place.name}
                      </Text>
                      <Text style={styles.dropdownSub} numberOfLines={1}>
                        {place.address}
                      </Text>
                    </AppPress>
                  ))}
                </ScrollView>
              ) : (
                <View style={styles.dropdownItem}>
                  <Text style={styles.dropdownTitle}>
                    {searchStatus === 'error'
                      ? 'Không kết nối được dịch vụ tìm kiếm.'
                      : 'Không tìm thấy địa điểm phù hợp.'}
                  </Text>
                  {Boolean(searchDiag) && (
                    <Text style={styles.dropdownSub} numberOfLines={2}>
                      {searchDiag}
                    </Text>
                  )}
                </View>
              )}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.chipsScroll}
              contentContainerStyle={styles.chipsContent}>
              <AppPress
                style={[styles.chip, activeSlot === 'A' && styles.chipActiveA]}
                onPress={() => setActiveSlot('A')}>
                <View style={styles.dotA} />
                <Text style={[styles.chipText, activeSlot === 'A' && styles.chipTextActiveA]}>
                  Ghim A
                </Text>
              </AppPress>
              <AppPress
                style={[styles.chip, activeSlot === 'B' && styles.chipActiveB]}
                onPress={() => setActiveSlot('B')}>
                <View style={styles.dotB} />
                <Text style={[styles.chipText, activeSlot === 'B' && styles.chipTextActiveB]}>
                  Ghim B
                </Text>
              </AppPress>
              {MAP_LAYERS.map(layer => {
                const active = mapLayer === layer.key;
                return (
                  <AppPress
                    key={layer.key}
                    style={[styles.chip, active && styles.chipActivePrimary]}
                    onPress={() => handleSelectLayer(layer.key)}>
                    <Text style={[styles.chipText, active && styles.chipTextActiveLight]}>
                      {layer.label}
                    </Text>
                  </AppPress>
                );
              })}
              {PRESETS.map(p => (
                <AppPress key={p.label} style={styles.chip} onPress={() => handleApplyPreset(p)}>
                  <Text style={styles.chipText}>{p.label}</Text>
                </AppPress>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Floating Right Zoom / Fit / Reset Controls */}
        <View style={styles.floatingControls}>
          <AppPress
            style={styles.mapCtrlBtn}
            onPress={() => inject('window.__MAP_API__ && window.__MAP_API__.zoomIn()')}>
            <Text style={styles.mapCtrlText}>+</Text>
          </AppPress>
          <AppPress
            style={styles.mapCtrlBtn}
            onPress={() => inject('window.__MAP_API__ && window.__MAP_API__.zoomOut()')}>
            <Text style={styles.mapCtrlText}>−</Text>
          </AppPress>
          <AppPress
            style={styles.mapCtrlBtn}
            onPress={() => inject('window.__MAP_API__ && window.__MAP_API__.fitAll()')}>
            <Text style={styles.mapCtrlText}>[ ]</Text>
          </AppPress>
          {(pinA || pinB) && (
            <AppPress style={styles.mapCtrlBtn} onPress={handleReset}>
              <Text style={styles.mapCtrlText}>✕</Text>
            </AppPress>
          )}
        </View>

        {/* Floating Bottom Card (Collapsible, leaves maximum map viewport on small phones) */}
        <View style={[styles.bottomContainer, bottomInsetStyle]} pointerEvents="box-none">
          {!pinA && !pinB ? (
            <View style={styles.hintPill}>
              <Text style={styles.hintText}>
                Chạm bản đồ đặt ghim {activeSlot} · Kéo thả ghim để đổi vị trí
              </Text>
            </View>
          ) : (
            <View style={styles.bottomCard}>
              <View style={styles.sheetHeaderRow}>
                <View style={styles.modeGroup}>
                  {TRAVEL_MODES.map(m => {
                    const active = travelMode === m.key;
                    return (
                      <AppPress
                        key={m.key}
                        style={[styles.modeBtn, active && styles.modeBtnActive]}
                        onPress={() => setTravelMode(m.key)}>
                        <Text style={[styles.modeBtnText, active && styles.modeBtnTextActive]}>
                          {m.label}
                        </Text>
                      </AppPress>
                    );
                  })}
                </View>
                <AppPress
                  style={styles.collapseBtn}
                  onPress={() => setIsSheetExpanded(prev => !prev)}>
                  <Text style={styles.collapseBtnText}>
                    {isSheetExpanded ? 'Thu gọn' : 'Chi tiết'}
                  </Text>
                </AppPress>
              </View>

              {pinA && pinB && (
                <View style={styles.routeStatsRow}>
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>
                      {isRouting ? '...' : route ? formatDistance(route.distanceMeters) : '--'}
                    </Text>
                    <Text style={styles.statLabel}>Thực tế</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>
                      {isRouting ? '...' : route ? formatDuration(route.durationSeconds) : '--'}
                    </Text>
                    <Text style={styles.statLabel}>Thời gian</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>{formatDistance(straightMeters)}</Text>
                    <Text style={styles.statLabel}>Chim bay</Text>
                  </View>
                </View>
              )}

              {isSheetExpanded && pinA && (
                <AppPress style={styles.pinRow} onPress={() => handleFocusPin('A', pinA)}>
                  <View style={styles.dotA} />
                  <View style={styles.pinInfo}>
                    <Text style={styles.pinTitle} numberOfLines={1}>
                      A: {pinA.name}
                    </Text>
                    <Text style={styles.pinCoords} numberOfLines={1}>
                      {pinA.lat.toFixed(5)}, {pinA.lng.toFixed(5)} · {pinA.address}
                    </Text>
                  </View>
                  <AppPress style={styles.copyBtn} onPress={() => handleCopyCoords('A', pinA)}>
                    <Text style={styles.copyBtnText}>Copy</Text>
                  </AppPress>
                </AppPress>
              )}

              {isSheetExpanded && pinB && (
                <AppPress style={styles.pinRow} onPress={() => handleFocusPin('B', pinB)}>
                  <View style={styles.dotB} />
                  <View style={styles.pinInfo}>
                    <Text style={styles.pinTitle} numberOfLines={1}>
                      B: {pinB.name}
                    </Text>
                    <Text style={styles.pinCoords} numberOfLines={1}>
                      {pinB.lat.toFixed(5)}, {pinB.lng.toFixed(5)} · {pinB.address}
                    </Text>
                  </View>
                  <AppPress style={styles.copyBtn} onPress={() => handleCopyCoords('B', pinB)}>
                    <Text style={styles.copyBtnText}>Copy</Text>
                  </AppPress>
                </AppPress>
              )}
            </View>
          )}
        </View>
      </View>
    </AppScreen>
  );
};

export default memo(MapScreen);
