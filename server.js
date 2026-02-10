const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);

app.use(express.static("public"));

let users = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join", (data) => {
    users[socket.id] = data.name || "User";
    socket.emit("joined", { id: socket.id });
    console.log("Users:", users);
  });

  socket.on("signal", (data) => {
    io.to(data.target).emit("signal", {
      signal: data.signal,
      sender: socket.id,
    });
  });

  socket.on("distance", (distance) => {
    // broadcast distance to the other user
    socket.broadcast.emit("distance", distance);
  });

  socket.on("disconnect", () => {
    delete users[socket.id];
    console.log("User disconnected. Remaining:", users);
  });
});

http.listen(5000, () => console.log("Server running on port 5000"));
