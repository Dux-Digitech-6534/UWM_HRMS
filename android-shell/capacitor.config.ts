import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.duxdigitech.uwmhrms",
  appName: "UWM HRMS",
  webDir: "capacitor-www",
  server: {
    url: "https://uwmerp.duxdigitech.in/uwm-hrms/m",
    cleartext: false
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: "#0B5D3B"
    }
  }
};

export default config;
