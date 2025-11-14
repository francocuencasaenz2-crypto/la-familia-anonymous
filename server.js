// =========================
//  LA FAMILIA ANONYMOUS COC
//  Servidor Oficial Node.js
// =========================

require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// =========================
// CONFIGURACIÓN
// =========================

const API_KEY = process.env.COC_API_KEY;
const BASE_URL = "https://api.clashofclans.com/v1";

const CLANS = {
  anonymous: "#2Q8YCJY90",
  latino: "#2RRQVRY28",
  escuela: "#2L8YUJP8Q"
};

// Archivos de historial
const BLACKLIST_FILE = "./data/blackList.json";
const EXPELLED_FILE = "./data/expelled.json";

// Crear archivos si no existen
if (!fs.existsSync("./data")) fs.mkdirSync("./data");
if (!fs.existsSync(BLACKLIST_FILE)) fs.writeFileSync(BLACKLIST_FILE, JSON.stringify({}));
if (!fs.existsSync(EXPELLED_FILE)) fs.writeFileSync(EXPELLED_FILE, JSON.stringify({}));

// =========================
// FUNCIONES
// =========================

async function getClanMembers(tag) {
  try {
    const response = await axios.get(`${BASE_URL}/clans/${encodeURIComponent(tag)}`, {
      headers: { Authorization: `Bearer ${API_KEY}` }
    });
    return response.data.memberList;
  } catch (error) {
    console.error("Error obteniendo miembros:", error.response?.data || error);
    return null;
  }
}

function loadJSON(filePath) {
  return JSON.parse(fs.readFileSync(filePath));
}

function saveJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// =========================
// ENDPOINTS DE DATOS
// =========================

app.get("/api/clan/:name", async (req, res) => {
  const clanName = req.params.name;
  if (!CLANS[clanName]) return res.status(400).json({ error: "Clan no válido" });

  const members = await getClanMembers(CLANS[clanName]);
  if (!members) return res.status(500).json({ error: "Error al obtener datos de la API" });

  res.json(members);
});

// =========================
// SISTEMA DE PUNTOS POR GUERRA
// =========================

// Agregar punto por no atacar al espejo
app.post("/api/addWarPoint", (req, res) => {
  const { playerTag, reason } = req.body; // reason: "No atacó espejo"
  if (!playerTag) return res.json({ error: "Tag requerido" });

  const blacklist = loadJSON(BLACKLIST_FILE);
  const expelled = loadJSON(EXPELLED_FILE);

  if (!blacklist[playerTag]) blacklist[playerTag] = { points: 0, history: [] };

  blacklist[playerTag].points += 1;
  blacklist[playerTag].history.push({ reason, date: new Date().toISOString() });

  if (blacklist[playerTag].points >= 5) {
    expelled[playerTag] = { expelledAt: new Date().toISOString(), totalPoints: blacklist[playerTag].points };
    delete blacklist[playerTag];
  }

  saveJSON(BLACKLIST_FILE, blacklist);
  saveJSON(EXPELLED_FILE, expelled);

  res.json({ message: "Punto agregado por guerra", blacklist, expelled });
});

// Top de ataques espejo
app.get("/api/top/war/:clan", async (req, res) => {
  const clanName = req.params.clan;
  if (!CLANS[clanName]) return res.status(400).json({ error: "Clan no válido" });

  const blacklist = loadJSON(BLACKLIST_FILE);
  const members = await getClanMembers(CLANS[clanName]);
  if (!members) return res.status(500).json({ error: "Error API" });

  // Filtrar miembros que tienen puntos (no atacaron espejo)
  const topWar = members.map(m => ({
    name: m.name,
    tag: m.tag,
    points: blacklist[m.tag]?.points || 0
  })).sort((a,b) => b.points - a.points).slice(0, 10);

  res.json(topWar);
});

// Obtener lista negra
app.get("/api/blacklist", (req, res) => res.json(loadJSON(BLACKLIST_FILE)));

// Obtener expulsados
app.get("/api/expelled", (req, res) => res.json(loadJSON(EXPELLED_FILE)));

// =========================
// ENDPOINTS HTML
// =========================

app.get("/anonymous", (req, res) => {
  res.sendFile(path.join(__dirname, "clan-anonymous.html"));
});

app.get("/latinoamerica", (req, res) => {
  res.sendFile(path.join(__dirname, "clan-latinoamerica_1.html"));
});

app.get("/nueva-escuela", (req, res) => {
  res.sendFile(path.join(__dirname, "clan-nueva-escuela.html"));
});

// =========================
// RESET MENSUAL DE PUNTOS
// =========================

function resetPuntosMensuales() {
  const blacklist = loadJSON(BLACKLIST_FILE);
  Object.keys(blacklist).forEach(tag => {
    blacklist[tag].points = 0;
    blacklist[tag].history.push({ reason: "Reseteo mensual", date: new Date().toISOString() });
  });
  saveJSON(BLACKLIST_FILE, blacklist);
}

// Comprobar cada 24h si es el primer día del mes
setInterval(() => {
  const today = new Date();
  if (today.getDate() === 1) resetPuntosMensuales();
}, 24*60*60*1000);

// =========================
// SERVIDOR INICIADO
// =========================

app.listen(3000, () => console.log("Servidor corriendo en http://localhost:3000"));
