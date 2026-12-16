require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");

const Movie = require("../models/Movie");
const FilmLocation = require("../models/FilmLocation");

const locations = [
    {
        movieTitle: "In Her Shoes",
        locationName: "Philadelphia Filming Area",
        city: "Philadelphia",
        country: "United States",
        description: "City-level filming location associated with In Her Shoes.",
        coordinates: {
            type: "Point",
            coordinates: [-75.1636, 39.9528]
        }
    },
    {
        movieTitle: "Muppet Movie, The",
        locationName: "Albuquerque Filming Area",
        city: "Albuquerque",
        country: "United States",
        description: "Desert scenes were filmed in the Albuquerque area.",
        coordinates: {
            type: "Point",
            coordinates: [-106.6504, 35.0844]
        }
    },
    {
        movieTitle: "Muppet Movie, The",
        locationName: "Santa Clarita Filming Area",
        city: "Santa Clarita",
        country: "United States",
        description: "Outdoor filming location associated with The Muppet Movie.",
        coordinates: {
            type: "Point",
            coordinates: [-118.5426, 34.3917]
        }
    },
    {
        movieTitle: "Battlefield Earth",
        locationName: "Montreal Filming Area",
        city: "Montreal",
        country: "Canada",
        description: "City-level filming location associated with Battlefield Earth.",
        coordinates: {
            type: "Point",
            coordinates: [-73.5868, 45.5033]
        }
    },
    {
        movieTitle: "Battlefield Earth",
        locationName: "Saint-Jean-sur-Richelieu Filming Area",
        city: "Saint-Jean-sur-Richelieu",
        country: "Canada",
        description: "Filming location associated with Battlefield Earth.",
        coordinates: {
            type: "Point",
            coordinates: [-73.2536, 45.3056]
        }
    },
    {
        movieTitle: "Stoker",
        locationName: "Murfreesboro Filming Area",
        city: "Murfreesboro",
        country: "United States",
        description: "Exterior filming location associated with Stoker.",
        coordinates: {
            type: "Point",
            coordinates: [-86.3903, 35.8456]
        }
    }
];

async function seedLocations() {
    try {
        await connectDB();

        await FilmLocation.createIndexes();

        let added = 0;
        let skipped = 0;

        for (const item of locations) {
            const movie = await Movie.findOne({
                title: item.movieTitle
            });

            if (!movie) {
                console.log("Movie not found:", item.movieTitle);
                skipped++;
                continue;
            }

            await FilmLocation.updateOne(
                {
                    movie: movie._id,
                    locationName: item.locationName
                },
                {
                    $set: {
                        movie: movie._id,
                        locationName: item.locationName,
                        city: item.city,
                        country: item.country,
                        description: item.description,
                        coordinates: item.coordinates
                    }
                },
                {
                    upsert: true,
                    runValidators: true
                }
            );

            console.log("Location saved:", item.locationName);
            added++;
        }

        console.log("\nLocation seeding completed.");
        console.log("Saved or updated:", added);
        console.log("Skipped:", skipped);

    } catch (error) {
        console.error("Seeding error:", error.message);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
}

seedLocations();
