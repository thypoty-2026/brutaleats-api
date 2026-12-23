// TODO: write the schema and model for Driver.
// See Part 2 (Data models) on the assignment page
import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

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
            unique: true,
        },
        vehicle: {
            type: String,
            required: true,
            enum:['motorbike', 'tuktuk', 'car'],
        },
        isAvailable: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
)

driverSchema.plugin(mongoosePaginate);
export const driverModel = mongoose.model("Driver", driverSchema);