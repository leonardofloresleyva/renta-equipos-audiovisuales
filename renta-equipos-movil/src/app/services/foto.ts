import { Injectable } from "@angular/core";
import { Camera, CameraDirection, MediaTypeSelection } from '@capacitor/camera';

@Injectable({ providedIn: 'root' })
export class Foto {

    public async tomarFotoCamara(): Promise<string> {
        const foto = await Camera.takePhoto({
            quality: 70,
            targetWidth: 480,
            targetHeight: 480,
            cameraDirection: CameraDirection.Rear
        });
        if (!foto.webPath) {
            throw new Error('La cámara no devolvió una ruta para la imagen.');
        }
        return foto.webPath;
    }

    public async tomarFotosGaleria(cantidad: number): Promise<string[]> {
        if (!Number.isInteger(cantidad) || cantidad < 0) {
            throw new RangeError('La cantidad de imágenes debe ser un entero no negativo.');
        }
        if (cantidad === 0) return [];

        const imagen = await Camera.chooseFromGallery({
            quality: 70,
            targetWidth: 480,
            targetHeight: 480,
            mediaType: MediaTypeSelection.Photo,
            allowMultipleSelection: true,
            limit: cantidad
        });

        const rutas = imagen.results.slice(0, cantidad).map((resultado) => resultado.webPath);
        const rutasValidas = rutas.filter(
            (ruta): ruta is string => typeof ruta === 'string' && ruta.length > 0,
        );
        if (rutasValidas.length !== rutas.length) {
            throw new Error('No se pudieron obtener las rutas de todas las imágenes seleccionadas.');
        }
        return rutasValidas;
    }

    public async convertirImgFile(imageWebPath: string): Promise<Blob> {
        const lectura = await fetch(imageWebPath);
        if (!lectura.ok) {
            throw new Error('Ha ocurrido un error al leer las imágenes del dispositivo.');
        }
        return lectura.blob();
    }
}