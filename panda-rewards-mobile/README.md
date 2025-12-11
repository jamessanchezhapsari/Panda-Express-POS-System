# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Configure your backend URL (physical device requirement)

   Create a `.env` file at the project root:

   ```bash
   EXPO_PUBLIC_API_URL=http://192.168.1.100:8080
   ```

   Replace `192.168.1.100` with your computer's LAN IP (phone and computer must be on the same WiFi). Restart Expo whenever this value changes.

3. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

---

## Phase 1 – API Connectivity Checklist

- [ ] Launch Expo Go on your Android phone and scan the QR code from `npm start`.
- [ ] The home screen shows **“Phase 1 • API Connection Test”**.
- [ ] Tap **Retry Weather Fetch** and confirm the card displays the College Station temperature and condition.
- [ ] If you see an error, verify:
  - The backend (`npm run dev` in the POS repo) is running.
  - Phone and computer are on the same WiFi.
  - Windows/macOS firewall allows Node.js / port 8080.
  - `EXPO_PUBLIC_API_URL` points to your computer’s IP (not `localhost`).

Do not continue to Phase 2 until this card consistently shows weather data without errors. Troubleshoot networking issues now to avoid harder-to-debug problems later.

---

## Phase 2 – Auth Context & Secure Storage

- [ ] On load the **“Phase 2 • Auth Storage Debug”** card reports whether a token is stored.
- [ ] Tap **Mock Login (stores token)** → app should show “Token stored: yes” and “Logged in as Debug Panda”.
- [ ] Close Expo Go completely, reopen, and reload the project → card should still show the stored token (proves Keychain persistence).
- [ ] Tap **Clear Secure Storage** → token status should flip back to “no”.
- [ ] No red screens, and terminal shows `AuthStorage` logs without errors.

Only proceed to Phase 3 once secure storage survives an app restart and both buttons behave as expected on your physical device.

---

## Phase 3 – Login UI & Routing

- [ ] Launch the app while logged out: you should be redirected to `/(auth)/login`.
- [ ] The login form shows email/password inputs, show/hide toggle, and disabled button until both fields are filled.
- [ ] Submitting with invalid credentials shows the red error text.
- [ ] Successful login navigates to the tab layout and updates the Phase 2 card with the real customer name.
- [ ] Relaunch app → still logged in.

---

## Phase 4 – Login API Integration

- [ ] `POST /api/customer/login` calls now store the server-issued JWT in secure storage.
- [ ] `/api/customer/me` hydrates the profile whenever a stored token exists.
- [ ] `Logout` clears secure storage, resets the profile, and you are redirected to the login screen.
- [ ] If the session becomes invalid, the app automatically clears it and prompts for login again.

---

## Phase 5 – Camera Permission Request

- [ ] From the home screen tap **Open Scanner Screen** to navigate to `/scanner`.
- [ ] Denying permission shows the warning pill and “Request permission” button.
- [ ] Granting permission shows “Camera ready ✅”.
- [ ] Choosing “Don’t ask again” reveals the **Open Android Settings** button.
- [ ] App remembers permission state when returning to the screen.

---

## Phase 6 – QR Scanner Implementation

- [ ] Camera feed fills the screen with a translucent viewfinder square.
- [ ] When the QR area is inside the frame, the scanner triggers haptic feedback.
- [ ] Duplicate scans are debounced (no rapid repeated triggers).
- [ ] “Scan kiosk QR” overlay updates to “Linked!” after a successful scan.
- [ ] Pressing **Back to home** returns to the tabs layout.

---

## Phase 7 – QR Login Claim API

- [ ] Scanning a valid kiosk QR code calls `POST /api/customer/qr-login/claim` and shows “Kiosk linked!”.
- [ ] Expired code → “This QR code expired. Refresh on the kiosk.” message.
- [ ] Already-claimed code → “Someone already claimed this code.”
- [ ] Logged out while scanning → “Sign in required” screen appears.
- [ ] After a successful claim, the kiosk web app logs into the user automatically.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
