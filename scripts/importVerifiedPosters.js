require("dotenv").config();

const mongoose = require("mongoose");
const Movie = require("../models/Movie");
const dataset = require("../data/enriched/dataset.json");

(async () => {
    try {
        await mongoose.connect(
            process.env.MONGODB_URI || process.env.MONGO_URI
        );

        const verifiedMovies = dataset.filter(movie =>
            movie.posterMatchStatus === "matched" &&
            typeof movie.imageUrl === "string" &&
            movie.imageUrl.startsWith(
                "https://image.tmdb.org/t/p/"
            )
        );

        let updated = 0;
        let skipped = 0;

        for (const movie of verifiedMovies) {
            const result = await Movie.updateOne(
                {
                    id: movie.id,
                    title: movie.title
                },
                {
                    $set: {
                        imageUrl: movie.imageUrl,
                        imageAlt: movie.imageAlt ||
                            `Poster for ${movie.title}`,
                        imageSource: "The Movie Database (TMDB)",
                        imageCreditUrl: "https://www.themoviedb.org/"
                    }
                }
            );

            if (result.matchedCount === 1) {
                updated++;
            } else {
                skipped++;
            }
        }

        console.log("VERIFIED POSTERS:", verifiedMovies.length);
        console.log("SUCCESSFULLY UPDATED:", updated);
        console.log("SKIPPED:", skipped);

    } catch (error) {
        console.error("IMPORT ERROR:", error);
    } finally {
        await mongoose.disconnect();
    }
})();
