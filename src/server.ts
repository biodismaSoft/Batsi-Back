import "dotenv/config"
import { app } from "./app"

// Railway inyecta PORT automáticamente; el fallback es solo para local.
const PORT = Number(process.env.PORT) || 3000

app.listen(PORT, () => {
    console.log(`Servidor corriendo en ${PORT}`)
})