const mongoose = require("mongoose");
const Product = require("../models/Product");
require("dotenv").config();

const mongoURI = process.env.MONGODB_URI;

const serviciosSafeWave = [
  {
    name: "Kit Piloto SafeWave Mixquiahuala",
    category: "Paquete 1 · Dispositivos",
    description:
      "Arranque del programa: pulseras listas para entregar a las usuarias, con alertas que llegan al mismo tiempo a la Instancia de la Mujer y a Seguridad Pública.",
    price: 0,
    image: "/img/s1.jpg",
    specs: [
      "10 pulseras SafeWave con botón de pánico, GPS y módulo celular 4G/LTE",
      "Confirmación silenciosa por vibración al enviar la alerta",
      "Registro de cada usuaria y sus contactos de emergencia",
      "Capacitación de uso para usuarias y personal"
    ]
  },
  {
    name: "Estudio de Cobertura Celular",
    category: "Paquete 2 · Diagnóstico",
    description:
      "Antes de entregar las pulseras, revisamos en campo dónde la señal celular es débil para saber en qué zonas la alerta podría tardar o no llegar.",
    price: 0,
    image: "/img/s2.jpg",
    specs: [
      "Medición de señal 4G/LTE en colonias y comunidades del municipio",
      "Mapa de cobertura con las zonas sin señal marcadas",
      "Pruebas de envío de alerta desde puntos clave con 2 pulseras de prueba",
      "Reporte con recomendaciones para la Instancia de la Mujer y Seguridad Pública"
    ]
  },
  {
    name: "Dashboard Operacional",
    category: "Paquete 3 · Monitoreo",
    description:
      "Panel web donde la Instancia de la Mujer y Seguridad Pública reciben las alertas en tiempo real y coordinan la atención.",
    price: 0,
    image: "/img/s3.jpg",
    specs: [
      "Monitoreo de hasta 50 pulseras al mismo tiempo",
      "Mapa en vivo con la ubicación GPS de cada alerta",
      "Alertas sonoras y visuales automáticas",
      "Acceso para el personal de la Instancia de la Mujer y de Seguridad Pública",
      "Historial de alertas con fecha, hora y ubicación como evidencia"
    ]
  }
];

// Nombres de versiones anteriores que hay que quitar de la BD para que no salgan repetidos
const nombresAnteriores = [
  "Kit Piloto SafeWave Tlahuelilpan",
  "Kit Piloto SafeWave ",
  "Kit Piloto SafeWave",
  "Estudio de Cobertura RF",
  "Dashboard Operacional React"
];

const seedDB = async () => {
  try {
    await mongoose.connect(mongoURI);

    // Borra solo los paquetes de SafeWave (viejos y nuevos); los demás productos no se tocan
    const nombres = [...nombresAnteriores, ...serviciosSafeWave.map((s) => s.name)];
    const { deletedCount } = await Product.deleteMany({ name: { $in: nombres } });
    console.log(`Paquetes anteriores eliminados: ${deletedCount}`);

    await Product.insertMany(serviciosSafeWave);
    console.log("¡Paquetes de SafeWave actualizados correctamente!");
    process.exit();
  } catch (error) {
    console.error("Error al ejecutar el seeder:", error);
    process.exit(1);
  }
};

seedDB();