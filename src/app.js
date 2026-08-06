const express = require("express");
const path = require("path");

const taskRoutes = require("./routes/taskRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

app.use(taskRoutes);
app.use(userRoutes);

module.exports = app;
