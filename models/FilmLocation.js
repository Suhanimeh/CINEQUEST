
const mongoose = require("mongoose");

const filmLocationSchema = new mongoose.Schema(
    {
        movie: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Movie",
            required: true
        },

        locationName: {
            type: String,
            required: true,
            trim: true
        },
        locationLevel: {
    type: String,
    enum: ["city", "region", "site", "country"],
    default: "city"
},

        city: {
            type: String,
            required: true,
            trim: true
        },

        country: {
            type: String,
            required: true,
            trim: true
        },

        filmingYear: {
            type: Number
        },

        description: {
            type: String,
            default: ""
        },

        coordinates: {
            type: {
                type: String,
                enum: ["Point"],
                required: true,
                default: "Point"
            },
            coordinates: {
                type: [Number],
                required: true,
                validate: {
                    validator: function (value) {
                        return (
                            value.length === 2 &&
                            value[0] >= -180 &&
                            value[0] <= 180 &&
                            value[1] >= -90 &&
                            value[1] <= 90
                        );
                    },
                    message: "Coordinates must contain valid longitude and latitude."
                }
            }
        }
    },
    {
        timestamps: true
    }
);

// MongoDB geospatial index
filmLocationSchema.index({
    coordinates: "2dsphere"
});

module.exports = mongoose.model(
    "FilmLocation",
    filmLocationSchema
);
