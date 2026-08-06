const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");

const {
    createTask,
    getTasks,
    getTask,
    updateTask,
    deleteTask,
} = require("../controller/taskController");

const router = express.Router();

router.post("/tasks", authMiddleware, createTask);

router.get("/tasks", authMiddleware, getTasks);

router.get("/tasks/:id", authMiddleware, getTask);

router.put("/tasks/:id", authMiddleware, updateTask);

router.delete("/tasks/:id", authMiddleware, deleteTask);

module.exports = router;