// TODO: write the schema and model for Restaurant.
// See Part 2 (Data models) on the assignment page.
import mongoose from "mongoose";
import mongoosePaginate from 'mongoose-paginate-v2';

const restaurantSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
        },
        category:{
            type: String,
            required: true,
            enum: ['khmer', 'chinese', 'fast-food', 'drinks', 'other'],
        },
        address:{
            type: String,
            required: true,
        },
        phone: {
            type: String,
        },
        rating:{
            type: Number,
            min: 0,
            max: 5,
            default: 0,
        },
        isOpen:{
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    },
)

restaurantSchema.plugin(mongoosePaginate);

export const restaurantModel = mongoose.model("Restaurant", restaurantSchema);