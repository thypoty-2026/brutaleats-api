// TODO: write the schema and model for Review.
// See Part 2 (Data models) on the assignment page.
import mongoose from "mongoose";
import mongoosePaginate from 'mongoose-paginate-v2';

const reviewSchema = new mongoose.Schema(
    {
        restaurant:{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Restaurant',
            required: true,
        },
        customerName:{
            type: String,
            required: true,
        },
        rating:{
            type: Number,
            required: true,
            min: 0,
            max: 5,
        },
        comment:{
            type: String,
            maxlength: 500,
        },
    },
    {
        timestamps: true,
    },
);
reviewSchema.plugin(mongoosePaginate);
export const reviewModel = mongoose.model("Review", reviewSchema);