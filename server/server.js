
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const db = require("./database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

// ======================================
// JWT AUTHENTICATION
// ======================================

function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access denied. Please login first."
        });
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({
            message: "Server authentication configuration error."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, user) => {
        if (error) {
            return res.status(403).json({
                message: "Invalid or expired token."
            });
        }

        req.user = user;
        next();
    });
}

// ======================================
// PUBLIC APIs
// ======================================

// Welcome API
app.get("/api", (req, res) => {
    res.json({
        message: "Welcome to TaskFlow API!",
        status: "Server is running"
    });
});

// ======================================
// USER REGISTRATION
// ======================================

app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password || !role) {
            return res.status(400).json({
                message: "Please provide all required details."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters."
            });
        }

        const validRoles = ["Admin", "Manager", "Team Member"];

        if (!validRoles.includes(role)) {
            return res.status(400).json({
                message: "Invalid role."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = db.prepare(
            "SELECT id FROM users WHERE email = ?"
        ).get(normalizedEmail);

        if (existingUser) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = db.prepare(`
            INSERT INTO users (name, email, password, role)
            VALUES (?, ?, ?, ?)
        `).run(
            name.trim(),
            normalizedEmail,
            hashedPassword,
            role
        );

        res.status(201).json({
            message: "Registration successful!",
            userId: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({
            message: "Unable to register user."
        });
    }
});

// ======================================
// USER LOGIN
// ======================================

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const user = db.prepare(
            "SELECT * FROM users WHERE email = ?"
        ).get(email.trim().toLowerCase());

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "Server authentication configuration error."
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "2h" }
        );

        res.json({
            message: "Login successful!",
            token: token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({
            message: "Unable to login."
        });
    }
});

// ======================================
// PROJECT APIs
// ======================================

// GET all projects
app.get("/api/projects", authenticateToken, (req, res) => {
    try {
        const projects = db.prepare(
            "SELECT * FROM projects ORDER BY id DESC"
        ).all();

        res.json(projects);
    } catch (error) {
        console.error("Project fetch error:", error);
        res.status(500).json({
            message: "Unable to fetch projects."
        });
    }
});

// ADD project
app.post("/api/projects", authenticateToken, (req, res) => {
    try {
        const { name, description, manager, deadline, status } = req.body;

        if (!name || !manager || !deadline || !status) {
            return res.status(400).json({
                message: "Please provide all required project details."
            });
        }

        const result = db.prepare(`
            INSERT INTO projects
            (name, description, manager, deadline, status)
            VALUES (?, ?, ?, ?, ?)
        `).run(
            name.trim(),
            description || "",
            manager.trim(),
            deadline,
            status
        );

        res.status(201).json({
            message: "Project added successfully!",
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Project save error:", error);
        res.status(500).json({
            message: "Unable to save project."
        });
    }
});

// UPDATE project
app.put("/api/projects/:id", authenticateToken, (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, manager, deadline, status } = req.body;

        if (!name || !manager || !deadline || !status) {
            return res.status(400).json({
                message: "Please provide all required project details."
            });
        }

        const result = db.prepare(`
            UPDATE projects
            SET name = ?, description = ?, manager = ?,
                deadline = ?, status = ?
            WHERE id = ?
        `).run(
            name.trim(),
            description || "",
            manager.trim(),
            deadline,
            status,
            id
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Project not found."
            });
        }

        res.json({
            message: "Project updated successfully!"
        });

    } catch (error) {
        console.error("Project update error:", error);
        res.status(500).json({
            message: "Unable to update project."
        });
    }
});

// DELETE project
app.delete("/api/projects/:id", authenticateToken, (req, res) => {
    try {
        const result = db.prepare(
            "DELETE FROM projects WHERE id = ?"
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Project not found."
            });
        }

        res.json({
            message: "Project deleted successfully!"
        });

    } catch (error) {
        console.error("Project delete error:", error);
        res.status(500).json({
            message: "Unable to delete project."
        });
    }
});

// ======================================
// TASK APIs
// ======================================

// GET tasks
app.get("/api/tasks", authenticateToken, (req, res) => {
    try {
        const tasks = db.prepare(
            "SELECT * FROM tasks ORDER BY id DESC"
        ).all();

        res.json(tasks);
    } catch (error) {
        console.error("Task fetch error:", error);
        res.status(500).json({
            message: "Unable to fetch tasks."
        });
    }
});

// ADD task
app.post("/api/tasks", authenticateToken, (req, res) => {
    try {
        const { title, project, assignedTo, deadline, status } = req.body;

        if (!title || !project || !assignedTo || !deadline || !status) {
            return res.status(400).json({
                message: "Please provide all required task details."
            });
        }

        const result = db.prepare(`
            INSERT INTO tasks
            (title, project, assignedTo, deadline, status)
            VALUES (?, ?, ?, ?, ?)
        `).run(
            title.trim(),
            project.trim(),
            assignedTo.trim(),
            deadline,
            status
        );

        res.status(201).json({
            message: "Task added successfully!",
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Task save error:", error);
        res.status(500).json({
            message: "Unable to save task."
        });
    }
});

// UPDATE task
app.put("/api/tasks/:id", authenticateToken, (req, res) => {
    try {
        const { title, project, assignedTo, deadline, status } = req.body;

        if (!title || !project || !assignedTo || !deadline || !status) {
            return res.status(400).json({
                message: "Please provide all required task details."
            });
        }

        const result = db.prepare(`
            UPDATE tasks
            SET title = ?, project = ?, assignedTo = ?,
                deadline = ?, status = ?
            WHERE id = ?
        `).run(
            title.trim(),
            project.trim(),
            assignedTo.trim(),
            deadline,
            status,
            req.params.id
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Task not found."
            });
        }

        res.json({
            message: "Task updated successfully!"
        });

    } catch (error) {
        console.error("Task update error:", error);
        res.status(500).json({
            message: "Unable to update task."
        });
    }
});

// DELETE task
app.delete("/api/tasks/:id", authenticateToken, (req, res) => {
    try {
        const result = db.prepare(
            "DELETE FROM tasks WHERE id = ?"
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Task not found."
            });
        }

        res.json({
            message: "Task deleted successfully!"
        });

    } catch (error) {
        console.error("Task delete error:", error);
        res.status(500).json({
            message: "Unable to delete task."
        });
    }
});

// ======================================
// TEAM APIs
// ======================================

// GET team members
app.get("/api/team", authenticateToken, (req, res) => {
    try {
        const members = db.prepare(
            "SELECT * FROM team ORDER BY id DESC"
        ).all();

        res.json(members);
    } catch (error) {
        console.error("Team fetch error:", error);
        res.status(500).json({
            message: "Unable to fetch team members."
        });
    }
});

// ADD team member
app.post("/api/team", authenticateToken, (req, res) => {
    try {
        const { name, email, role } = req.body;

        if (!name || !email || !role) {
            return res.status(400).json({
                message: "Please provide all team member details."
            });
        }

        const result = db.prepare(`
            INSERT INTO team (name, email, role)
            VALUES (?, ?, ?)
        `).run(
            name.trim(),
            email.trim().toLowerCase(),
            role
        );

        res.status(201).json({
            message: "Team member added successfully!",
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Team save error:", error);

        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "This email is already registered."
            });
        }

        res.status(500).json({
            message: "Unable to save team member."
        });
    }
});

// UPDATE team member
app.put("/api/team/:id", authenticateToken, (req, res) => {
    try {
        const { name, email, role } = req.body;

        if (!name || !email || !role) {
            return res.status(400).json({
                message: "Please provide all team member details."
            });
        }

        const result = db.prepare(`
            UPDATE team
            SET name = ?, email = ?, role = ?
            WHERE id = ?
        `).run(
            name.trim(),
            email.trim().toLowerCase(),
            role,
            req.params.id
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Team member not found."
            });
        }

        res.json({
            message: "Team member updated successfully!"
        });

    } catch (error) {
        console.error("Team update error:", error);

        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "This email is already registered."
            });
        }

        res.status(500).json({
            message: "Unable to update team member."
        });
    }
});

// DELETE team member
app.delete("/api/team/:id", authenticateToken, (req, res) => {
    try {
        const result = db.prepare(
            "DELETE FROM team WHERE id = ?"
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Team member not found."
            });
        }

        res.json({
            message: "Team member deleted successfully!"
        });

    } catch (error) {
        console.error("Team delete error:", error);
        res.status(500).json({
            message: "Unable to delete team member."
        });
    }
});

// ======================================
// DASHBOARD STATISTICS
// ======================================

app.get("/api/dashboard-stats", authenticateToken, (req, res) => {
    try {
        const totalProjects = db.prepare(
            "SELECT COUNT(*) AS count FROM projects"
        ).get().count;

        const openTasks = db.prepare(
            "SELECT COUNT(*) AS count FROM tasks WHERE status = ?"
        ).get("Open").count;

        const inProgressTasks = db.prepare(
            "SELECT COUNT(*) AS count FROM tasks WHERE status = ?"
        ).get("In Progress").count;

        const completedTasks = db.prepare(
            "SELECT COUNT(*) AS count FROM tasks WHERE status = ?"
        ).get("Completed").count;

        res.json({
            totalProjects,
            openTasks,
            inProgressTasks,
            completedTasks
        });

    } catch (error) {
        console.error("Dashboard statistics error:", error);
        res.status(500).json({
            message: "Unable to load dashboard statistics."
        });
    }
});

// ======================================
// START SERVER
// ======================================

if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing. Check your .env file.");
    process.exit(1);
}

app.listen(PORT, () => {
    console.log(`TaskFlow server running at http://localhost:${PORT}`);
});
