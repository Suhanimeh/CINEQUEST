
const express = require("express");
const router = express.Router();

const Movie = require("../models/Movie");
const protect = require("../middleware/auth");

// SHARED HELPERS

function escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getDashboardFilters(query) {
    const match = {};

    const yearFrom = Number(query.yearFrom);
    const yearTo = Number(query.yearTo);
    const minRating = Number(query.minRating);
    const maxRating = Number(query.maxRating);

    if (query.yearFrom && Number.isFinite(yearFrom)) {
        match.year = { ...match.year, $gte: yearFrom };
    }

    if (query.yearTo && Number.isFinite(yearTo)) {
        match.year = { ...match.year, $lte: yearTo };
    }

    if (query.minRating && Number.isFinite(minRating)) {
        match.rating = { ...match.rating, $gte: minRating };
    }

    if (query.maxRating && Number.isFinite(maxRating)) {
        match.rating = { ...match.rating, $lte: maxRating };
    }

    if (query.director && query.director.trim()) {
        match.director = {
            $regex: escapeRegex(query.director.trim()),
            $options: "i"
        };
    }

    if (query.search && query.search.trim()) {
        const search = escapeRegex(query.search.trim());

        match.$or = [
            { title: { $regex: search, $options: "i" } },
            { director: { $regex: search, $options: "i" } }
        ];
    }

    return match;
}

function getGenrePipeline() {
    return [
        {
            $set: {
                _dashboardGenres: {
                    $cond: [
                        {
                            $gt: [
                                { $size: { $ifNull: ["$genres", []] } },
                                0
                            ]
                        },
                        "$genres",
                        {
                            $cond: [
                                { $ne: [{ $ifNull: ["$genre", ""] }, ""] },
                                { $split: ["$genre", "|"] },
                                []
                            ]
                        }
                    ]
                }
            }
        },
        {
            $set: {
                _dashboardGenres: {
                    $map: {
                        input: "$_dashboardGenres",
                        as: "genre",
                        in: {
                            $toLower: {
                                $trim: { input: "$$genre" }
                            }
                        }
                    }
                }
            }
        }
    ];
}

// MAIN INTERACTIVE DASHBOARD
// GET /api/analytics/dashboard

router.get("/dashboard", protect, async (req, res) => {
    try {
        const match = getDashboardFilters(req.query);

        const genre = req.query.genre
            ? req.query.genre.trim().toLowerCase()
            : "";

        const allowedSortFields = [
            "title",
            "year",
            "rating",
            "director"
        ];

        const sortBy = allowedSortFields.includes(req.query.sortBy)
            ? req.query.sortBy
            : "rating";

        const order = req.query.order === "asc" ? 1 : -1;

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);

        const limit = Math.min(
            5000,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const skip = (page - 1) * limit;

        const pipeline = [
            { $match: match },
            ...getGenrePipeline()
        ];

        if (genre) {
            pipeline.push({
                $match: {
                    _dashboardGenres: genre
                }
            });
        }

        pipeline.push({
            $facet: {

                // KPI SUMMARY
                summary: [
                    {
                        $group: {
                            _id: null,
                            totalMovies: { $sum: 1 },
                            averageRating: { $avg: "$rating" },
                            highestRating: { $max: "$rating" },
                            lowestRating: { $min: "$rating" },
                            earliestYear: { $min: "$year" },
                            latestYear: { $max: "$year" }
                        }
                    }
                ],

                // GENRE DISTRIBUTION
                genres: [
                    { $unwind: "$_dashboardGenres" },
                    {
                        $group: {
                            _id: "$_dashboardGenres",
                            count: { $sum: 1 }
                        }
                    },
                    { $sort: { count: -1, _id: 1 } },
                    {
                        $project: {
                            _id: 0,
                            genre: "$_id",
                            count: 1
                        }
                    }
                ],

                // RELEASE YEAR ANALYTICS
                years: [
                    { $match: { year: { $type: "number" } } },
                    {
                        $group: {
                            _id: "$year",
                            movieCount: { $sum: 1 },
                            averageRating: { $avg: "$rating" }
                        }
                    },
                    { $sort: { _id: 1 } },
                    {
                        $project: {
                            _id: 0,
                            year: "$_id",
                            movieCount: 1,
                            averageRating: {
                                $round: ["$averageRating", 2]
                            }
                        }
                    }
                ],

                // DIRECTOR ANALYTICS
                directors: [
                    {
                        $match: {
                            director: {
                                $exists: true,
                                $nin: ["", null]
                            }
                        }
                    },
                    {
                        $group: {
                            _id: "$director",
                            movieCount: { $sum: 1 },
                            averageRating: { $avg: "$rating" }
                        }
                    },
                    { $sort: { movieCount: -1, _id: 1 } },
                    { $limit: 10 },
                    {
                        $project: {
                            _id: 0,
                            director: "$_id",
                            movieCount: 1,
                            averageRating: {
                                $round: ["$averageRating", 2]
                            }
                        }
                    }
                ],

                // RATING DISTRIBUTION
                ratings: [
                    { $match: { rating: { $type: "number" } } },
                    {
                        $bucket: {
                            groupBy: "$rating",
                            boundaries: [0, 2, 4, 6, 8, 10.01],
                            default: "Other",
                            output: {
                                count: { $sum: 1 }
                            }
                        }
                    },
                    {
                        $project: {
                            _id: 0,
                            range: {
                                $switch: {
                                    branches: [
                                        { case: { $eq: ["$_id", 0] }, then: "0–2" },
                                        { case: { $eq: ["$_id", 2] }, then: "2–4" },
                                        { case: { $eq: ["$_id", 4] }, then: "4–6" },
                                        { case: { $eq: ["$_id", 6] }, then: "6–8" },
                                        { case: { $eq: ["$_id", 8] }, then: "8–10" }
                                    ],
                                    default: "Other"
                                }
                            },
                            count: 1
                        }
                    }
                ],

                // FILTERED MOVIE TABLE
                movies: [
                    { $sort: { [sortBy]: order, _id: 1 } },
                    { $skip: skip },
                    { $limit: limit },
                    {
                        $project: {
                            _id: 1,
                            id: 1,
                            title: 1,
                            year: 1,
                            genre: 1,
                            genres: 1,
                            director: 1,
                            rating: 1
                        }
                    }
                ],

                // FILTERED RESULT COUNT
                total: [
                    { $count: "count" }
                ]
            }
        });

        const result = await Movie.aggregate(pipeline);

        const dashboard = result[0];

        const summary = dashboard.summary[0] || {
            totalMovies: 0,
            averageRating: null,
            highestRating: null,
            lowestRating: null,
            earliestYear: null,
            latestYear: null
        };

        const totalMovies = dashboard.total[0]?.count || 0;

        // Filter dropdown options
        const [allMovies, directors] = await Promise.all([
            Movie.find({})
                .select("genre genres")
                .lean(),
            Movie.distinct("director")
        ]);

        const allGenres = new Set();

        allMovies.forEach(movie => {
            const movieGenres =
                Array.isArray(movie.genres) && movie.genres.length
                    ? movie.genres
                    : (movie.genre || "").split("|");

            movieGenres.forEach(value => {
                const cleaned = String(value).trim();

                if (cleaned) {
                    allGenres.add(cleaned);
                }
            });
        });

        const genreOptions = [...allGenres].sort((a, b) =>
            a.localeCompare(b)
        );

        const directorOptions = directors
            .filter(value => value && value.trim())
            .sort((a, b) => a.localeCompare(b));

        res.status(200).json({
            success: true,
            data: {
                summary: {
                    ...summary,
                    averageRating: summary.averageRating !== null
                        ? Number(summary.averageRating.toFixed(2))
                        : null
                },
                genres: dashboard.genres,
                years: dashboard.years,
                directors: dashboard.directors,
                ratings: dashboard.ratings,
                movies: dashboard.movies,
                pagination: {
                    currentPage: page,
                    pageSize: limit,
                    totalMovies,
                    totalPages: Math.ceil(totalMovies / limit)
                },
                filters: {
                    genres: genreOptions,
                    directors: directorOptions
                }
            }
        });

    } catch (error) {
        console.error("Dashboard analytics error:", error);

        res.status(500).json({
            success: false,
            message: "Could not generate dashboard analytics",
            error: error.message
        });
    }
});

// EXISTING OVERVIEW ENDPOINT

router.get("/overview", async (req, res) => {
    try {
        const result = await Movie.aggregate([
            {
                $facet: {
                    summary: [
                        {
                            $group: {
                                _id: null,
                                totalMovies: { $sum: 1 },
                                averageRating: { $avg: "$rating" },
                                highestRating: { $max: "$rating" },
                                earliestYear: { $min: "$year" },
                                latestYear: { $max: "$year" }
                            }
                        }
                    ],
                    highestRatedMovies: [
                        { $match: { rating: { $type: "number" } } },
                        { $sort: { rating: -1, title: 1 } },
                        { $limit: 5 },
                        {
                            $project: {
                                _id: 0,
                                title: 1,
                                rating: 1,
                                year: 1,
                                director: 1
                            }
                        }
                    ]
                }
            }
        ]);

        const summary = result[0].summary[0] || {
            totalMovies: 0,
            averageRating: null,
            highestRating: null,
            earliestYear: null,
            latestYear: null
        };

        res.status(200).json({
            success: true,
            data: {
                ...summary,
                averageRating: summary.averageRating !== null
                    ? Number(summary.averageRating.toFixed(2))
                    : null,
                highestRatedMovies: result[0].highestRatedMovies
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not generate movie overview",
            error: error.message
        });
    }
});

// EXISTING GENRE ENDPOINT

router.get("/genres", async (req, res) => {
    try {
        const genres = await Movie.aggregate([
            ...getGenrePipeline(),
            { $unwind: "$_dashboardGenres" },
            {
                $group: {
                    _id: "$_dashboardGenres",
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1, _id: 1 } },
            {
                $project: {
                    _id: 0,
                    genre: "$_id",
                    count: 1
                }
            }
        ]);

        res.status(200).json({
            success: true,
            count: genres.length,
            data: genres
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not generate genre statistics",
            error: error.message
        });
    }
});

// EXISTING YEAR ENDPOINT

router.get("/years", async (req, res) => {
    try {
        const years = await Movie.aggregate([
            {
                $match: {
                    year: { $type: "number" }
                }
            },
            {
                $group: {
                    _id: "$year",
                    movieCount: { $sum: 1 },
                    averageRating: { $avg: "$rating" }
                }
            },
            { $sort: { _id: 1 } },
            {
                $project: {
                    _id: 0,
                    year: "$_id",
                    movieCount: 1,
                    averageRating: {
                        $round: ["$averageRating", 2]
                    }
                }
            }
        ]);

        res.status(200).json({
            success: true,
            count: years.length,
            data: years
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not generate yearly statistics",
            error: error.message
        });
    }
});

module.exports = router;
