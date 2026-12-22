
// const express = require("express");
// const app = express();
// const path = require("path");

// const port = process.env.PORT || 4000;
// const server = app.listen(port, () => {
//     console.log(`Server is listening on port ${port}`);
// });

// app.use(express.static(path.join(__dirname, "public")));

// // Initialize socket.io
// const io = require("socket.io")(server);
// io.on("connection", onConnected);

// let socketConnected = new Set();


// function onConnected(socket) {
//     console.log(`Connected: ${socket.id}`);
//     socketConnected.add(socket.id);

//     io.emit('total-client', socketConnected.size);

//     socket.on('disconnect', () => {
//         console.log(`Socket Disconnected: ${socket.id}`);
//         socketConnected.delete(socket.id);
//         io.emit('total-client', socketConnected.size);
//     });

//     socket.on('message', (data) => {
//         console.log(data);
//         socket.broadcast.emit('chat-message', data);
//     });

//     socket.on('feedback', (data) => {
//         socket.broadcast.emit('feedback', data);
//     });
// }



const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.static(__dirname + "/public"));  // Serves static files

let clients = 0;

io.on('connection', (socket) => {
    clients++;
    io.emit('total-client', clients);

    console.log(`Client connected: ${socket.id}, Total: ${clients}`);

    socket.on('message', (data) => {
        socket.broadcast.emit('chat-message', data);
    });

    socket.on('feedback', (data) => {
        socket.broadcast.emit('feedback', data);
    });

    socket.on('disconnect', () => {
        clients--;
        io.emit('total-client', clients);
        console.log(`Client disconnected: ${socket.id}, Total: ${clients}`);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
