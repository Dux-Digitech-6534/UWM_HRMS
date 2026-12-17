# UWM HRMS — Ujjain Waste Management

Mobile HRMS app for **Ujjain Waste Management** (Frappe / ERPNext v16 + HRMS), built by DUX Digitech.
A separate copy of the JEW HRMS mobile app with the JEW HR Rules Center rules switched off and a green design.

## Links

| What | Link |
|---|---|
| Mobile app (browser / inside the APK) | https://uwmerp.duxdigitech.in/uwm-hrms/m |
| Android APK (v1.0.0) | https://uwmerp.duxdigitech.in/assets/uwm_hrms_mobile/apk/UWM-HRMS-v1.0.0.apk |
| ERP Desk (HR, Punch audit, dashboards) | https://uwmerp.duxdigitech.in/desk |

The APK is a thin Capacitor shell (`com.duxdigitech.uwmhrms`) that opens the mobile app URL, so app updates on the
server reach every phone without a new APK.

## What is in this repo

```
uwm_hrms_mobile/        Frappe app (Python): API, doctypes ("UWM …"), desk pages, reports, patches, www page
frontend/               React + Vite mobile app (green DUX theme). `npm run build` -> uwm_hrms_mobile/public/frontend
android-shell/          Capacitor Android shell for the APK (no signing keys in git)
uwm_hrms_mobile/public/apk/   Released APK files
```

## Differences from JEW HRMS

- Installed only on site `uwmerp.duxdigitech.in`; nothing is shared with the JEW app (own module, doctypes, roles).
- JEW rules off: no late penalties, no late / early request cap, no CL monthly cap, no phone lock / binding,
  no fraud mails, no Mark Out minimum gap, no JEW office-timing policy, no MD stage (leave: Dept Head -> HR).
- Not hooked: email failover, invoice naming, salary / statutory syncs, Sunday jobs, birthday / anniversary / daily mails.
- Face checks on: dlib face match (0.55), SFace strict identity, look-alike block, duplicate-face block, geofence,
  mock-GPS and phone-clock checks, smart-blink live scan and the video / screen check (site_config switches
  `uwm_hrms_live_check_all`, `uwm_hrms_video_models`).

## Build

- Frontend: `cd frontend && npm install && npm run build`, then `bench --site uwmerp.duxdigitech.in clear-cache`.
- APK (server has JDK 21 + Android SDK in `/opt/android-sdk`):
  `cd android-shell && npm install && npx cap sync android && cd android && ./gradlew assembleRelease -PuwmHrmsSigningProps=<path to signing.properties>`.
  The release key is kept on the server only (never commit `*.jks` / `signing.properties`); every update must be signed with the same key.

## Branches

- `development` — always the latest code.
- `development-DD-MM-YYYY` — the day's branch; updated automatically during that day.
- `development-DD-MM-YYYY-HH-MM` — a snapshot branch for each automatic update (time in IST).

The server checks the app folder every 15 minutes; any change is committed and pushed to all three automatically.
