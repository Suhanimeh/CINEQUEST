
require("dotenv").config();

const express = require("express");
const path = require("path");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const resourceRoutes = require("./routes/resourceRoutes");
const dossierRoutes = require("./routes/dossierRoutes");
const authRoutes = require("./routes/authRoutes");
const Movie = require("./models/Movie");

const app = express();

// View engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Security middleware
app.use(helmet());
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// Authentication rate limiting
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication attempts. Please try again later."
    }
});

app.use("/api/auth/register", authLimiter);
app.use("/api/auth/login", authLimiter);

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/research-dossiers", dossierRoutes);

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "CineQuest API is running"
    });
});

// Website pages
app.get("/", (req, res) => {
    res.render("dashboard");
});

app.get("/movies", (req, res) => {
    res.render("library");
});

app.get("/movies/:id", async (req, res) => {
    try {
        const movieId = Number(req.params.id);

        if (!Number.isInteger(movieId)) {
            return res.status(400).send("Invalid movie ID");
        }

        const movie = await Movie.findOne({ id: movieId });

        if (!movie) {
            return res.status(404).send("Movie not found");
        }

        res.render("movie-details", { movie });
    } catch (error) {
        console.error("Error loading movie details:", error.message);
        res.status(500).send("Unable to load movie details");
    }
});

app.get("/manage-movies", (req, res) => {
    res.render("movies");
});

app.get("/research-dossiers", (req, res) => {
    res.render("dossiers");
});

// Start server
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`CineQuest server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Unable to start CineQuest:", error.message);
        process.exit(1);
    }
};

startServer();
