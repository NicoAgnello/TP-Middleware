const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;
const fs = require("fs");
const PATH = "./dispositivos.json";
// Leer
const cargarDispositivos = () => {
  if (!fs.existsSync(PATH)) return [];
  return JSON.parse(fs.readFileSync(PATH, "utf-8"));
};

// Guardar
const guardarDispositivos = (data) => {
  fs.writeFileSync(PATH, JSON.stringify(data, null, 2));
};

let dispositivos = cargarDispositivos();

// Middleware de autenticación
const autenticar = (req, res, next) => {
  const token = req.headers["authorization"];

  if (!token || token !== "1234") {
    return res.status(401).json({ error: "No autorizado" });
  }

  next();
};

const esIpValida = (ip) => {
  const regex =
    /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)$/;
  return regex.test(ip);
};

const consoleLogs = (req, res, next) => {
  let ruta = req.path;
  let metodo = req.method;
  console.log(ruta + " " + metodo);
  next();
};

const validarDispositivo = (req, res, next) => {
  const { nombre, ip, tipo } = req.body;
  if (esIpValida(ip) && nombre != "" && tipo) {
    next();
  } else {
    return res.status(404).json("Faltan datos o la ip es invalida");
  }
};

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(consoleLogs);

// Rutas
app.get("/", (req, res) => {
  res.json({ message: "Servidor funcionando 🚀" });
});

// Get - Con filtro opcional
app.get("/dispositivos", autenticar, (req, res) => {
  const { estado } = req.query;

  if (estado) {
    const filtrados = dispositivos.filter((d) => d.estado === estado);
    return res.json(filtrados);
  }
  res.json(dispositivos);
});

app.get("/dispositivos/:id", (req, res) => {
  const dispositivo = dispositivos.find((d) => d.id === Number(req.params.id));
  if (!dispositivo)
    return res.status(404).json({ error: "Dispositivo no encontrado" });
  res.json(dispositivo);
});

app.post("/dispositivos", validarDispositivo, (req, res) => {
  const { nombre, ip, estado, tipo } = req.body;

  const nuevoId =
    dispositivos.length > 0
      ? Math.max(...dispositivos.map((d) => d.id)) + 1
      : 1;
  const nuevo = {
    id: nuevoId,
    nombre,
    ip,
    estado,
    tipo,
    createdAt: new Date().toISOString(),
  };
  dispositivos.push(nuevo);
  guardarDispositivos(dispositivos); // ✅
  res.status(201).json(nuevo);
});

app.put("/dispositivos/:id", (req, res) => {
  const index = dispositivos.findIndex((d) => d.id === Number(req.params.id));
  if (index === -1)
    return res.status(404).json({ error: "Dispositivo no encontrado" });

  const { nombre, ip, estado, tipo } = req.body;
  dispositivos[index] = {
    ...dispositivos[index],
    ...(nombre && { nombre }),
    ...(ip && { ip }),
    ...(estado && { estado }),
    ...(tipo && { tipo }),
  };
  guardarDispositivos(dispositivos);
  res.json(dispositivos[index]);
});

app.delete("/dispositivos/:id", (req, res) => {
  const index = dispositivos.findIndex((d) => d.id === Number(req.params.id));
  if (index === -1)
    return res.status(404).json({ error: "Dispositivo no encontrado" });

  const eliminado = dispositivos.splice(index, 1)[0];
  guardarDispositivos(dispositivos);
  res.json({ mensaje: "Dispositivo eliminado", dispositivo: eliminado });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
