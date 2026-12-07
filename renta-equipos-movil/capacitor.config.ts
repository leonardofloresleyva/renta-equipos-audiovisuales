import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mx.rentaequipos.audiovisuales',
  appName: 'Renta de Equipos',
  webDir: 'dist/renta-equipos-movil/browser',
  plugins: {
    CapacitorHttp: {
      enabled: true, // Evita problemas con CORS por uso de HTTP Client
    }
  },
  server: {
    cleartext: true, // Permite realizar peticiones HTTP (Android y iOS las bloquean por defecto)
  },
  android: {
    allowMixedContent: true,
  }
};

export default config;
