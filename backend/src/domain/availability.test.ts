// backend/src/domain/availability.test.ts
//
// Suite del núcleo de disponibilidad. Cada test verifica una de las reglas
// de la función pura (activo, especialidad, jornada, ausencias, ocupación,
// tramos secuenciales y cuadrícula de 15 min).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getAvailableSlots,
  isAvailable,
  type AvailabilityInput,
  type Booking,
  type Range,
  type Service,
  type Worker,
} from './availability.ts';

/** Convierte hora:minuto a minutos desde medianoche. */
const at = (h: number, m = 0): number => h * 60 + m;

const WASH: Service = { id: 'wash', name: 'Lavado', durationMinutes: 30, resourcesRequired: 1 };
const OZONE: Service = { id: 'ozone', name: 'Ozono', durationMinutes: 30, resourcesRequired: 1 };
const DETAIL: Service = { id: 'detail', name: 'Detailing completo', durationMinutes: 60, resourcesRequired: 2 };

const maria: Worker = { id: 'maria', name: 'María', active: true, skillIds: ['wash', 'ozone', 'detail'] };
const juan: Worker = { id: 'juan', name: 'Juan', active: true, skillIds: ['wash', 'detail'] };

const morning: Range = { start: at(9), end: at(13) }; // 09:00–13:00

function makeInput(overrides: Partial<AvailabilityInput> = {}): AvailabilityInput {
  return {
    centerOpen: [morning],
    workers: [],
    bookings: [],
    cart: [WASH],
    stepMinutes: 15,
    ...overrides,
  };
}

test('un trabajador libre hace disponible el primer hueco', () => {
  const input = makeInput({ workers: [juan] });
  assert.ok(getAvailableSlots(input).includes(at(9)));
});

test('una reserva adyacente no bloquea el hueco (intervalo semiabierto)', () => {
  // Juan ocupado de 09:00 a 09:30 → puede atender a partir de las 09:30.
  const bookings: Booking[] = [{ workerId: 'juan', range: { start: at(9), end: at(9, 30) } }];
  const input = makeInput({ workers: [juan], bookings });
  assert.equal(isAvailable(input.centerOpen, input.workers, input.bookings, input.cart, at(9, 30)), true);
});

test('una reserva solapada bloquea el hueco', () => {
  const bookings: Booking[] = [{ workerId: 'juan', range: { start: at(9), end: at(10) } }];
  const input = makeInput({ workers: [juan], bookings });
  assert.equal(isAvailable(input.centerOpen, input.workers, input.bookings, input.cart, at(9, 30)), false);
});

test('un trabajador inactivo no cuenta', () => {
  const inactive: Worker = { id: 'x', name: 'X', active: false };
  const input = makeInput({ workers: [inactive] });
  assert.equal(isAvailable(input.centerOpen, input.workers, input.bookings, input.cart, at(9)), false);
});

test('solo un trabajador especialista puede cubrir el servicio', () => {
  // Ozono solo lo hace María. Ocupada de 09:00 a 09:30 → 09:00 no disponible.
  const busyMaria: Booking[] = [{ workerId: 'maria', range: { start: at(9), end: at(9, 30) } }];
  const input = makeInput({ workers: [maria, juan], cart: [OZONE], bookings: busyMaria });
  assert.equal(isAvailable(input.centerOpen, input.workers, input.bookings, input.cart, at(9)), false);
  // A las 09:30 María queda libre → sí disponible (Juan no puede hacer ozono).
  assert.equal(isAvailable(input.centerOpen, input.workers, input.bookings, input.cart, at(9, 30)), true);
});

test('un trabajador sin especialidades puede hacer cualquier servicio', () => {
  const todoterreno: Worker = { id: 't', name: 'Todoterreno', active: true }; // sin skillIds
  const input = makeInput({ workers: [todoterreno], cart: [OZONE] });
  assert.equal(isAvailable(input.centerOpen, input.workers, input.bookings, input.cart, at(9)), true);
});

test('un servicio que requiere 2 trabajadores falla si solo hay 1 libre', () => {
  const input = makeInput({ workers: [maria, juan], cart: [DETAIL] });
  assert.equal(isAvailable(input.centerOpen, input.workers, input.bookings, input.cart, at(9)), true);

  // Juan ocupado → solo María libre → no llegan a 2.
  const busyJuan: Booking[] = [{ workerId: 'juan', range: { start: at(9), end: at(10) } }];
  assert.equal(isAvailable(input.centerOpen, input.workers, busyJuan, input.cart, at(9)), false);
});

test('un trabajador sin jornada hereda la del centro; con jornada propia la respeta', () => {
  const laura: Worker = { id: 'laura', name: 'Laura', active: true }; // hereda 09:00–13:00
  const pepe: Worker = {
    id: 'pepe',
    name: 'Pepe',
    active: true,
    workingRanges: [{ start: at(10), end: at(12) }], // jornada propia 10:00–12:00
  };

  assert.equal(isAvailable([morning], [laura], [], [WASH], at(9)), true);
  assert.equal(isAvailable([morning], [pepe], [], [WASH], at(9)), false);
  assert.equal(isAvailable([morning], [pepe], [], [WASH], at(10)), true);
});

test('una baja/vacación bloquea al trabajador en ese rango', () => {
  const ana: Worker = { id: 'ana', name: 'Ana', active: true, absences: [{ start: at(9), end: at(10) }] };
  assert.equal(isAvailable([morning], [ana], [], [WASH], at(9)), false); // dentro de la baja
  assert.equal(isAvailable([morning], [ana], [], [WASH], at(10)), true); // fuera de la baja
});

test('multi-servicio secuencial: el segundo tramo necesita a la especialista', () => {
  const cart = [WASH, OZONE]; // 30 + 30 = 60 min

  // María libre → viable a las 09:00.
  assert.equal(isAvailable([morning], [maria, juan], [], cart, at(9)), true);

  // María ocupada en el SEGUNDO tramo [09:30, 10:00) → 09:00 inválido.
  const busyMaria: Booking[] = [{ workerId: 'maria', range: { start: at(9, 30), end: at(10) } }];
  assert.equal(isAvailable([morning], [maria, juan], busyMaria, cart, at(9)), false);

  // A las 10:00 ambos tramos quedan cubiertos (María libre en el segundo).
  assert.equal(isAvailable([morning], [maria, juan], [], cart, at(10)), true);
});

test('no se genera un hueco si el carrito no cabe antes del cierre', () => {
  const shortOpen: Range = { start: at(9), end: at(12) }; // cierra a las 12:00
  const cart = [WASH, OZONE]; // 60 min → último inicio válido 11:00
  const input = makeInput({ centerOpen: [shortOpen], workers: [maria, juan], cart });

  const slots = getAvailableSlots(input);
  assert.ok(slots.includes(at(11)));
  assert.ok(!slots.includes(at(11, 15)));
});

test('la cuadrícula genera huecos cada 15 minutos dentro del horario', () => {
  const shortOpen: Range = { start: at(9), end: at(11) }; // 09:00–11:00
  const input = makeInput({ centerOpen: [shortOpen], workers: [juan], cart: [WASH] });

  // Servicio de 30 min, cierre a las 11:00 → último inicio 10:30.
  assert.deepEqual(getAvailableSlots(input), [
    at(9), at(9, 15), at(9, 30), at(9, 45), at(10), at(10, 15), at(10, 30),
  ]);
});
