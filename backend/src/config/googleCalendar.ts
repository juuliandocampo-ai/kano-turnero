import { google } from 'googleapis';
import dotenv from 'dotenv';

dotenv.config();

const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
// Las claves privadas a veces tienen saltos de línea escapados como \n, hay que convertirlos a saltos de línea reales.
const privateKey = process.env.GOOGLE_PRIVATE_KEY
  ? process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n')
  : undefined;

const calendarId = process.env.GOOGLE_CALENDAR_ID;

if (!clientEmail || !privateKey || !calendarId) {
  console.warn(
    'ADVERTENCIA: Faltan variables de entorno para Google Calendar API. Asegúrate de configurar GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY y GOOGLE_CALENDAR_ID.'
  );
}

// Inicialización de la autenticación por JWT (Service Account)
const auth = new google.auth.JWT(
  clientEmail,
  undefined,
  privateKey,
  ['https://www.googleapis.com/auth/calendar']
);

export const calendar = google.calendar({ version: 'v3', auth });
export const GOOGLE_CALENDAR_ID = calendarId || '';
