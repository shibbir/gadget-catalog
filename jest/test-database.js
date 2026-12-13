const mongoose = require("mongoose");

function assertTestDatabase(name) {
    if(process.env.NODE_ENV !== "test" || typeof name !== "string" || !/test/i.test(name)) {
        throw new Error("Refusing test database access: NODE_ENV must be test and the database name must contain 'test'.");
    }
}

function assertTestDatabaseUri(uri) {
    // Let the MongoDB driver resolve the database name, not a match against the whole URI.
    const client = new mongoose.mongo.MongoClient(uri);
    assertTestDatabase(client.options.dbName);
}

module.exports = { assertTestDatabase, assertTestDatabaseUri };
