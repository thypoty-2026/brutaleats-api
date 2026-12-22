// TODO: write the schema and model for Order (and the embedded OrderItem).
// See Part 2 (Data models) on the assignment page.
import mongoose from "mongoose";
import paginate from 'mongoose-paginate-v2';

const orderSchema = new mongoose.Schema(
    {
        customerName:{
            type: String,
            required: true,
        },
        customerPhone:{
            type: String,
            required: true,
        },
        restaurant:{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Restaurant',
            required: true,
        },
        driver: {
            type: mongoose.Schema.ObjectId,
            ref: 'Driver',
        },
        item: {

            required: true,
        },
        total:{
            type: Number,
            required: true,
        },
    },
)

orderSchema.plugin(mongoosePaginate);
export const orderModel = mongoose.model("Order", orderSchema);