import mongoose from "mongoose";
import mongooseUniqueValidator from "mongoose-unique-validator";
//above file is used to enable unique feature

const ngoSchema = mongoose.Schema({
    _id: Number,
    name: {
        type: String,
        required: [true, 'name is required'], // FIX: corrected to 'required'
        trim: true,
        lowercase: true
    },
    email: {
        type: String,
        required: [true, 'email is required'],
        unique: true,
        trim: true,
        lowercase: true
    },
    password: {
        type: String,
        required: [true, 'password is required'],
        minlength: 5,
        // CRITICAL FIX: The bcrypt hash is ~60 chars long.
        maxlength: 100 
    },
    address: {
        type: String,
        required: [true, 'address is required'],
        trim: true
    },
    city: {
        type: String,
        required: [true, 'city is required'],
        trim: true,
    },
    pincode: {
        type: String,
        required: [true, 'pincode is required'],
        trim: true,
        match: [/^\d{6}$/, 'Pincode must be a 6-digit number'],
    },
    mobile: {
        type: String,
        required: [true, 'mobile number is required'],
        trim: true,
        unique: true,
        match: [/^[6-9]\d{9}$/, 'Invalid Indian mobile number']
    },
    role: String,
    status: Number,
    info: String
});

mongoose.plugin(mongooseUniqueValidator);
const ngoSchemaModel = mongoose.model('ngo_collection', ngoSchema);
export default ngoSchemaModel;
