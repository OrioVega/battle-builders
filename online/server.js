const express = require("express");
const app = express();
const http = require("http");
const server = http.createServer(app);
const { Server } = require("socket.io");
const io = new Server(server);

app.use(express.static("public"));

app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/menu.html");
});

const players = [null, null];

io.on("connection", (socket) => {

    let index = players[0] === null ? 0 : 1;
    players[index] = socket.id;

    socket.emit("playerIndex", index);

    console.log("Jugador", index, "conectado");

    socket.on("placeBlock", (data)=>{
        socket.broadcast.emit("blockPlaced", data);
    });

    socket.on("disconnect", () => {
        players[index] = null;
    });
});


server.listen(3000, () => {
    console.log("Servidor corriendo en http://localhost:3000");
});