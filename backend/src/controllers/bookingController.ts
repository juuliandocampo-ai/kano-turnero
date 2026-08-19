import { Request, Response } from 'express';
import { DateTime } from 'luxon';
import { calendar, GOOGLE_CALENDAR_ID } from '../config/googleCalendar';

const TIMEZONE = 'America/Argentina/Buenos_Aires';

// Correos de notificación por servicio
const EMAIL_MASAJES = process.env.EMAIL_MASAJES || 'Karinachamorro2171@gmail.com';
const EMAIL_REIKI = process.env.EMAIL_REIKI || 'marielchillemi@gmail.com';

// Días permitidos: Lunes (1), Miércoles (3), Viernes (5)
const ALLOWED_WEEKDAYS = [1, 3, 5];

// Horarios fijos de inicio de turno
const SLOT_START_HOURS = [15, 16, 17, 18, 19];

// Duración por servicio (en minutos)
type ServiceType = 'Masajes' | 'Reiki' | 'Sesión conjunta';

function getServiceDuration(servicio: string): number {
  switch (servicio) {
    case 'Masajes':
    case 'Reiki':
      return 45;
    case 'Sesión conjunta':
      return 90;
    default:
      return 60; // fallback
  }
}

interface TimeBlock {
  start: string; // ISO string en timezone de Argentina
  end: string;   // ISO string en timezone de Argentina
  label: string; // Ej: "15:00 - 15:45"
}

/**
 * Genera los bloques de turnos estáticos para un día determinado,
 * con la duración correspondiente al servicio seleccionado.
 */
function generateSlots(dateStr: string, servicio: string): TimeBlock[] {
  const blocks: TimeBlock[] = [];
  const durationMinutes = getServiceDuration(servicio);

  for (const hour of SLOT_START_HOURS) {
    const start = DateTime.fromISO(dateStr, { zone: TIMEZONE }).set({
      hour,
      minute: 0,
      second: 0,
      millisecond: 0,
    });

    const end = start.plus({ minutes: durationMinutes });

    blocks.push({
      start: start.toISO() || '',
      end: end.toISO() || '',
      label: `${start.toFormat('HH:mm')} - ${end.toFormat('HH:mm')}`,
    });
  }

  return blocks;
}

/**
 * Endpoint para obtener la disponibilidad de un día específico.
 * GET /api/bookings/slots?date=YYYY-MM-DD&servicio=Masajes|Reiki|Sesión conjunta
 */
export const getAvailableSlots = async (req: Request, res: Response): Promise<void> => {
  try {
    const { date, servicio } = req.query;

    if (!date || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'La fecha es requerida y debe estar en formato YYYY-MM-DD.' });
      return;
    }

    if (!servicio || typeof servicio !== 'string') {
      res.status(400).json({ error: 'El servicio es requerido.' });
      return;
    }

    // Validar que el día sea Lunes, Miércoles o Viernes
    const requestedDate = DateTime.fromISO(date, { zone: TIMEZONE });
    if (!ALLOWED_WEEKDAYS.includes(requestedDate.weekday)) {
      // Luxon weekday: 1=Lunes ... 7=Domingo
      res.status(400).json({ error: 'Los turnos solo están disponibles los días Lunes, Miércoles y Viernes.' });
      return;
    }

    // 1. Generar los bloques estáticos para el día según el servicio
    const slotBlocks = generateSlots(date, servicio);
    if (slotBlocks.length === 0) {
      res.json([]);
      return;
    }

    // Definir la ventana de búsqueda de eventos en Google Calendar
    const timeMin = slotBlocks[0].start;
    const timeMax = slotBlocks[slotBlocks.length - 1].end;

    // 2. Consultar los eventos ocupados en Google Calendar
    const calendarResponse = await calendar.events.list({
      calendarId: GOOGLE_CALENDAR_ID,
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: 'startTime',
    });

    const events = calendarResponse.data.items || [];

    // 3. Filtrar bloques que se solapen con eventos existentes
    const availableSlots = slotBlocks.filter((block) => {
      const blockStart = DateTime.fromISO(block.start);
      const blockEnd = DateTime.fromISO(block.end);

      // Si algún evento del calendario se solapa con este bloque, queda descartado
      const hasOverlap = events.some((event) => {
        const eventStartStr = event.start?.dateTime || event.start?.date;
        const eventEndStr = event.end?.dateTime || event.end?.date;

        if (!eventStartStr || !eventEndStr) return false;

        const eventStart = DateTime.fromISO(eventStartStr);
        const eventEnd = DateTime.fromISO(eventEndStr);

        // Lógica de solapamiento: start1 < end2 AND start2 < end1
        return blockStart < eventEnd && eventStart < blockEnd;
      });

      return !hasOverlap;
    });

    res.json(availableSlots);
  } catch (error: any) {
    console.error('Error al consultar disponibilidad:', error);
    res.status(500).json({
      error: 'Error interno al consultar la disponibilidad en Google Calendar.',
      details: error.message,
    });
  }
};

/**
 * Endpoint para crear una reserva.
 * POST /api/bookings/create
 * Body: { nombre: string, telefono: string, email: string, servicio: "Masajes" | "Reiki" | "Sesión conjunta", start: string }
 */
export const createBooking = async (req: Request, res: Response): Promise<void> => {
  try {
    const { nombre, telefono, email, servicio, start } = req.body;

    // Validaciones básicas
    if (!nombre || !telefono || !email || !servicio || !start) {
      res.status(400).json({ error: 'Todos los campos (nombre, telefono, email, servicio, start) son obligatorios.' });
      return;
    }

    const validServices: ServiceType[] = ['Masajes', 'Reiki', 'Sesión conjunta'];
    if (!validServices.includes(servicio)) {
      res.status(400).json({ error: 'El servicio debe ser "Masajes", "Reiki" o "Sesión conjunta".' });
      return;
    }

    // Parsear el inicio solicitado asegurando la zona horaria
    const requestedStart = DateTime.fromISO(start, { zone: TIMEZONE });
    if (!requestedStart.isValid) {
      res.status(400).json({ error: 'La fecha de inicio (start) no es un formato ISO válido.' });
      return;
    }

    // Validar que el día sea Lunes, Miércoles o Viernes
    if (!ALLOWED_WEEKDAYS.includes(requestedStart.weekday)) {
      res.status(400).json({ error: 'Los turnos solo están disponibles los días Lunes, Miércoles y Viernes.' });
      return;
    }

    // Validar que la hora de inicio sea una de las permitidas
    if (!SLOT_START_HOURS.includes(requestedStart.hour) || requestedStart.minute !== 0) {
      res.status(400).json({ error: 'El horario solicitado no corresponde a un turno válido.' });
      return;
    }

    const durationMinutes = getServiceDuration(servicio);
    const requestedEnd = requestedStart.plus({ minutes: durationMinutes });

    // 1. Doble verificación de disponibilidad antes de reservar (evita condiciones de carrera)
    const timeMin = requestedStart.toISO() || '';
    const timeMax = requestedEnd.toISO() || '';

    const calendarResponse = await calendar.events.list({
      calendarId: GOOGLE_CALENDAR_ID,
      timeMin,
      timeMax,
      singleEvents: true,
    });

    const overlappingEvents = calendarResponse.data.items || [];
    const isOccupied = overlappingEvents.some((event) => {
      const eventStartStr = event.start?.dateTime || event.start?.date;
      const eventEndStr = event.end?.dateTime || event.end?.date;
      if (!eventStartStr || !eventEndStr) return false;

      const eventStart = DateTime.fromISO(eventStartStr);
      const eventEnd = DateTime.fromISO(eventEndStr);

      return requestedStart < eventEnd && eventStart < requestedEnd;
    });

    if (isOccupied) {
      res.status(409).json({ error: 'El horario solicitado ya no está disponible.' });
      return;
    }

    // 2. Definir los invitados (attendees) según el servicio
    let attendees: { email: string }[] = [];
    switch (servicio) {
      case 'Masajes':
        attendees = [{ email: EMAIL_MASAJES }];
        break;
      case 'Reiki':
        attendees = [{ email: EMAIL_REIKI }];
        break;
      case 'Sesión conjunta':
        attendees = [{ email: EMAIL_MASAJES }, { email: EMAIL_REIKI }];
        break;
    }

    // 3. Insertar el evento en Google Calendar y disparar notificaciones
    const eventTitle = `[${servicio}] - ${nombre}`;
    const eventDescription = `Cliente: ${nombre}\nTeléfono: ${telefono}\nEmail: ${email}\nServicio: ${servicio}`;

    const newEvent = await calendar.events.insert({
      calendarId: GOOGLE_CALENDAR_ID,

      requestBody: {
        summary: eventTitle,
        description: eventDescription,

        start: {
          dateTime: requestedStart.toISO(),
          timeZone: TIMEZONE,
        },
        end: {
          dateTime: requestedEnd.toISO(),
          timeZone: TIMEZONE,
        },
      },
    });

    res.status(201).json({
      message: 'Reserva creada exitosamente.',
      bookingId: newEvent.data.id,
      event: {
        title: newEvent.data.summary,
        start: newEvent.data.start?.dateTime,
        end: newEvent.data.end?.dateTime,
      },
    });
  } catch (error: any) {
    console.error('Error al crear reserva:', error);
    res.status(500).json({
      error: 'Error interno al crear el evento en Google Calendar.',
      details: error.message,
    });
  }
};
