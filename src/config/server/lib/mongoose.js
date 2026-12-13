const mongoose = require("mongoose");

module.exports.connect = () => {
    mongoose.set("strictQuery", true);
    return mongoose.connect(process.env.MONGODB_URI);
};
