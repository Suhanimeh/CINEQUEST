
const express = require("express");
const router = express.Router();
const Movie = require("../models/Movie");
const protect = require("../middleware/auth");

// GET all movies with pagination, filtering and sorting
router.get("/", async (req, res) => {
    try {
        const page = Math.max(Number(req.query.page) || 1, 1);
        const requestedLimit = Number(req.query.limit) || 10;
        const limit = Math.min(Math.max(requestedLimit, 1), 100);

        const filter = {};

        if (req.query.genre) {
            filter.genre = {
                $regex: req.query.genre,
                $options: "i"
            };
        }

        if (req.query.year) {
            const year = Number(req.query.year);

            if (!Number.isInteger(year)) {
                return res.status(400).json({
                    success: false,
                    message: "Year must be a number"
                });
            }

            filter.year = year;
        }

        const allowedSortFields = ["year", "rating", "title"];
        const sortBy = allowedSortFields.includes(req.query.sortBy)
            ? req.query.sortBy
            : "title";

        const order = req.query.order === "desc" ? -1 : 1;

        const totalMovies = await Movie.countDocuments(filter);

        const movies = await Movie.find(filter)
            .sort({ [sortBy]: order })
            .skip((page - 1) * limit)
            .limit(limit);

        res.status(200).json({
            success: true,
            page,
            limit,
            totalMovies,
            totalPages: Math.ceil(totalMovies / limit),
            count: movies.length,
            data: movies
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not retrieve movies",
            error: error.message
        });
    }
});

// GET one movie by dataset ID
router.get("/:id", async (req, res) => {
    try {
        const movieId = Number(req.params.id);

        if (!Number.isInteger(movieId)) {
            return res.status(400).json({
                success: false,
                message: "Movie ID must be a number"
            });
        }

        const movie = await Movie.findOne({ id: movieId });

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        res.status(200).json({
            success: true,
            data: movie
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not retrieve movie"
        });
    }
});

// POST a new movie - authentication required
router.post("/", protect, async (req, res) => {
    try {
        const { id, title, year, rating } = req.body;

        if (id === undefined || title === undefined) {
            return res.status(400).json({
                success: false,
                message: "Movie ID and title are required"
            });
        }

        if (
            !Number.isInteger(id) ||
            typeof title !== "string" ||
            !title.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Movie ID must be a number and title must be non-empty"
            });
        }

        if (year !== undefined && typeof year !== "number") {
            return res.status(400).json({
                success: false,
                message: "Year must be a number"
            });
        }

        if (rating !== undefined && typeof rating !== "number") {
            return res.status(400).json({
                success: false,
                message: "Rating must be a number"
            });
        }

        const newMovie = await Movie.create({
            id,
            title: title.trim(),
            year,
            rating,
            genre: req.body.genre,
            genres: req.body.genres,
            director: req.body.director,
            metadata: req.body.metadata,
            imageUrl: req.body.imageUrl,
            imageAlt: req.body.imageAlt,
            imageSource: req.body.imageSource,
            imageCreditUrl: req.body.imageCreditUrl
        });

        res.status(201).json({
            success: true,
            message: "Movie created successfully",
            data: newMovie
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A movie with this ID already exists"
            });
        }

        res.status(400).json({
            success: false,
            message: "Could not create movie",
            error: error.message
        });
    }
});

// PUT - Update movie - authentication required
router.put("/:id", protect, async (req, res) => {
    try {
        const movieId = Number(req.params.id);

        if (!Number.isInteger(movieId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID"
            });
        }

        const allowedFields = [
            "title",
            "genre",
            "genres",
            "year",
            "rating",
            "director",
            "metadata",
            "imageUrl",
            "imageAlt",
            "imageSource",
            "imageCreditUrl"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided"
            });
        }

        const updatedMovie = await Movie.findOneAndUpdate(
            { id: movieId },
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!updatedMovie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Movie updated successfully",
            data: updatedMovie
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

// DELETE - Delete movie - authentication required
router.delete("/:id", protect, async (req, res) => {
    try {
        const movieId = Number(req.params.id);

        if (!Number.isInteger(movieId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID"
            });
        }

        const deletedMovie = await Movie.findOneAndDelete({
            id: movieId
        });

        if (!deletedMovie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Movie deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
