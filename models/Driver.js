// TODO: write the schema and model for Driver.
// See Part 2 (Data models) on the assignment page
import mongoose from "mongoose";
import paginate from "mongoose-paginate-v2";

const driverSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        phone: {
            type: String,
            required: true,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);
