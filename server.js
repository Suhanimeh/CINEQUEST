
require("dotenv").config();

const express = require("express");
const path = require("path");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");

const pageAuth = require("./middleware/pageAuth");
const connectDB = require("./config/db");

const resourceRoutes = require("./routes/resourceRoutes");
const dossierRoutes = require("./routes/dossierRoutes");
const authRoutes = require("./routes/authRoutes");
const filmLocationRoutes = require("./routes/filmLocationRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");

const Movie = require("./models/Movie");

const app = express();

// VIEW ENGINE

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// SECURITY HEADERS AND CONTENT SECURITY POLICY

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],

                scriptSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    "https://cdn.jsdelivr.net"
                ],

                styleSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    "https://fonts.googleapis.com"
                ],

                fontSrc: [
                    "'self'",
                    "https://fonts.gstatic.com",
                    "data:"
                ],

                imgSrc: [
                    "'self'",
                    "data:",
                    "blob:",
                    "https://*.tile.openstreetmap.org",
                    "https://*.basemaps.cartocdn.com",
                    "https://server.arcgisonline.com",
                    "https://image.tmdb.org"
                ],

                connectSrc: ["'self'"],

                objectSrc: ["'none'"],

                upgradeInsecureRequests: null
            }
        }
    })
);

// STATIC FILES

app.use(express.static(path.join(__dirname, "public")));

app.use(
    "/vendor/leaflet",
    express.static(path.join(__dirname, "node_modules/leaflet/dist"))
);

app.use(
    "/vendor/chart.js",
    express.static(path.join(__dirname, "node_modules/chart.js/dist"))
);

// REQUEST BODY AND COOKIE MIDDLEWARE

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());

// AUTHENTICATION RATE LIMITER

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

// API ROUTES

app.use("/api/auth/register", authLimiter);
app.use("/api/auth/login", authLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/research-dossiers", dossierRoutes);
app.use("/api/film-locations", filmLocationRoutes);
app.use("/api/analytics", analyticsRoutes);

// HEALTH CHECK

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "CineQuest API is running"
    });
});

// AUTHENTICATION PAGES

app.get("/login", (req, res) => {
    res.render("login");
});

app.get("/register", (req, res) => {
    res.render("register");
});

// DASHBOARD

app.get("/", (req, res) => {
    res.render("dashboard");
});

// MOVIE LIBRARY

app.get("/movies", (req, res) => {
    res.render("library");
});

// INDIVIDUAL MOVIE DETAILS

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

// MOVIE MANAGEMENT

app.get("/manage-movies", (req, res) => {
    res.render("movies");
});

// RESEARCH DOSSIERS

app.get("/research-dossiers", (req, res) => {
    res.render("dossiers");
});

// GLOBAL CINEMA EXPLORER
// LOGIN REQUIRED

app.get("/film-explorer", pageAuth, (req, res) => {
    res.render("film-explorer");
});

// FILM INTELLIGENCE
// LOGIN REQUIRED

app.get("/film-intelligence", pageAuth, (req, res) => {
    res.render("film-intelligence");
});

// START SERVER

const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

          app.listen(PORT, "0.0.0.0", () => {
    console.log(`CineQuest server running on port ${PORT}`);
});

    } catch (error) {
        console.error("Unable to start CineQuest:", error.message);
        process.exit(1);
    }
};

startServer();
