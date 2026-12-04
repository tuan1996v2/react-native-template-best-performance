# TODO — Roadmap Tối Ưu, Nợ Kỹ Thuật & Rủi Ro

> **Nhánh hiện tại:** `upgrade/rn-0.88.1-expo-sdk-58` (React Native `0.88.1` + React `19.3.0` + Expo Modules SDK 58 + Reanimated `4.8.0` + Nitro Modules `0.37.2`).
>
> File này ghi nhận toàn bộ **rủi ro sau nâng cấp**, **nợ kỹ thuật tồn đọng**, và **lộ trình tối ưu P0 → P1 → P2** để triển khai cuốn chiếu từng bước sau khi merge nhánh nâng cấp.

---

## ⚠️ 1. Rủi ro cần theo dõi sau khi nâng lên RN `0.88.1` + Expo SDK 58

- [ ] **React Navigation v8 Alpha (`8.0.0-alpha.51` / `native-stack@alpha.59`) & `react-native-video@7.0.0-rc.0`:**
  - *Rủi ro:* Đang ở kênh pre-release (`alpha` / `rc`), API có thể đổi nhẹ trước khi lên stable.
  - *Hành động:* Theo dõi release notes và chốt lên bản `stable` ngay khi React Navigation v8 & RN Video v7 phát hành chính thức.
- [ ] **iOS `SceneDelegate.swift` + Firebase + BootSplash:**
  - *Rủi ro:* RN `0.88.1` chuyển khởi tạo `UIWindow` sang `SceneDelegate.swift` (yêu cầu của iOS 27 / `UIScene` lifecycle). Cần test thực tế cold launch (BootSplash fade), Deep Link / Universal Link (`RCTLinkingManager.scene`), và Push Notification mở app từ trạng thái killed/background.
- [ ] **Android AGP 9 + Gradle 9.4.1 (`compileSdk 37`) + `edgeToEdgeEnabled=true`:**
  - *Rủi ro:* Đang bật 2 cờ opt-out tạm thời trong `android/gradle.properties` (`android.builtInKotlin=false`, `android.newDsl=false` — sẽ bị gỡ ở AGP 10). Đồng thời `edgeToEdgeEnabled=true` có thể làm lệch padding status bar / bottom bar ở một số màn hình chưa bọc `AppScreen`.
  - *Hành động:* Rà soát giao diện các màn hình trên Android 15/16+ (đặc biệt `CameraScreen`, `QrScanScreen`, `DetailScreen`, `StoryScreen`).
- [ ] **`react-native-gesture-handler` v3 (`3.5.1`) & `react-native-reanimated-carousel` v5 (`5.2.2`):**
  - *Rủi ro:* Nâng major version từ v2 → v3 và v4 → v5. Cần test lại thao tác vuốt (`SwipeableScreen`, `SuperBanner`, `SuperGallery`, kéo thả `FpsHUD` & bóng nổi `RequestsInspector`).
- [ ] **`@react-native-firebase/*` v27 (`27.2.0`) & `expo-notifications`:**
  - *Rủi ro:* RNFB v27 chuyển sang **SwiftPM (`firebase-ios-sdk`)** nên `ios/Podfile` đã đổi sang `use_frameworks! :linkage => :dynamic` và nâng iOS deployment target lên `16.4` (yêu cầu của Expo SDK 58). Đã chuyển local foreground notification từ `@notifee/react-native` sang `expo-notifications@58`.
  - *Hành động:* Build thực tế Xcode target `template` để xác nhận dynamic linkage tương thích hoàn toàn với `react-native-worklets@0.14.1`, và test notification channel Android + tap action trên thiết bị thật.
- [ ] **Android Gradle 9.4.1 offline cache & `react-native-nitro-image`:**
  - *Lưu ý:* `react-native-nitro-image@0.15.2` được giữ lại vì `react-native-vision-camera@5.2.5` phụ thuộc native vào `NitroImage` podspec (sẽ gắn kèm vào module `camera` khi làm CLI `yarn modules:prune`).
  - *Lưu ý môi trường:* Máy dev đang có `~/.gradle/init.d/offline.gradle` nên cần tạm tắt offline mode cho lần sync Gradle 9.4.1 đầu tiên để tải `foojay-resolver-convention:1.0.0` & AGP 9 artifacts.

---

## 🔥 2. Nợ kỹ thuật & Bug lõi (Phase P0 — Ưu tiên xử lý ngay tiếp theo)

### A. TypeScript, Lint & Testing Quality Gate
- [ ] Fix sạch toàn bộ lỗi `npx tsc --noEmit` (strict TypeScript API mặc định trên RN 0.88):
  - `src/navigation/AppNavigation.tsx` & `src/navigation/NavigationService.ts` (khai báo param types chuẩn, hết lỗi `TS2345`).
  - `src/components/ui/appTextInput/AppTextInput.tsx` (`StyleSheet.create`), `AppInputSearch.tsx` (thiếu import `IconSearch`/`IconClose`, sai kiểu `onSubmitEditing`).
  - `src/components/ui/iconButton/IconButton.tsx` (sai đường dẫn `./BlurContainer` → `../blurContainer/BlurContainer`).
  - `src/components/ui/recordingTimer/RecordingTimer.tsx` & `src/components/ui/toast/ChatToastContainer.tsx`.
  - Các màn hình `DetailScreen`, `CameraScreen`, `ChatDemoScreen`, `ChatRoomScreen`, `ChatSimulatorScreen`, `ComponentGalleryScreen`, `HomeScreen`.
- [ ] Cấu hình `jest.setup.ts` mock các native modules (`react-native-keyboard-controller`, `reanimated`, `gesture-handler`, `mmkv` dùng `createMockMMKV`, `expo-*`, `firebase`) để `yarn test` pass 100%.
- [ ] Bổ sung `npx tsc --noEmit`, `yarn lint:check`, và `yarn test` vào `.github/workflows/ci.yml` (hiện CI đang bỏ lọt lỗi TS và không chạy test).
- [ ] Bật rule `simple-import-sort` trong `eslint.config.mjs` (đã cài plugin nhưng chưa cấu hình).

### B. Bug hiệu năng & kiến trúc lõi
- [ ] **`FpsHUD.tsx` chạy `useFrameCallback` ngay cả ở Production:** Di chuyển guard `__DEV__` lên `AppProvider.tsx` (`{__DEV__ && <FpsHUD />}`), bỏ `<GestureHandlerRootView>` lồng thừa trong `FpsHUD`, thay `Clipboard` deprecated từ `'react-native'`.
- [ ] **Trùng `<KeyboardProvider>`:** Xóa `<KeyboardProvider>` thừa ở `App.tsx` (đã bọc trong `AppProvider.tsx`).
- [ ] **`AppProvider.tsx`:** Xóa `LogBox.ignoreAllLogs(true)` (che giấu warning quan trọng); chỉ mount `<ButtonSwitchTheme />` ở `__DEV__` (không đè UI production).
- [ ] **`Responsive.ts` double-scale font:** Bỏ `* PixelRatio.getFontScale()` trong `fs()` (vì `<Text>` của RN đã tự nhân `fontScale`, nhân thêm sẽ vỡ layout khi user bật cỡ chữ lớn).
- [ ] **`useStyles.ts` gọi `StyleSheet.create` 2 lần:** Bỏ bọc `StyleSheet.create` thừa ở `useStyles.ts` (đã gọi trong từng file `*.styles.ts`).
- [ ] **`AppTextInput.tsx` stale closure:** Bỏ custom `arePropsEqual` đang bỏ qua `onChangeText` / `label` / `placeholder`.
- [ ] **`Countdown.tsx`:** Không đọc `timeString.value` trong lúc render (`defaultValue`), bỏ `'worklet'` vô nghĩa trong `setInterval`.
- [ ] **`useLoadingStore.ts`:** Chuyển từ boolean `isLoading` sang ref-counter `loadingCount` để không tắt sớm khi nhiều API chạy song song.
- [ ] **`fcmService.ts`:** Đưa background message handler lên top-level `index.js`, lazy-init `getMessaging()`, trả về hàm `unsubscribe` cleanup, bỏ điều hướng tới `'NotificationScreen'` không tồn tại.
- [ ] **`scripts/genScreen.js`:** Sửa lỗi chèn route mới lên **đầu** `MainStack` (cướp trang chủ) và bỏ prop `isPaddingBottom` không tồn tại trên `AppScreen`.

### C. Vệ sinh Repo & Bảo mật
- [ ] Xóa các file rác đang được tracked: `package-lock.json` (trùng với `yarn.lock`), `lint_output.txt`, `.intlayer/`, `src/components/ui/OTP/demo.gif`.
- [ ] Dọn tên/URL dự án cũ trong `package.json` (`Mandala-Purchasing`, `mandalapurchasing.xcworkspace`) và `src/env/scripts/environments/` (`10.0.0.80`, `fourier.group`, `vinnet.vn`); sửa `production.txt` về `ENV = 'production'` + thêm dấu `;`.
- [ ] Chuyển `google-services.json` và `GoogleService-Info.plist` thành file `.example` + thêm file thật vào `.gitignore`.
- [ ] Gỡ bỏ toàn bộ ký tự emoji khỏi `src/i18n/locales/vi.json` & `en.json` (tuân thủ quy tắc chống lỗi font `?` trên Android).
- [ ] Di chuyển `src/components/ui/appTextInput/TmpMultiInput.tsx` về đúng thư mục `src/screens/`.

---

## ⚡ 3. Phase P1 — Tối Ưu Hiệu Năng Tối Đa

- [ ] **Kích hoạt MMKV v4 Nitro (`src/storage/mmkv.ts`):** Dùng `createMMKV()` + Zustand `StateStorage` persist đồng bộ cho `useThemeStore`, ngôn ngữ `i18n` (nhớ lựa chọn khi mở lại app), và `useAuthStore`.
- [ ] **React Compiler (React 19) + Strip `console.log`:** Bật `babel-plugin-react-compiler` trong `babel.config.js`, thêm `babel-plugin-transform-remove-console` cho production, tạo `src/utils/logger.ts`.
- [ ] **Tối ưu Android/iOS Release Build:**
  - Bật `enableProguardInReleaseBuilds = true` & `shrinkResources true` trong `android/app/build.gradle`, cấu hình release signing qua env/keystore properties.
  - Mở lại đầy đủ ABIs cho debug (`armeabi-v7a,arm64-v8a,x86,x86_64`) trong `android/gradle.properties` để không crash emulator x86_64.
  - Thêm `android:maxSdkVersion="32"` cho `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` trong `AndroidManifest.xml`.
- [ ] **Responsive động:** Thêm hook `useResponsive()` lắng nghe `useWindowDimensions()` cho tablet/foldable/xoay màn hình.

---

## 🏗️ 4. Phase P2 — Chuẩn Hóa Production Starter Template & Modular CLI

- [ ] **Network & Server State Layer:**
  - Hoàn thiện `src/api/apiClient.ts`: gắn `baseURL` từ env, đính `Authorization: Bearer`, xử lý **401 Refresh Token Queue**, chuẩn hóa `ApiError`.
  - Tích hợp `@tanstack/react-query` (kèm focus & online manager).
  - Viết hoàn chỉnh `src/api/endpoints.ts`, `src/utils/formatters.ts`, `src/utils/validators.ts` + unit tests.
- [ ] **Navigation & Auth Flow:**
  - Tách `src/navigation/types.ts` (phá bỏ vòng phụ thuộc 3 chiều `AppNavigation ↔ NavigationService ↔ useNavigationStore`).
  - Bổ sung mẫu `AuthStack` ↔ `MainTabs` + `linking.ts` (Deep Link / Universal Link), `useMemo` cho `navTheme`.
- [ ] **Multi-env Cross-Platform:**
  - Thay `build.sh` (macOS-only, làm bẩn git) bằng Android `productFlavors` (`dev` với suffix `.dev`, `staging`, `prod`) + iOS `.xcconfig` / Schemes để cài song song nhiều môi trường trên cùng 1 máy.
- [ ] **Hệ thống Gắn/Gỡ Module tùy chọn (`yarn modules:prune`):**
  - Tạo `scripts/modules.manifest.json` + `scripts/pruneModules.js` cho phép giữ 100% tính năng khi clone (`camera`, `qr-scan`, `video`, `chat-demo`, `social-feed`, `otp`, `swipeable`, `firebase-fcm`), nhưng gỡ gọn từng module (code, route, card, package, permission, i18n) chỉ bằng 1 lệnh khi bắt đầu dự án mới.
- [ ] **Template Bootstrap:** Thêm `template.config.js` / script `yarn init:project` để đổi tên App, Bundle ID, Package Name tự động.
