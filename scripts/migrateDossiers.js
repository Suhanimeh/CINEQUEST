require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Dossier = require("../models/dossier");

async function migrateDossiers() {
    try {
        await connectDB();

        const dossiers = await Dossier.collection.find({}).toArray();

        let updatedCount = 0;

        for (const dossier of dossiers) {
            const questions = Array.isArray(dossier.researchQuestions)
                ? dossier.researchQuestions
                : [];

            const updatedQuestions = questions.map(item => {
                if (typeof item === "string") {
                    return {
                        question: item,
                        status: "Not Started",
                        finding: ""
                    };
                }

                return item;
            });

            const needsUpdate = questions.some(
                item => typeof item === "string"
            );

            if (needsUpdate) {
                await Dossier.collection.updateOne(
                    { _id: dossier._id },
                    {
                        $set: {
                            researchQuestions: updatedQuestions
                        }
                    }
                );

                updatedCount++;
            }
        }

        console.log("Migration completed successfully!");
        console.log("Total dossiers checked:", dossiers.length);
        console.log("Dossiers updated:", updatedCount);

    } catch (error) {
        console.error("Migration failed:", error);
    } finally {
        await mongoose.disconnect();
    }
}

migrateDossiers();