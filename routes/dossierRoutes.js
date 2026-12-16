
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Dossier = require("../models/dossier");
const protect = require("../middleware/auth");

// All dossier routes require authentication
router.use(protect);

// GET all dossiers belonging to logged-in user
router.get("/", async (req, res) => {
    try {
        const dossiers = await Dossier.find({
            userId: req.user.id
        }).populate("movie");

        res.status(200).json({
            success: true,
            count: dossiers.length,
            data: dossiers
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET one dossier belonging to logged-in user
router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid dossier ID"
            });
        }

        const dossier = await Dossier.findOne({
            _id: req.params.id,
            userId: req.user.id
        }).populate("movie");

        if (!dossier) {
            return res.status(404).json({
                success: false,
                message: "Dossier not found"
            });
        }

        res.status(200).json({
            success: true,
            data: dossier
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// CREATE dossier
router.post("/", async (req, res) => {
    try {
        const dossier = await Dossier.create({
            title: req.body.title,
            description: req.body.description,
            movie: req.body.movie || undefined,
            researchQuestions: req.body.researchQuestions || [],
            observations: req.body.observations || [],
            userId: req.user.id
        });

        res.status(201).json({
            success: true,
            data: dossier
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

// UPDATE dossier
router.put("/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid dossier ID"
            });
        }

        const updates = {};

        ["title", "description", "movie", "researchQuestions", "observations"]
            .forEach(field => {
                if (req.body[field] !== undefined) {
                    updates[field] = req.body[field];
                }
            });

        const dossier = await Dossier.findOneAndUpdate(
            {
                _id: req.params.id,
                userId: req.user.id
            },
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!dossier) {
            return res.status(404).json({
                success: false,
                message: "Dossier not found"
            });
        }

        res.status(200).json({
            success: true,
            data: dossier
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

// DELETE dossier
router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid dossier ID"
            });
        }

        const dossier = await Dossier.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!dossier) {
            return res.status(404).json({
                success: false,
                message: "Dossier not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Dossier deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
