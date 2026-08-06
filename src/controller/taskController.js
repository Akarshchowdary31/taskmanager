const Task = require("../models/Task");
const taskFields = ["title", "description", "completed"];

const pickTaskFields = (source) => Object.fromEntries(
    taskFields
        .filter((field) => Object.prototype.hasOwnProperty.call(source, field))
        .map((field) => [field, source[field]])
);

// CREATE
const createTask = async (req, res) => {
    try {
        const task = await Task.create({ ...pickTaskFields(req.body), user: req.user.id });

        res.status(201).json({
            message: "Task Created Successfully",
            task
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// READ ALL
const getTasks = async (req, res) => {
    try {
        const tasks = await Task.find({ user: req.user.id }).sort({ _id: -1 });

        res.json({
            message: "All Tasks",
            tasks
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// READ ONE
const getTask = async (req, res) => {
    try {
        const task = await Task.findOne({ _id: req.params.id, user: req.user.id });

        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.json({
            message: "Task Found",
            task
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// UPDATE
const updateTask = async (req, res) => {
    try {
        const updatedTask = await Task.findOneAndUpdate(
            { _id: req.params.id, user: req.user.id },
            pickTaskFields(req.body),
            { new: true }
        );

        if (!updatedTask) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.json({
            message: "Task Updated Successfully",
            updatedTask
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// DELETE
const deleteTask = async (req, res) => {
    try {
        const deletedTask = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });

        if (!deletedTask) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.json({
            message: "Task Deleted Successfully",
            deletedTask
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    createTask,
    getTasks,
    getTask,
    updateTask,
    deleteTask,
};
