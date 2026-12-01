import mongoose from "mongoose";
import { EVENT_BOOKING_CATEGORY_VALUES } from "../constants/serviceCategories.js";

const eventSchema = new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
   provider:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    bookingType:{
        type:String,
        enum: [...EVENT_BOOKING_CATEGORY_VALUES, "both"],
        required:true
    },
    eventType:{
        type:String,
        required:true
    },
    eventDate:{
        type:Date,
        required:true
    },
    eventTime: {
      type: String,
      default: "",
    },
    durationHours: {
      type: Number,
      min: 1,
      max: 24,
      default: 1,
    },
      venue: {
      type: String,
      required: true,
    },

    area: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      required: true,
    },
    requirements: {
      type: String,
      maxlength: 2000,
      default: "",
    },
    bookingStatus: {
      type: String,
      enum: ["pending", "accepted", "declined", "rejected", "completed", "cancelled", "expire", "expired"],
      default: "pending",
    },

},{
    timestamps:true
})


const eventModel = mongoose.model("events",eventSchema)

export default eventModel