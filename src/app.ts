import express from 'express';
import cors from 'cors';
import { authMiddleware } from './middlewares/auth.middleware';
import { cirugiaRouter } from './modules/Cirugia/cirugia.router';
import { enviosRouter } from './modules/Envios/envios.router';
import { reportesVisitasRouter } from './modules/ReportesVisitas/reportesVisitas.router';
import { reportesVentasRouter } from './modules/ReportesVentas/reportesVentas.router';
import { perfilRouter } from './modules/Perfil/perfil.router';
import { usuariosRouter } from './modules/Usuarios/usuarios.router';
import { pushTokensRouter } from './modules/PushTokens/pushTokens.router';

const app = express();

// CORS: permite que la app web (Expo en localhost:8081) llame al backend.
// En dev abrimos todos los orígenes; en producción restringe con
// { origin: ['https://tu-dominio'] }.
app.use(cors());

app.use(express.json());

app.use('/api', authMiddleware);
app.use('/api/me', perfilRouter);
app.use('/api/me/push-token', pushTokensRouter);
app.use('/api/usuarios', usuariosRouter);
app.use('/api/cirugias', cirugiaRouter);
app.use('/api/envios', enviosRouter);
app.use('/api/reportes/visitas', reportesVisitasRouter);
app.use('/api/reportes/ventas', reportesVentasRouter);

export { app };