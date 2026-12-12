export type EstadoTarea = 'Pendiente' | 'En Curso' | 'Terminada' | 'Cancelada';
export type DificultadTarea = 'Fácil' | 'Medio' | 'Difícil';

/**
 * Valida que el título no esté vacío y no supere los 100 caracteres.
 * @param {string} titulo - Texto ingresado para el título.
 * @returns {string} Título limpio sin espacios sobrantes.
 * @throws {Error} Si el título está vacío o excede los 100 caracteres.
 */
export function validarTitulo(titulo: string): string {
    const limpio = titulo.trim();
    if (limpio.length === 0) {
        throw new Error('El título de la tarea no puede estar vacío.');
    }
    if (limpio.length > 100) {
        throw new Error('El título no puede superar los 100 caracteres.');
    }
    return limpio;
}

/**
 * Valida que la descripción no supere los 500 caracteres.
 * @param {string} descripcion - Texto opcional de descripción.
 * @returns {string} Descripción limpia.
 * @throws {Error} Si la descripción excede los 500 caracteres.
 */
export function validarDescripcion(descripcion: string): string {
    const limpio = descripcion.trim();
    if (limpio.length > 500) {
        throw new Error('La descripción no puede superar los 500 caracteres.');
    }
    return limpio;
}

/**
 * Normaliza la entrada del usuario a un EstadoTarea válido.
 * Acepta número ('1'-'4'), inicial ('p', 'e', 't', 'c') o nombre completo.
 * @param {string} entrada - Valor ingresado por el usuario.
 * @returns {EstadoTarea} Estado normalizado.
 * @throws {Error} Si el valor no corresponde a ningún estado válido.
 */
export function normalizarEstado(entrada: string): EstadoTarea {
    const clave = entrada.trim().toLowerCase();
    const mapaEstados: Record<string, EstadoTarea> = {
        '1': 'Pendiente', 'p': 'Pendiente', 'pendiente': 'Pendiente',
        '2': 'En Curso',  'e': 'En Curso',  'en curso': 'En Curso',
        '3': 'Terminada', 't': 'Terminada', 'terminada': 'Terminada',
        '4': 'Cancelada', 'c': 'Cancelada', 'cancelada': 'Cancelada'
    };

    const estadoValido = mapaEstados[clave];
    if (!estadoValido) {
        throw new Error('Estado inválido. Usa: 1 (Pendiente), 2 (En Curso), 3 (Terminada) o 4 (Cancelada).');
    }
    return estadoValido;
}

/**
 * Normaliza la entrada del usuario a una DificultadTarea válida.
 * Acepta número ('1'-'3'), inicial ('f', 'm', 'd') o nombre completo.
 * @param {string} entrada - Valor ingresado por el usuario.
 * @returns {DificultadTarea} Dificultad normalizada.
 * @throws {Error} Si el valor no corresponde a ninguna dificultad válida.
 */
export function normalizarDificultad(entrada: string): DificultadTarea {
    const clave = entrada.trim().toLowerCase();
    const mapaDificultades: Record<string, DificultadTarea> = {
        '1': 'Fácil',   'f': 'Fácil',   'facil': 'Fácil',   'fácil': 'Fácil',
        '2': 'Medio',   'm': 'Medio',   'medio': 'Medio',
        '3': 'Difícil', 'd': 'Difícil', 'dificil': 'Difícil', 'difícil': 'Difícil'
    };

    const dificultadValida = mapaDificultades[clave];
    if (!dificultadValida) {
        throw new Error('Dificultad inválida. Usa: 1 (Fácil), 2 (Medio) o 3 (Difícil).');
    }
    return dificultadValida;
}

/**
 * Convierte una cadena de fecha en formato YYYY-MM-DD a un objeto Date válido.
 * @param {string} entrada - Fecha en texto o cadena vacía si no aplica.
 * @returns {Date | null} Objeto Date o null si se dejó vacío.
 * @throws {Error} Si el formato o la fecha no son válidos.
 */
export function parsearFechaVencimiento(entrada: string): Date | null {
    const limpio = entrada.trim();
    if (limpio.length === 0) {
        return null;
    }

    const regexIso = /^\d{4}-\d{2}-\d{2}$/;
    if (!regexIso.test(limpio)) {
        throw new Error('Formato de fecha inválido. Usa AAAA-MM-DD (ej: 2026-12-20).');
    }

    const fecha = new Date(`${limpio}T23:59:59`);
    if (isNaN(fecha.getTime())) {
        throw new Error('La fecha ingresada no existe en el calendario.');
    }
    return fecha;
}