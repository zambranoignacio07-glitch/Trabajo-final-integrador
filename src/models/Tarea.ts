import { randomUUID } from 'crypto';
import {
    EstadoTarea,
    DificultadTarea,
    validarTitulo,
    validarDescripcion
} from '../utils/validadores';

export interface DatosTareaJSON {
    id: string;
    titulo: string;
    descripcion: string;
    estado: EstadoTarea;
    dificultad: DificultadTarea;
    fechaCreacion: string;
    fechaUltimaEdicion: string;
    fechaVencimiento: string | null;
    eliminada: boolean;
}

/**
 * Protege sus invariantes mediante atributos privados y métodos controlados.
 */
export class Tarea {
    private readonly id: string;
    private titulo: string;
    private descripcion: string;
    private estado: EstadoTarea;
    private dificultad: DificultadTarea;
    private readonly fechaCreacion: Date;
    private fechaUltimaEdicion: Date;
    private fechaVencimiento: Date | null;
    private eliminada: boolean;

    /**
     * Crea una nueva instancia de Tarea validando sus datos iniciales.
     * @param {string} titulo - Título obligatorio (máx. 100 caracteres).
     * @param {string} [descripcion=''] - Descripción opcional (máx. 500 caracteres).
     * @param {DificultadTarea} [dificultad='Fácil'] - Nivel de dificultad.
     * @param {Date | null} [fechaVencimiento=null] - Fecha límite opcional.
     * @param {EstadoTarea} [estado='Pendiente'] - Estado inicial.
     * @param {string} [id] - Identificador único (se genera automáticamente si no se provee).
     * @param {Date} [fechaCreacion] - Fecha de creación (por defecto la actual).
     * @param {Date} [fechaUltimaEdicion] - Fecha de última modificación.
     * @param {boolean} [eliminada=false] - Marca de borrado lógico.
     */
    constructor(
        titulo: string,
        descripcion: string = '',
        dificultad: DificultadTarea = 'Fácil',
        fechaVencimiento: Date | null = null,
        estado: EstadoTarea = 'Pendiente',
        id?: string,
        fechaCreacion?: Date,
        fechaUltimaEdicion?: Date,
        eliminada: boolean = false
    ) {
        this.id = id ?? randomUUID();
        this.titulo = validarTitulo(titulo);
        this.descripcion = validarDescripcion(descripcion);
        this.estado = estado;
        this.dificultad = dificultad;
        this.fechaCreacion = fechaCreacion ?? new Date();
        this.fechaUltimaEdicion = fechaUltimaEdicion ?? new Date(this.fechaCreacion.getTime());
        this.fechaVencimiento = fechaVencimiento;
        this.eliminada = eliminada;
    }

    // --- Getters (Acceso de solo lectura al estado interno) ---

    public obtenerId(): string { return this.id; }
    public obtenerTitulo(): string { return this.titulo; }
    public obtenerDescripcion(): string { return this.descripcion; }
    public obtenerEstado(): EstadoTarea { return this.estado; }
    public obtenerDificultad(): DificultadTarea { return this.dificultad; }
    public obtenerFechaCreacion(): Date { return new Date(this.fechaCreacion.getTime()); }
    public obtenerFechaUltimaEdicion(): Date { return new Date(this.fechaUltimaEdicion.getTime()); }
    public obtenerFechaVencimiento(): Date | null {
        return this.fechaVencimiento ? new Date(this.fechaVencimiento.getTime()) : null;
    }
    public estaEliminada(): boolean { return this.eliminada; }

    // --- Métodos de comportamiento orientados a acciones ---

    /**
     * Actualiza el título de la tarea y registra la fecha de edición.
     * @param {string} nuevoTitulo - Nuevo título validado.
     */
    public cambiarTitulo(nuevoTitulo: string): void {
        this.titulo = validarTitulo(nuevoTitulo);
        this.registrarEdicion();
    }

    /**
     * Actualiza la descripción de la tarea y registra la fecha de edición.
     * @param {string} nuevaDescripcion - Nueva descripción validada.
     */
    public cambiarDescripcion(nuevaDescripcion: string): void {
        this.descripcion = validarDescripcion(nuevaDescripcion);
        this.registrarEdicion();
    }

    /**
     * Cambia el estado de la tarea y registra la fecha de edición.
     * @param {EstadoTarea} nuevoEstado - Nuevo estado asignado.
     */
    public cambiarEstado(nuevoEstado: EstadoTarea): void {
        this.estado = nuevoEstado;
        this.registrarEdicion();
    }

    /**
     * Cambia la dificultad de la tarea y registra la fecha de edición.
     * @param {DificultadTarea} nuevaDificultad - Nueva dificultad asignada.
     */
    public cambiarDificultad(nuevaDificultad: DificultadTarea): void {
        this.dificultad = nuevaDificultad;
        this.registrarEdicion();
    }

    /**
     * Actualiza la fecha de vencimiento de la tarea.
     * @param {Date | null} nuevaFecha - Nueva fecha límite o null para quitarla.
     */
    public cambiarFechaVencimiento(nuevaFecha: Date | null): void {
        this.fechaVencimiento = nuevaFecha;
        this.registrarEdicion();
    }

    /**
     * Aplica eliminación lógica (soft delete) marcando la tarea como eliminada.
     */
    public marcarComoEliminada(): void {
        this.eliminada = true;
        this.registrarEdicion();
    }

    /**
     * Devuelve una representación visual con estrellas de la dificultad (Bonus estándar).
     * @returns {string} Etiqueta de dificultad con estrellas.
     */
    public obtenerDificultadVisual(): string {
        const iconos: Record<DificultadTarea, string> = {
            'Fácil': '★☆☆ (Fácil)',
            'Medio': '★★☆ (Medio)',
            'Difícil': '★★★ (Difícil)'
        };
        return iconos[this.dificultad];
    }

    /**
     * Convierte la instancia en un objeto plano listo para guardarse en JSON.
     * @returns {DatosTareaJSON} Objeto serializable.
     */
    public aObjetoPlano(): DatosTareaJSON {
        return {
            id: this.id,
            titulo: this.titulo,
            descripcion: this.descripcion,
            estado: this.estado,
            dificultad: this.dificultad,
            fechaCreacion: this.fechaCreacion.toISOString(),
            fechaUltimaEdicion: this.fechaUltimaEdicion.toISOString(),
            fechaVencimiento: this.fechaVencimiento ? this.fechaVencimiento.toISOString() : null,
            eliminada: this.eliminada
        };
    }

    /**
     * Actualiza internamente la marca de tiempo de última modificación.
     */
    private registrarEdicion(): void {
        this.fechaUltimaEdicion = new Date();
    }
}

/**
 * Reconstruye una instancia de Tarea a partir de los datos leídos del archivo JSON.
 * @param {DatosTareaJSON} datos - Objeto plano proveniente de tareas.json.
 * @returns {Tarea} Instancia hidratada de Tarea.
 */
export function reconstruirTareaDesdeJSON(datos: DatosTareaJSON): Tarea {
    return new Tarea(
        datos.titulo,
        datos.descripcion,
        datos.dificultad,
        datos.fechaVencimiento ? new Date(datos.fechaVencimiento) : null,
        datos.estado,
        datos.id,
        new Date(datos.fechaCreacion),
        new Date(datos.fechaUltimaEdicion),
        datos.eliminada ?? false
    );
}