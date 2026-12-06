# Panel de administración — Renta de Equipos Audiovisuales

Aplicación web para que el personal administrativo gestione la operación de renta de equipo audiovisual para eventos. El panel permite consultar un resumen del negocio, administrar el catálogo y el inventario, revisar y cancelar reservas y registrar las operaciones de entrega y recolección. El acceso a las secciones administrativas requiere iniciar sesión con una cuenta de administrador.

El frontend está desarrollado con Angular y se comunica con la API de dominio (NestJS) y su base de datos MySQL. La API debe estar funcionando antes de iniciar este panel.

## Requisitos

- Node.js 22.8 o superior y npm instalados.
- MySQL 8.0 o superior instalado o accesible desde el equipo.
- Angular CLI 22 o superior instalado.
- Nest CLI 11 o superior instalado.
- Acceso a los directorios `renta-equipos-dominio` (API) y `renta-equipos-administracion` (este frontend).

Los directorios `node_modules` no se incluyen en el repositorio. Debes instalar las dependencias por separado en la API y en este frontend.

## Preparación y arranque local

Ejecuta los pasos en orden. Los comandos de ejemplo son para PowerShell desde la carpeta raíz del repositorio.

### 1. Configurar y levantar primero la API

1. Crea una base de datos MySQL llamada `renta-equipos` (o utiliza otro nombre y actualiza la URL en el siguiente paso).
2. Entra al directorio de la API, crea su archivo local de entorno e instala sus dependencias:

   ```powershell
   cd ./renta-equipos-dominio
   cp .env.ejemplo .env
   npm install
   ```

   `npm install` también genera el cliente de Prisma mediante el script `postinstall`.

3. Edita `renta-equipos-dominio\.env` con las credenciales de tu base de datos y una clave secreta para JWT. Por ejemplo:

   ```dotenv
   DATABASE_URL="mysql://root:TU_PASSWORD@localhost:3306/renta-equipos"
   JWT_SECRET="reemplaza-por-una-clave-larga-y-aleatoria"
   ```

   No compartas ni subas este archivo al repositorio.

4. Aplica las migraciones para crear/actualizar las tablas:

   ```powershell
  npx prisma migrate dev
   ```

5. Opcionalmente, carga datos de demostración para poder iniciar sesión y probar el panel:

   ```powershell
   npx prisma db seed
   ```

   El seed borra y vuelve a crear los datos de negocio de la base configurada. Úsalo solo en una base local de pruebas. Incluye la cuenta de administrador `admin.general@audiorent.mx` con contraseña `rentas2026`.

6. Inicia la API y déjala ejecutándose en esta terminal:

   ```powershell
   npm run start:dev
   ```

   La API queda disponible en `http://localhost:3000` y la documentación de endpoints en `http://localhost:3000/docs`.

### 2. Instalar dependencias e iniciar el panel

Abre una segunda terminal en la raíz del repositorio y ejecuta:

```powershell
cd ./renta-equipos-administracion
npm install
ng serve
```

Abre `http://localhost:4200`. El panel se conecta a la API en `http://localhost:3000`; la API permite solicitudes desde ese origen. Mantén ambas terminales (API y frontend) abiertas mientras trabajas.

Si cargaste los datos de demostración, inicia sesión con la cuenta de administrador indicada arriba. Sin seed, la base debe tener una cuenta de administrador válida creada por otro medio.

## Comandos del frontend

| Comando | Descripción |
| --- | --- |
| `ng serve` | Inicia el servidor Angular de desarrollo |
| `ng build` | Compila la aplicación para producción en `dist/` |

## Tecnologías

- Angular y TypeScript
- API REST con NestJS
- Prisma y MySQL
- Autenticación de administradores mediante JWT
