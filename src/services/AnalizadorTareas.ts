import { Tarea } from '../models/Tarea';
import { EstadoTarea, DificultadTarea } from '../utils/validadores';

/**
 * Representa el conteo y porcentaje de una categoría específica.
 */
export interface MetricaCategoria<T extends string> {
    categoria: T;
    cantidad: number;
    porcentaje: number;
}

/**
 * Estructura completa del reporte estadístico de tareas.
 */
export interface ReporteEstadisticas {
    totalActivas: number;
    totalEliminadas: number;
    porEstado: MetricaCategoria<EstadoTarea>[];
    porDificultad: MetricaCategoria<DificultadTarea>[];
}

/**
 * Tipo de función predicado para evaluar condiciones sobre una tarea.
 */
export type PredicadoTarea = (tarea: Tarea) => boolean;


/**
 * Combina múltiples predicados en uno solo mediante conjunción lógica (AND).
 * @param {...PredicadoTarea[]} predicados - Funciones de condición a componer.
 * @returns {PredicadoTarea} Predicado compuesto resultante.
 */
export function combinarPredicados(...predicados: PredicadoTarea[]): PredicadoTarea {
    return (tarea: Tarea): boolean => predicados.every((predicado) => predicado(tarea));
}


export const esTareaActiva: PredicadoTarea = (tarea: Tarea): boolean => !tarea.estaEliminada();

export const noEstaFinalizada: PredicadoTarea = (tarea: Tarea): boolean =>
    tarea.obtenerEstado() !== 'Terminada' && tarea.obtenerEstado() !== 'Cancelada';

export const esDificultadDificil: PredicadoTarea = (tarea: Tarea): boolean =>
    tarea.obtenerDificultad() === 'Difícil';

/**
 * Crea un predicado puro que evalúa si una tarea venció respecto a una fecha dada.
 * @param {Date} fechaReferencia - Fecha contra la cual comparar.
 * @returns {PredicadoTarea} Predicado de vencimiento.
 */
export function crearPredicadoVencida(fechaReferencia: Date): PredicadoTarea {
    return (tarea: Tarea): boolean => {
        const vencimiento = tarea.obtenerFechaVencimiento();
        return vencimiento !== null && vencimiento.getTime() < fechaReferencia.getTime();
    };
}

/**
 * Calcula el porcentaje redondeado a dos decimales de forma segura ante división por cero.
 * @param {number} parcial - Cantidad de elementos de la categoría.
 * @param {number} total - Total general de elementos.
 * @returns {number} Porcentaje entre 0 y 100.
 */
function calcularPorcentaje(parcial: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((parcial / total) * 10000) / 100;
}

/**
 * Genera el reporte completo de cantidades y porcentajes por estado y dificultad.
 * @param {ReadonlyArray<Tarea>} tareas - Colección total de tareas.
 * @returns {ReporteEstadisticas} Reporte estadístico calculado sin mutaciones.
 */
export function calcularEstadisticas(tareas: ReadonlyArray<Tarea>): ReporteEstadisticas {
    const activas = tareas.filter(esTareaActiva);
    const totalActivas = activas.length;
    const totalEliminadas = tareas.length - totalActivas;

    const estados: ReadonlyArray<EstadoTarea> = ['Pendiente', 'En Curso', 'Terminada', 'Cancelada'];
    const dificultades: ReadonlyArray<DificultadTarea> = ['Fácil', 'Medio', 'Difícil'];

    const porEstado: MetricaCategoria<EstadoTarea>[] = estados.map((estado) => {
        const cantidad = activas.reduce(
            (acum, tarea) => (tarea.obtenerEstado() === estado ? acum + 1 : acum),
            0
        );
        return {
            categoria: estado,
            cantidad,
            porcentaje: calcularPorcentaje(cantidad, totalActivas)
        };
    });

    const porDificultad: MetricaCategoria<DificultadTarea>[] = dificultades.map((dificultad) => {
        const cantidad = activas.reduce(
            (acum, tarea) => (tarea.obtenerDificultad() === dificultad ? acum + 1 : acum),
            0
        );
        return {
            categoria: dificultad,
            cantidad,
            porcentaje: calcularPorcentaje(cantidad, totalActivas)
        };
    });

    return {
        totalActivas,
        totalEliminadas,
        porEstado,
        porDificultad
    };
}

/**
 * Infiere las tareas de prioridad alta: activas, aún no finalizadas y de dificultad Difícil.
 * @param {ReadonlyArray<Tarea>} tareas - Colección de tareas.
 * @returns {Tarea[]} Listado de tareas de prioridad alta.
 */
export function obtenerTareasPrioridadAlta(tareas: ReadonlyArray<Tarea>): Tarea[] {
    const filtroPrioridadAlta = combinarPredicados(
        esTareaActiva,
        noEstaFinalizada,
        esDificultadDificil
    );
    return tareas.filter(filtroPrioridadAlta);
}

/**
 * Infiere las tareas vencidas: activas, aún no finalizadas y con fecha límite pasada.
 * @param {ReadonlyArray<Tarea>} tareas - Colección de tareas.
 * @param {Date} [fechaReferencia=new Date()] - Fecha de referencia para pureza determinista.
 * @returns {Tarea[]} Listado de tareas vencidas.
 */
export function obtenerTareasVencidas(
    tareas: ReadonlyArray<Tarea>,
    fechaReferencia: Date = new Date()
): Tarea[] {
    const filtroVencidas = combinarPredicados(
        esTareaActiva,
        noEstaFinalizada,
        crearPredicadoVencida(fechaReferencia)
    );
    return tareas.filter(filtroVencidas);
}

/**
 * Extrae palabras clave significativas (más de 3 letras) de un texto.
 * @param {string} texto - Texto a tokenizar.
 * @returns {string[]} Lista de palabras normalizadas en minúsculas.
 */
function extraerPalabrasClave(texto: string): string[] {
    return texto
        .toLowerCase()
        .replace(/[^a-záéíóúñü0-9\s]/gi, '')
        .split(/\s+/)
        .filter((palabra) => palabra.length > 3);
}

/**
 * Infiere tareas relacionadas a una tarea base buscando coincidencias de palabras clave
 * en título o descripción entre las demás tareas activas.
 * @param {ReadonlyArray<Tarea>} tareas - Colección de tareas.
 * @param {Tarea} tareaBase - Tarea tomada como referencia.
 * @returns {Tarea[]} Listado de tareas relacionadas.
 */
export function obtenerTareasRelacionadas(
    tareas: ReadonlyArray<Tarea>,
    tareaBase: Tarea
): Tarea[] {
    const palabrasBase = extraerPalabrasClave(
        `${tareaBase.obtenerTitulo()} ${tareaBase.obtenerDescripcion()}`
    );

    if (palabrasBase.length === 0) {
        return [];
    }

    const esOtraActiva = combinarPredicados(
        esTareaActiva,
        (t: Tarea) => t.obtenerId() !== tareaBase.obtenerId()
    );

    return tareas.filter((candidata) => {
        if (!esOtraActiva(candidata)) return false;

        const palabrasCandidata = extraerPalabrasClave(
            `${candidata.obtenerTitulo()} ${candidata.obtenerDescripcion()}`
        );
        return palabrasBase.some((palabra) => palabrasCandidata.includes(palabra));
    });
}