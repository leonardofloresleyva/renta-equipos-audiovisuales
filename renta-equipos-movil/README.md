# Aplicación móvil de renta de equipos

Aplicación Angular con Ionic y Capacitor. Consulta el catálogo y se conecta a la API de `renta-equipos-dominio`.

## Requisitos

- Node.js 22.22.3 o superior dentro de la rama 22 y npm 10.9.4 (versión indicada por `package.json`; Angular 22 requiere Node 22.22.3 o posterior compatible).
- MySQL 8.0 o superior, local o accesible para la API.
- **Android:** Android Studio 2025.2.1 o superior y Android SDK Tools, con al menos una plataforma Android API 24 o superior. Android Studio instala el JDK compatible.
- **iOS:** macOS, Xcode 26 o superior y Xcode Command Line Tools. Capacitor 8 usa Swift Package Manager por defecto; CocoaPods solo hace falta si una dependencia lo requiere.
- Para instalar en un teléfono físico, habilita la depuración USB en Android o la firma de desarrollo en Xcode para iOS.

Las versiones nativas corresponden a Capacitor 8. Consulta también la [guía de entorno de Capacitor 8](https://capacitorjs.com/docs/v8/getting-started/environment-setup).

## 1. Configurar y levantar la API

Abre una terminal en `renta-equipos-dominio`. Asegúrate de que MySQL esté iniciado y que exista la base de datos `renta-equipos`.

En PowerShell, crea el archivo local de configuración:

```powershell
cd .env.ejemplo .env
```

En `.env`, configura la URL de MySQL y una clave JWT propia:

```dotenv
DATABASE_URL="mysql://USUARIO:CONTRASENA@localhost:3306/renta-equipos"
JWT_SECRET="usa-una-clave-larga-y-aleatoria"
```

No publiques `.env` ni reutilices credenciales de ejemplo. Luego instala dependencias, aplica migraciones, genera el cliente de Prisma y levanta la API:

```powershell
npm install
npx prisma migrate dev
npx prisma generate
npm run start:dev
```

La API escucha en el puerto `3000` y en todas las interfaces de red. La documentación está en `http://localhost:3000/docs`.

Opcionalmente, para cargar datos de demostración:

```powershell
npx prisma db seed
```

El seed reemplaza los datos de negocio y elimina imágenes que no correspondan a sus artículos de prueba. Úsalo solo con una base local desechable.

## 2. Configurar la URL de la API

Antes de ejecutar o compilar la app, cambia `API_URL` en `src/app/config.ts` para que apunte al equipo donde se está ejecutando la API:

| Dónde corre la app | URL de ejemplo |
| --- | --- |
| Navegador en la misma computadora | `http://localhost:3000` |
| Emulador Android de Android Studio | `http://10.0.2.2:3000` |
| Teléfono Android o iPhone físico | `http://IP-DE-LA-COMPUTADORA:3000` |
| Simulador iOS en la misma Mac que ejecuta la API | `http://localhost:3000` |

Para un teléfono físico, conecta el teléfono y la computadora a la misma red Wi-Fi, sustituye el ejemplo por la IPv4 local de la computadora y permite conexiones entrantes al puerto `3000` en el firewall. `localhost` dentro del teléfono apunta al teléfono, no a la computadora.

El valor de `API_URL` queda incorporado en la app al compilar. El proyecto permite HTTP sin cifrar para desarrollo local; para una publicación usa HTTPS y revisa la configuración de tráfico HTTP en Capacitor. La API permite los orígenes locales habituales para el modo navegador; si sirves la app web desde otro origen, configura `FRONTEND_URL` en el `.env` del backend con ese origen exacto.

## 3. Ejecutar en navegador

Desde `renta-equipos-movil`:

```powershell
npm install
ng serve
```

Abre `http://localhost:4200`. Para probar el modo navegador desde otro dispositivo de la red, inicia Angular con `npm start -- --host 0.0.0.0`, configura `API_URL` con la IPv4 de la computadora y autoriza el origen de Angular en la API.

## 4. Generar e instalar un APK Android

Desde `renta-equipos-movil`, configura primero `API_URL` como se indica arriba y luego compila y sincroniza los archivos web:

```powershell
npm install
ng build
```

Añade la plataforma Android **una sola vez**:

```powershell
npx cap add android
```

Después de cada cambio en la app web, vuelve a compilar y sincronizar:

```powershell
ng build
npx cap sync android
```

Abre el proyecto nativo en Android Studio:

```powershell
npx cap open android
```

En Android Studio, espera a que termine la sincronización de Gradle y selecciona **Build > Build Bundle(s) / APK(s) > Build APK(s)**. El APK de depuración se genera en:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Copia el APK al teléfono e instálalo, o conecta el dispositivo con la depuración USB habilitada y usa `adb install -r app/build/outputs/apk/debug/app-debug.apk` desde la carpeta `android`.

Para regenerar los iconos y la pantalla de inicio incluidos en `assets`, ejecuta `npm run assets:android` y después `npx cap sync android`. El APK de depuración sirve para pruebas; para distribuir la app genera una versión de lanzamiento firmada desde Android Studio y conserva su llave de firma fuera del repositorio.

## 5. Ejecutar en iPhone o simulador iOS

La plataforma iOS no está incluida actualmente en las dependencias del proyecto. Estos pasos deben realizarse en una Mac con Xcode instalado; no se puede compilar un proyecto iOS localmente desde Windows.

Instala el runtime iOS de la misma versión mayor que el resto de Capacitor:

```bash
npm install @capacitor/ios@^8.6.3
```

Configura `API_URL` con la URL accesible desde el simulador o el iPhone y compila la app web:

```bash
ng build
```

Añade la plataforma **una sola vez**, sincroniza y abre el proyecto en Xcode:

```bash
npx cap add ios
npx cap sync ios
npx cap open ios
```

En Xcode, selecciona un simulador o conecta el iPhone y pulsa **Run**. Para un dispositivo físico, selecciona tu equipo de desarrollo en **Signing & Capabilities** y completa la firma y el aprovisionamiento solicitados por Xcode. Después de cambios web, ejecuta `ng build` y `npx cap sync ios` antes de volver a ejecutar. Para distribuir la app, crea un archivo desde **Product > Archive** y sigue el flujo de distribución de Xcode; iOS genera un paquete IPA, no un APK.

## Funcionalidad

El catálogo permite buscar por nombre, filtrar por categoría y rango de precio, y recorrer las fotografías registradas. Muestra las existencias del inventario; no calcula disponibilidad para fechas. La app móvil no requiere cambios en Prisma ni en la base de datos.
