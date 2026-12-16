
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

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        researchQuestions: {
            type: [String],
            default: []
        },

        observations: {
            type: [String],
            default: []
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Dossier", dossierSchema);
