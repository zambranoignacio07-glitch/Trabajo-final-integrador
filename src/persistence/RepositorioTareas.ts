import * as fs from 'fs';
import * as path from 'path';
import { Tarea, DatosTareaJSON, reconstruirTareaDesdeJSON } from '../models/Tarea';


export class RepositorioTareas {
    private readonly rutaArchivo: string;

    /**
     * Inicializa el repositorio apuntando al archivo indicado en la raíz del proyecto.
     * @param {string} [nombreArchivo='tareas.json'] - Nombre del archivo de persistencia.
     */
    constructor(nombreArchivo: string = 'tareas.json') {
        this.rutaArchivo = path.resolve(process.cwd(), nombreArchivo);
    }

    /**
     * Lee el archivo JSON desde el disco y reconstruye las instancias de Tarea.
     * Si el archivo aún no existe, devuelve un arreglo vacío.
     * @returns {Tarea[]} Lista de tareas recuperadas.
     */
    public cargar(): Tarea[] {
        if (!fs.existsSync(this.rutaArchivo)) {
            return [];
        }

        try {
            const contenido = fs.readFileSync(this.rutaArchivo, 'utf-8');
            if (contenido.trim().length === 0) {
                return [];
            }

            const datosCrudos: unknown = JSON.parse(contenido);
            if (!Array.isArray(datosCrudos)) {
                return [];
            }

            return (datosCrudos as DatosTareaJSON[]).map((item) => reconstruirTareaDesdeJSON(item));
        } catch (error) {
            console.error('Advertencia: No se pudo leer el archivo de tareas, se iniciará una lista vacía.');
            return [];
        }
    }

    /**
     * Serializa y guarda la colección completa de tareas en el archivo JSON.
     * @param {ReadonlyArray<Tarea>} tareas - Colección actual de tareas a persistir.
     */
    public guardar(tareas: ReadonlyArray<Tarea>): void {
        const datosPlanos: DatosTareaJSON[] = tareas.map((tarea) => tarea.aObjetoPlano());
        const jsonFormateado = JSON.stringify(datosPlanos, null, 2);
        fs.writeFileSync(this.rutaArchivo, jsonFormateado, 'utf-8');
    }
}