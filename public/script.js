// 🎮 Script para consultar información de jugadores COC
document.getElementById("btnBuscar").addEventListener("click", buscarJugador);

async function buscarJugador() {
    const tag = document.getElementById("playerTag").value;

    if (!tag) {
        alert("❌ Ingresa un TAG de jugador.");
        return;
    }

    document.getElementById("resultado").innerHTML = "⏳ Buscando jugador...";

    try {
        // Llamada al servidor Node.js
        const response = await fetch(`http://localhost:3000/player/${encodeURIComponent(tag)}`);
        const data = await response.json();

        if (data.reason) {
            document.getElementById("resultado").innerHTML = "❌ No se encontró el jugador.";
            return;
        }

        mostrarDatos(data);

    } catch (error) {
        document.getElementById("resultado").innerHTML = "⚠️ Error al conectar con el servidor.";
        console.error(error);
    }
}

function mostrarDatos(p) {
    document.getElementById("resultado").innerHTML = `
        <h3>👤 ${p.name}</h3>
        <p><strong>Nivel:</strong> ${p.expLevel}</p>
        <p><strong>Trofeos:</strong> ${p.trophies}</p>
        <p><strong>Mejor Trofeos:</strong> ${p.bestTrophies}</p>
        <p><strong>TH:</strong> ${p.townHallLevel}</p>
        <p><strong>Guerra Estrellas Totales:</strong> ${p.warStars}</p>
        <p><strong>Clan:</strong> ${p.clan ? p.clan.name : "Sin clan"}</p>
    `;
}
