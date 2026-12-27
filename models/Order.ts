import mongoose from "mongoose";
import mongoosePaginate from 'mongoose-paginate-v2';

export type OrderStatus = 'pending' | 'preparing' | 'delivered' | 'cancelled';

const orderItemSchema = new mongoose.Schema(
    {
        menuItem:{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'MenuItem',
            required: true,
        },
        name: {
            type: String,
            required: true,
        },
        price:{
            type: Number,
            required: true,
            min: [0, "Price cannot be negative"],
        },
        quantity:{
            type: Number,
            required: true,
            min:[1, "Quantity must be at least 1"],
        },
    },
    {
        _id: false, // Embedded document: no separate _id
    },
);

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
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Driver',
            default: null,
        },
        items: {
            type: [orderItemSchema],// Array of embedded OrderItem
            validate: {
                validator: (arr: unknown[]) => Array.isArray(arr) && arr.length > 0,
                message: "Order must have at least one item.",
            },
        },
        total: {
            type: Number,
            required: true,
            min: [0, "Total cannot be negative"],
        },
        status:{
            type: String,
            enum: ['pending', 'preparing', 'delivered', 'cancelled'],
            default: 'pending',
        },
    },
    {
        timestamps: true,
    },
);

orderSchema.plugin(mongoosePaginate);
export const orderModel = mongoose.model("Order", orderSchema);