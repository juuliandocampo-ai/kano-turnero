const API_BASE_URL = import.meta.env.VITE_API_URL || '[https://kano-turnero.onrender.com](https://kano-turnero.onrender.com)';

export interface TimeSlot {
  start: string;
  end: string;
  label: string;
}

export interface BookingPayload {
  nombre: string;
  telefono: string;
  email: string;
  servicio: 'Masajes' | 'Reiki' | 'Sesión conjunta';
  start: string; // ISO String del bloque
}

export interface BookingResponse {
  message: string;
  bookingId: string;
  event: {
    title: string;
    start: string;
    end: string;
  };
}

/**
 * Obtiene los horarios disponibles para una fecha específica (YYYY-MM-DD)
 * y un servicio determinado (la duración varía según el servicio).
 */
export async function fetchAvailableSlots(dateStr: string, servicio: string): Promise<TimeSlot[]> {
  const response = await fetch(`${API_BASE_URL}/slots?date=${dateStr}&servicio=${encodeURIComponent(servicio)}`);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Error al obtener la disponibilidad.');
  }
  return response.json();
}

/**
 * Registra una reserva en el servidor
 */
export async function createBooking(payload: BookingPayload): Promise<BookingResponse> {
  const response = await fetch(`${API_BASE_URL}/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Error al crear la reserva.');
  }

  return response.json();
}
