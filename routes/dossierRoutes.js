const express = require("express");
const router = express.Router();
const Dossier = require("../models/dossier");

// GET all research dossiers
router.get("/", async (req, res) => {
  try {
    const dossiers = await Dossier.find().populate("movie");
    res.status(200).json(dossiers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET one research dossier
router.get("/:id", async (req, res) => {
  try {
    const dossier = await Dossier.findById(req.params.id).populate("movie");

    if (!dossier) {
      return res.status(404).json({ message: "Dossier not found" });
    }

    res.status(200).json(dossier);
  } catch (error) {
    res.status(400).json({ message: "Invalid dossier ID" });
  }
});

// CREATE research dossier
router.post("/", async (req, res) => {
  try {
    const { title, description, movie, researchQuestions, observations } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }

    const dossier = await Dossier.create({
      title,
      description,
      movie,
      researchQuestions,
      observations
    });

    res.status(201).json(dossier);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// UPDATE research dossier
router.put("/:id", async (req, res) => {
  try {
    const dossier = await Dossier.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!dossier) {
      return res.status(404).json({ message: "Dossier not found" });
    }

    res.status(200).json(dossier);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE research dossier
router.delete("/:id", async (req, res) => {
  try {
    const dossier = await Dossier.findByIdAndDelete(req.params.id);

    if (!dossier) {
      return res.status(404).json({ message: "Dossier not found" });
    }

    res.status(200).json({ message: "Dossier deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: "Invalid dossier ID" });
  }
});

module.exports = router;