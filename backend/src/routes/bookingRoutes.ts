import { Router } from 'express';
import { getAvailableSlots, createBooking } from '../controllers/bookingController';

const router = Router();

// Endpoint para consultar disponibilidad
router.get('/slots', getAvailableSlots);

// Endpoint para crear reserva
router.post('/create', createBooking);

export default router;
