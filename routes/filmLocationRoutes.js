
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const FilmLocation = require("../models/FilmLocation");
const Movie = require("../models/Movie");
const protect = require("../middleware/auth");

// GET all filming locations
router.get("/", async (req, res) => {
    try {
        const filter = {};

        if (req.query.city) {
            filter.city = new RegExp(req.query.city, "i");
        }

        if (req.query.country) {
            filter.country = new RegExp(req.query.country, "i");
        }

        const locations = await FilmLocation.find(filter)
            .populate("movie", "title year genre rating")
            .sort({ country: 1, city: 1 });

        res.status(200).json({
            success: true,
            count: locations.length,
            data: locations
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve filming locations"
        });
    }
});

// GEOSPATIAL SEARCH: Find filming locations near a point
router.get("/near", async (req, res) => {
    try {
        const longitude = Number(req.query.longitude);
        const latitude = Number(req.query.latitude);
        const maxDistance = Number(req.query.maxDistance || 50);

        if (
            req.query.longitude === undefined ||
            req.query.latitude === undefined ||
            !Number.isFinite(longitude) ||
            !Number.isFinite(latitude) ||
            longitude < -180 ||
            longitude > 180 ||
            latitude < -90 ||
            latitude > 90
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide valid longitude and latitude coordinates"
            });
        }

        if (
            !Number.isFinite(maxDistance) ||
            maxDistance <= 0 ||
            maxDistance > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Maximum distance must be between 1 and 500 kilometres"
            });
        }

        const locations = await FilmLocation.find({
            coordinates: {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [longitude, latitude]
                    },
                    $maxDistance: maxDistance * 1000
                }
            }
        })
            .populate("movie", "title year genre rating");

        res.status(200).json({
            success: true,
            search: {
                longitude,
                latitude,
                maxDistanceKm: maxDistance
            },
            count: locations.length,
            data: locations
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to search nearby filming locations"
        });
    }
});

// ADD a filming location (login required)
router.post("/", protect, async (req, res) => {
    try {
        const {
            movie,
            locationName,
            city,
            country,
            filmingYear,
            description,
            coordinates
        } = req.body;

        if (
            !movie ||
            !mongoose.isValidObjectId(movie) ||
            !locationName?.trim() ||
            !city?.trim() ||
            !country?.trim() ||
            !coordinates ||
            coordinates.type !== "Point" ||
            !Array.isArray(coordinates.coordinates) ||
            coordinates.coordinates.length !== 2
        ) {
            return res.status(400).json({
                success: false,
                message: "Movie, location name, city, country and valid GeoJSON coordinates are required"
            });
        }

        const [longitude, latitude] = coordinates.coordinates;

        if (
            typeof longitude !== "number" ||
            typeof latitude !== "number" ||
            !Number.isFinite(longitude) ||
            !Number.isFinite(latitude) ||
            longitude < -180 ||
            longitude > 180 ||
            latitude < -90 ||
            latitude > 90
        ) {
            return res.status(400).json({
                success: false,
                message: "Coordinates must be valid [longitude, latitude] numbers"
            });
        }

        if (
            filmingYear !== undefined &&
            (!Number.isInteger(filmingYear) ||
                filmingYear < 1888 ||
                filmingYear > new Date().getFullYear() + 1)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid filming year"
            });
        }

        const existingMovie = await Movie.findById(movie);

        if (!existingMovie) {
            return res.status(404).json({
                success: false,
                message: "The linked movie was not found"
            });
        }

        const location = await FilmLocation.create({
            movie,
            locationName: locationName.trim(),
            city: city.trim(),
            country: country.trim(),
            filmingYear,
            description,
            coordinates
        });

        const populatedLocation = await location.populate(
            "movie",
            "title year genre rating"
        );

        res.status(201).json({
            success: true,
            message: "Filming location added successfully",
            data: populatedLocation
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Could not add filming location",
            error: error.message
        });
    }
});

module.exports = router;
