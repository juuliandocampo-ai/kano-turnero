import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bookingRoutes from './routes/bookingRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());

// Rutas
app.use('/api/bookings', bookingRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Arrancar servidor si no es importado como módulo de testing
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor de Turnos corriendo en http://localhost:${PORT}`);
  });
}

export default app;
