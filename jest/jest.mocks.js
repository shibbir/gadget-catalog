const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../src/modules/user/server/user.model");
const { assertTestDatabase, assertTestDatabaseUri } = require("./test-database");

jest.mock("../src/modules/core/server/recaptcha", () => ({
    verifyRecaptcha: jest.fn().mockResolvedValue({
        tokenProperties: { valid: true, action: "Login" },
        riskAnalysis: { score: 0.9 }
    })
}));

jest.mock("nodemailer", () => ({
    createTransport: jest.fn(() => ({
        sendMail: jest.fn((options, callback) => callback(null, { response: "250 OK" }))
    }))
}));

beforeAll(async () => {
    assertTestDatabaseUri(process.env.MONGODB_URI);
    if (mongoose.connection.readyState === 0) {
        mongoose.set("strictQuery", true);
        await mongoose.connect(process.env.MONGODB_URI, { runtimeAdapters: { os: require("node:os") } });
    }
    assertTestDatabase(mongoose.connection.name);
});

beforeEach(async () => {
    assertTestDatabase(mongoose.connection.name);
    jest.clearAllMocks();
    await User.create({
        _id: global.__USERID__,
        displayName: "Test Admin",
        role: "admin",
        local: {
            name: "Test Admin",
            email: global.__USERNAME__,
            password: bcrypt.hashSync(global.__PASSWORD__, 8),
            refresh_token: jwt.sign(
                { id: global.__USERID__ },
                process.env.REFRESH_SECRET,
                { expiresIn: "1d", issuer: global.__USERID__ }
            )
        }
    });
});

afterEach(async () => {
    assertTestDatabase(mongoose.connection.name);
    await Promise.all(Object.values(mongoose.connection.collections)
        .map(collection => collection.deleteMany({})));
});

afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
    }
});
