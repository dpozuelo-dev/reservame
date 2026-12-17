// backend/src/domain/availability.ts
//
// Núcleo puro del cálculo de disponibilidad (Fase 2).
//
// Para aislar la lógica del manejo de fechas y husos horarios, el tiempo se
// expresa en "minutos desde medianoche" (en la zona horaria del centro) y se
// trabaja sobre un único día. Una capa aparte convertirá fechas reales
// (timestamptz + horario semanal + excepciones) a este modelo simplificado.

export type Range = {
  /** Inicio, en minutos desde medianoche (inclusive). */
  start: number;
  /** Fin, en minutos desde medianoche (exclusive, intervalo semiabierto [start, end)). */
  end: number;
};

export type Service = {
  id: string;
  name: string;
  /** Duración efectiva del tramo, en minutos (múltiplo de 15). */
  durationMinutes: number;
  /** Trabajadores simultáneos necesarios. */
  resourcesRequired: number;
};

export type Worker = {
  id: string;
  name: string;
  active: boolean;
  /** Jornada del trabajador para el día. `undefined` = hereda el horario del centro. */
  workingRanges?: Range[];
  /** Bajas / vacaciones del día. */
  absences?: Range[];
  /** IDs de servicio que puede hacer. `undefined`/`[]` = todos. */
  skillIds?: string[];
};

export type Booking = {
  workerId: string;
  /** Ocupación activa (reservas pendiente o confirmada). */
  range: Range;
};

export type AvailabilityInput = {
  /** Franjas de apertura del centro para el día (ya con excepciones aplicadas). */
  centerOpen: Range[];
  workers: Worker[];
  bookings: Booking[];
  /** Servicios elegidos, en orden de ejecución. */
  cart: Service[];
  /** Tamaño de la cuadrícula de huecos, en minutos. */
  stepMinutes: number;
};

/** Dos intervalos semiabiertos se solapan si uno empieza antes de que el otro acabe. */
export function overlaps(a: Range, b: Range): boolean {
  return a.start < b.end && b.start < a.end;
}

/** `cover` contiene por completo a `inner`. */
function covers(cover: Range, inner: Range): boolean {
  return cover.start <= inner.start && cover.end >= inner.end;
}

/** ¿El intervalo está dentro de alguna de las franjas? */
function isInsideRanges(ranges: Range[], inner: Range): boolean {
  return ranges.some((r) => covers(r, inner));
}

/** ¿El trabajador puede realizar el servicio según su especialización? */
function canDoService(worker: Worker, service: Service): boolean {
  const skills = worker.skillIds ?? [];
  return skills.length === 0 || skills.includes(service.id);
}

/** ¿Puede el trabajador cubrir el segmento para el servicio dado? */
export function workerCanCover(
  worker: Worker,
  service: Service,
  segment: Range,
  centerOpen: Range[],
  bookings: Booking[],
): boolean {
  if (!worker.active) return false; // 1. activo
  if (!canDoService(worker, service)) return false; // 2. especialidad

  const working = worker.workingRanges ?? centerOpen; // 3. jornada
  const absences = worker.absences ?? [];

  if (!isInsideRanges(working, segment)) return false;
  if (absences.some((a) => overlaps(a, segment))) return false;

  const occupied = bookings.some(
    // 4. libre
    (b) => b.workerId === worker.id && overlaps(b.range, segment),
  );
  if (occupied) return false;

  return true;
}

/** ¿Puede empezar el carrito completo a la hora `start`? */
export function isAvailable(
  centerOpen: Range[],
  workers: Worker[],
  bookings: Booking[],
  cart: Service[],
  start: number,
): boolean {
  let offset = 0;
  for (const service of cart) {
    const segment: Range = {
      start: start + offset,
      end: start + offset + service.durationMinutes,
    };
    const apt = workers.filter((w) =>
      workerCanCover(w, service, segment, centerOpen, bookings),
    );
    if (apt.length < service.resourcesRequired) return false;
    offset += service.durationMinutes;
  }
  return true;
}

/** Genera los huecos de inicio disponibles para un día. */
export function getAvailableSlots(input: AvailabilityInput): number[] {
  const total = input.cart.reduce((sum, s) => sum + s.durationMinutes, 0);
  const slots: number[] = [];

  for (const open of input.centerOpen) {
    let t = open.start;
    while (t + total <= open.end) {
      if (isAvailable(input.centerOpen, input.workers, input.bookings, input.cart, t)) {
        slots.push(t);
      }
      t += input.stepMinutes;
    }
  }

  return slots;
}
