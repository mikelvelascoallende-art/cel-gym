import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.celgym.app',
  appName: 'Cel-gym',
  webDir: 'dist',
  android: {
    backgroundColor: '#141720',
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_celgym',
      iconColor: '#e11d48',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#141720',
    },
  },
};

export default config;
