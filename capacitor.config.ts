import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.celgym.app',
  appName: 'Cel-gym',
  webDir: 'dist',
  android: {
    backgroundColor: '#090d16',
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_celgym',
      iconColor: '#10b981',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#090d16',
    },
  },
};

export default config;
