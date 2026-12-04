const mongoose = require("mongoose");

const dossierSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ""
    },
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie"
    },
    researchQuestions: [String],
    observations: [String]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Dossier", dossierSchema);