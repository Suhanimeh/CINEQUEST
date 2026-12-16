
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");

const Movie = require("../models/Movie");
const FilmLocation = require("../models/FilmLocation");

const dataset = require("../data/enriched/dataset.json");

async function importLocations() {
    try {
        await connectDB();
        await FilmLocation.createIndexes();

        let added = 0;
        let updated = 0;
        let skipped = 0;

        for (const item of dataset) {
            if (!item.filmingLocations || !item.filmingLocations.length) {
                continue;
            }

            const movie = await Movie.findOne({ title: item.title });

            if (!movie) {
                skipped += item.filmingLocations.length;
                console.log("Movie not found:", item.title);
                continue;
            }

            for (const loc of item.filmingLocations) {
                if (
                    !loc.name ||
                    !loc.country ||
                    typeof loc.latitude !== "number" ||
                    typeof loc.longitude !== "number"
                ) {
                    skipped++;
                    continue;
                }

                const locationName = `${loc.name} Filming Location`;

                const existing = await FilmLocation.findOne({
                    movie: movie._id,
                    locationName
                }).select("_id");

                const locationData = {
                    movie: movie._id,
                    locationName,
                    city: loc.name,
                    country: loc.country,
                    locationLevel: loc.locationLevel || "city",
                    description:
                        `Filming location from the enriched film-locations dataset. ` +
                        `Location type: ${loc.locationLevel || "city"}.`,
                    coordinates: {
                        type: "Point",
                        coordinates: [loc.longitude, loc.latitude]
                    }
                };

                await FilmLocation.updateOne(
                    {
                        movie: movie._id,
                        locationName
                    },
                    {
                        $set: locationData
                    },
                    {
                        upsert: true,
                        runValidators: true
                    }
                );

                if (existing) {
                    updated++;
                } else {
                    added++;
                }
            }
        }

        const total = await FilmLocation.countDocuments();

        console.log("\nIMPORT COMPLETED");
        console.log("New locations added:", added);
        console.log("Existing locations updated:", updated);
        console.log("Locations skipped:", skipped);
        console.log("TOTAL LOCATIONS IN DATABASE:", total);

    } catch (error) {
        console.error("Import error:", error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
}

importLocations();
