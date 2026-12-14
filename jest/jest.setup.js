const mongoose = require("mongoose");
const crypto = require("node:crypto");
const { assertTestDatabase, assertTestDatabaseUri } = require("./test-database");

process.env.NODE_ENV = "test";
process.env.APP_URL = "https://catalog.example.com";
process.env.TOKEN_SECRET = "79ea079a-830c-424f-ae02-af38d491198c";
process.env.REFRESH_SECRET = "51817ec2-89bc-44cc-ae48-d219fe2d8e19";
process.env.COOKIE_SECRET = "2eb6aeb4-5ac8-4313-8121-6e0966b6cecb";
process.env.GOOGLE_OAUTH_CLIENT_ID = "xxx";
process.env.GOOGLE_OAUTH_CLIENT_SECRET = "xxx";
process.env.FACEBOOK_CLIENT_ID = "xxx";
process.env.FACEBOOK_CLIENT_SECRET = "xxx";
process.env.SMTP_HOST = "smtp.example.invalid";
process.env.MAILER_ADDRESS = "catalog@example.invalid";
process.env.MAILER_PASSWORD = crypto.randomBytes(32).toString("hex");
process.env.MONGODB_TEST_BASE_URL = process.env.MONGODB_TEST_BASE_URL || "mongodb://127.0.0.1";
process.env.MONGODB_URI = `${process.env.MONGODB_TEST_BASE_URL}/gadget-catalog-test`;

module.exports = async () => {
    assertTestDatabaseUri(process.env.MONGODB_URI);
    mongoose.set("strictQuery", true);
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    global.__MONGO_CONN__ = conn.connection;
    assertTestDatabase(conn.connection.name);
    await conn.connection.dropDatabase();
};
