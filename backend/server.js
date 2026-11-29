require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const admin = require("./config/admin");

const app = express();
const PORT = process.env.PORT || 3000;

const PROFILE_FILE = path.join(__dirname, "profile.json");
const PROJECTS_FILE = path.join(__dirname, "projects.json");
const MESSAGES_FILE = path.join(__dirname, "messages.json");
const SETTINGS_FILE = path.join(__dirname, "settings.json");

const isProduction = process.env.NODE_ENV === "production";

// ----------------------------------------
// ENVIRONMENT VALIDATION
// ----------------------------------------

if (
    !admin.adminEmail ||
    !admin.adminPasswordHash ||
    !admin.jwtSecret ||
    admin.jwtSecret.length < 32
) {
    console.error("Missing or weak admin environment configuration.");
    process.exit(1);
}

// ----------------------------------------
// DATA FILE INITIALIZATION
// ----------------------------------------

[
    [PROJECTS_FILE, []],
    [MESSAGES_FILE, []],
    [SETTINGS_FILE, {
        title: "MY PORTFOLIO",
        tagline: "Personal Portfolio",
        about: "",
        contactEmail: ""
    }]
].forEach(([file, data]) => {
    if (!fs.existsSync(file)) {
        fs.writeFileSync(
            file,
            JSON.stringify(data, null, 2),
            "utf8"
        );
    }
});

// ----------------------------------------
// CORS CONFIGURATION
// ----------------------------------------

const allowedOrigins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500"
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) {
            return callback(null, false);
        }

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
}));

app.use(helmet());
app.use(cookieParser());

app.use(express.urlencoded({
    extended: true,
    limit: "10kb"
}));

app.use(express.json({
    limit: "10kb"
}));

// ----------------------------------------
// COOKIE CONFIGURATION
// ----------------------------------------

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 1000
};

// ----------------------------------------
// TRUSTED ORIGIN CHECK
// ----------------------------------------

function requireTrustedOrigin(req, res, next) {
    const origin = req.get("Origin");

    if (!origin || !allowedOrigins.includes(origin)) {
        return res.status(403).json({
            message: "Request origin is not allowed."
        });
    }

    next();
}

// ----------------------------------------
// RATE LIMITERS
// ----------------------------------------

const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false
});

// ----------------------------------------
// FILE HELPERS
// ----------------------------------------

function readJSON(file) {
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

function saveJSON(file, data) {
    fs.writeFileSync(
        file,
        JSON.stringify(data, null, 2),
        "utf8"
    );
}

function readProjects() {
    const data = readJSON(PROJECTS_FILE);

    if (!Array.isArray(data)) {
        throw new Error("Invalid projects data.");
    }

    return data;
}

function readMessages() {
    const data = readJSON(MESSAGES_FILE);

    if (!Array.isArray(data)) {
        throw new Error("Invalid messages data.");
    }

    return data;
}

function readSettings() {
    const data = readJSON(SETTINGS_FILE);

    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Invalid settings data.");
    }

    return data;
}

// ----------------------------------------
// BACKEND STATUS
// ----------------------------------------

app.get("/", (req, res) => {
    res.send("My Portfolio Backend is Running!");
});

// ----------------------------------------
// CONTACT FORM
// ----------------------------------------

app.post("/contact", contactLimiter, (req, res) => {
    try {
        const { name, email, message } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof message !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !message.trim()
        ) {
            return res.status(400).json({
                message: "Please enter valid details."
            });
        }

        if (
            name.length > 100 ||
            email.length > 254 ||
            message.length > 2000
        ) {
            return res.status(400).json({
                message: "Input is too long."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({
                message: "Please enter a valid email."
            });
        }

        const messages = readMessages();

        messages.push({
            id: crypto.randomUUID(),
            name: name.trim(),
            email: email.trim(),
            message: message.trim(),
            isRead: false,
            createdAt: new Date().toISOString()
        });

        saveJSON(MESSAGES_FILE, messages);

        res.status(201).json({
            message: "Your message has been sent successfully."
        });

    } catch (error) {
        console.error("Contact error:", error.message);

        res.status(500).json({
            message: "Unable to send your message."
        });
    }
});

// ----------------------------------------
// ADMIN LOGIN
// ----------------------------------------

app.post(
    "/admin/login",
    requireTrustedOrigin,
    loginLimiter,
    async (req, res) => {
        try {
            const { email, password } = req.body;

            if (
                typeof email !== "string" ||
                typeof password !== "string" ||
                email.length > 254 ||
                password.length > 200
            ) {
                return res.status(400).json({
                    message: "Invalid login details."
                });
            }

            const emailMatches =
                email.trim().toLowerCase() ===
                String(admin.adminEmail).trim().toLowerCase();

            const passwordMatches = await bcrypt.compare(
                password,
                admin.adminPasswordHash
            );

            if (!emailMatches || !passwordMatches) {
                return res.status(401).json({
                    message: "Incorrect email or password."
                });
            }

            const token = jwt.sign(
                { role: "admin" },
                admin.jwtSecret,
                { expiresIn: "1h" }
            );

            res.cookie("adminToken", token, cookieOptions);

            res.json({
                message: "Admin login successful."
            });

        } catch (error) {
            console.error("Login error:", error.message);

            res.status(500).json({
                message: "Login failed. Please try again."
            });
        }
    }
);

// ----------------------------------------
// ADMIN AUTHENTICATION
// ----------------------------------------

function requireAdmin(req, res, next) {
    const token = req.cookies.adminToken;

    if (!token) {
        return res.status(401).json({
            message: "Please login first."
        });
    }

    try {
        const decoded = jwt.verify(token, admin.jwtSecret);

        if (decoded.role !== "admin") {
            return res.status(403).json({
                message: "Access denied."
            });
        }

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Session expired. Please login again."
        });
    }
}

app.get("/admin/check", requireAdmin, (req, res) => {
    res.json({
        authenticated: true,
        message: "Admin session is active."
    });
});

// ----------------------------------------
// PROFILE MODULE
// ----------------------------------------

app.get("/profile", (req, res) => {
    try {
        res.json(readJSON(PROFILE_FILE));

    } catch (error) {
        console.error("Profile read error:", error.message);

        res.status(500).json({
            message: "Unable to load profile."
        });
    }
});

app.put(
    "/admin/profile",
    requireTrustedOrigin,
    requireAdmin,
    (req, res) => {
        try {
            const { name, about, skills, education } = req.body;

            const fields = { name, about, skills, education };

            if (
                Object.values(fields).some(
                    value => typeof value !== "string"
                )
            ) {
                return res.status(400).json({
                    message: "All profile fields must be text."
                });
            }

            if (
                !name.trim() ||
                name.length > 100 ||
                about.length > 1000 ||
                skills.length > 1000 ||
                education.length > 1000
            ) {
                return res.status(400).json({
                    message: "Please check your profile details."
                });
            }

            saveJSON(PROFILE_FILE, fields);

            res.json({
                message: "Profile saved successfully."
            });

        } catch (error) {
            console.error("Profile save error:", error.message);

            res.status(500).json({
                message: "Unable to save profile."
            });
        }
    }
);

// ----------------------------------------
// WEBSITE SETTINGS MODULE
// ----------------------------------------

app.get("/settings", (req, res) => {
    try {
        res.json(readSettings());

    } catch (error) {
        console.error("Settings read error:", error.message);

        res.status(500).json({
            message: "Unable to load website settings."
        });
    }
});

app.put(
    "/admin/settings",
    requireTrustedOrigin,
    requireAdmin,
    (req, res) => {
        try {
            const {
                title,
                tagline,
                about,
                contactEmail
            } = req.body;

            const fields = {
                title,
                tagline,
                about,
                contactEmail
            };

            if (
                Object.values(fields).some(
                    value => typeof value !== "string"
                )
            ) {
                return res.status(400).json({
                    message: "All settings fields must be text."
                });
            }

            if (
                !title.trim() ||
                title.length > 100 ||
                tagline.length > 200 ||
                about.length > 2000 ||
                contactEmail.length > 254
            ) {
                return res.status(400).json({
                    message: "Please check your settings details."
                });
            }

            if (
                contactEmail.trim() &&
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())
            ) {
                return res.status(400).json({
                    message: "Please enter a valid contact email."
                });
            }

            const settings = {
                title: title.trim(),
                tagline: tagline.trim(),
                about: about.trim(),
                contactEmail: contactEmail.trim()
            };

            saveJSON(SETTINGS_FILE, settings);

            res.json({
                message: "Website settings saved successfully.",
                settings
            });

        } catch (error) {
            console.error("Settings save error:", error.message);

            res.status(500).json({
                message: "Unable to save website settings."
            });
        }
    }
);

// ----------------------------------------
// PROJECTS MODULE
// ----------------------------------------

function isValidOptionalUrl(value) {
    if (value === "") return true;

    try {
        const url = new URL(value);

        return (
            url.protocol === "http:" ||
            url.protocol === "https:"
        );

    } catch {
        return false;
    }
}

function validateProject(body) {
    const {
        title,
        description,
        technologies,
        image,
        githubUrl,
        liveDemoUrl
    } = body;

    const fields = {
        title,
        description,
        technologies,
        image,
        githubUrl,
        liveDemoUrl
    };

    if (
        Object.values(fields).some(
            value => typeof value !== "string"
        )
    ) {
        return "All project fields must be text.";
    }

    if (
        !title.trim() ||
        !description.trim() ||
        !technologies.trim()
    ) {
        return "Title, description and technologies are required.";
    }

    if (
        title.length > 120 ||
        description.length > 2000 ||
        technologies.length > 500 ||
        image.length > 500 ||
        githubUrl.length > 500 ||
        liveDemoUrl.length > 500
    ) {
        return "One or more project fields are too long.";
    }

    if (
        !isValidOptionalUrl(image) ||
        !isValidOptionalUrl(githubUrl) ||
        !isValidOptionalUrl(liveDemoUrl)
    ) {
        return "Please enter valid HTTP or HTTPS URLs.";
    }

    return null;
}

app.get("/projects", (req, res) => {
    try {
        res.json(readProjects());

    } catch (error) {
        console.error("Projects read error:", error.message);

        res.status(500).json({
            message: "Unable to load projects."
        });
    }
});

app.post(
    "/admin/projects",
    requireTrustedOrigin,
    requireAdmin,
    (req, res) => {
        try {
            const error = validateProject(req.body);

            if (error) {
                return res.status(400).json({
                    message: error
                });
            }

            const projects = readProjects();

            const project = {
                id: crypto.randomUUID(),
                title: req.body.title.trim(),
                description: req.body.description.trim(),
                technologies: req.body.technologies.trim(),
                image: req.body.image.trim(),
                githubUrl: req.body.githubUrl.trim(),
                liveDemoUrl: req.body.liveDemoUrl.trim(),
                createdAt: new Date().toISOString()
            };

            projects.push(project);
            saveJSON(PROJECTS_FILE, projects);

            res.status(201).json({
                message: "Project added successfully.",
                project
            });

        } catch (error) {
            console.error("Project add error:", error.message);

            res.status(500).json({
                message: "Unable to add project."
            });
        }
    }
);

app.put(
    "/admin/projects/:id",
    requireTrustedOrigin,
    requireAdmin,
    (req, res) => {
        try {
            const error = validateProject(req.body);

            if (error) {
                return res.status(400).json({
                    message: error
                });
            }

            const projects = readProjects();

            const index = projects.findIndex(
                project => project.id === req.params.id
            );

            if (index === -1) {
                return res.status(404).json({
                    message: "Project not found."
                });
            }

            projects[index] = {
                ...projects[index],
                title: req.body.title.trim(),
                description: req.body.description.trim(),
                technologies: req.body.technologies.trim(),
                image: req.body.image.trim(),
                githubUrl: req.body.githubUrl.trim(),
                liveDemoUrl: req.body.liveDemoUrl.trim(),
                updatedAt: new Date().toISOString()
            };

            saveJSON(PROJECTS_FILE, projects);

            res.json({
                message: "Project updated successfully."
            });

        } catch (error) {
            console.error("Project update error:", error.message);

            res.status(500).json({
                message: "Unable to update project."
            });
        }
    }
);

app.delete(
    "/admin/projects/:id",
    requireTrustedOrigin,
    requireAdmin,
    (req, res) => {
        try {
            const projects = readProjects();

            const index = projects.findIndex(
                project => project.id === req.params.id
            );

            if (index === -1) {
                return res.status(404).json({
                    message: "Project not found."
                });
            }

            projects.splice(index, 1);
            saveJSON(PROJECTS_FILE, projects);

            res.json({
                message: "Project deleted successfully."
            });

        } catch (error) {
            console.error("Project delete error:", error.message);

            res.status(500).json({
                message: "Unable to delete project."
            });
        }
    }
);

// ----------------------------------------
// MESSAGES MODULE
// ----------------------------------------

app.get("/admin/messages", requireAdmin, (req, res) => {
    try {
        const messages = readMessages();

        messages.sort(
            (a, b) =>
                new Date(b.createdAt) - new Date(a.createdAt)
        );

        res.json(messages);

    } catch (error) {
        console.error("Messages read error:", error.message);

        res.status(500).json({
            message: "Unable to load messages."
        });
    }
});

app.put(
    "/admin/messages/:id/read",
    requireTrustedOrigin,
    requireAdmin,
    (req, res) => {
        try {
            const { isRead } = req.body;

            if (typeof isRead !== "boolean") {
                return res.status(400).json({
                    message: "Read status must be true or false."
                });
            }

            const messages = readMessages();

            const index = messages.findIndex(
                message => message.id === req.params.id
            );

            if (index === -1) {
                return res.status(404).json({
                    message: "Message not found."
                });
            }

            messages[index].isRead = isRead;
            saveJSON(MESSAGES_FILE, messages);

            res.json({
                message: "Message status updated successfully."
            });

        } catch (error) {
            console.error("Message status error:", error.message);

            res.status(500).json({
                message: "Unable to update message status."
            });
        }
    }
);

app.delete(
    "/admin/messages/:id",
    requireTrustedOrigin,
    requireAdmin,
    (req, res) => {
        try {
            const messages = readMessages();

            const index = messages.findIndex(
                message => message.id === req.params.id
            );

            if (index === -1) {
                return res.status(404).json({
                    message: "Message not found."
                });
            }

            messages.splice(index, 1);
            saveJSON(MESSAGES_FILE, messages);

            res.json({
                message: "Message deleted successfully."
            });

        } catch (error) {
            console.error("Message delete error:", error.message);

            res.status(500).json({
                message: "Unable to delete message."
            });
        }
    }
);

// ----------------------------------------
// ADMIN LOGOUT
// ----------------------------------------

app.post("/admin/logout", requireTrustedOrigin, (req, res) => {
    res.clearCookie("adminToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
        path: "/"
    });

    res.json({
        message: "Logged out successfully."
    });
});

// ----------------------------------------
// ERROR HANDLER
// ----------------------------------------

app.use((error, req, res, next) => {
    console.error("Server error:", error.message);

    if (res.headersSent) {
        return next(error);
    }

    res.status(500).json({
        message: "Something went wrong. Please try again."
    });
});

// ----------------------------------------
// START SERVER
// ----------------------------------------

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
