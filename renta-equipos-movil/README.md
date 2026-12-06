# Aplicación móvil de renta de equipos

Aplicación Angular con Ionic y Capacitor, iniciada desde el código base de la Práctica 26. Esta primera etapa consulta y muestra el catálogo del API existente; no crea servicios ni modifica la base de datos.

## Requisitos

- Node.js y npm.
- API y MySQL locales configurados según [el README del backend](../renta-equipos-dominio/README.md).
- Android Studio y Android SDK solo para generar o ejecutar la aplicación nativa Android.

## Ejecutar el catálogo en navegador

Primero inicia el backend desde `renta-equipos-dominio`:

```powershell
npm run start:dev
```

Después, desde esta carpeta (`renta-equipos-movil`):

```powershell
npm install
npm start
```

Abre `http://localhost:4200`. La URL local del API se configura en `src/app/config.ts` y por defecto es `http://localhost:3000`. El endpoint público usado es `GET /inventario/articulos`.

Para validar la compilación:

```powershell
npm run build
```

## Probar en un teléfono Android

Para abrir la app dentro del WebView de Android se requiere Android Studio con Android SDK. Antes de compilar para un teléfono real:

1. Cambia `API_URL` en `src/app/config.ts` de `localhost` a la dirección IPv4 de la computadora en la red local.
2. Verifica que el teléfono y la computadora estén en la misma red, que la API sea accesible desde el teléfono y que el firewall permita la conexión.
3. Configura CORS en el backend para el origen nativo de Capacitor que utilice la app. No uses un origen comodín.

Genera y sincroniza los recursos web:

```powershell
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

`npx cap add android` se ejecuta una sola vez. Después de cada cambio, usa `npm run build` y `npx cap sync android`; luego vuelve a compilar/ejecutar desde Android Studio. El APK de depuración queda en `android/app/build/outputs/apk/debug/app-debug.apk`.

El catálogo permite buscar por nombre, filtrar por categoría y rango de precio, y recorrer las fotografías registradas. Muestra `existencias` del inventario; no calcula disponibilidad para fechas. La app móvil no requiere cambios en Prisma ni en la base de datos.
