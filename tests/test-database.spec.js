const { assertTestDatabase, assertTestDatabaseUri } = require("../jest/test-database");

test("Should reject an unsafe database even when other URI parts contain test", () => {
    const uri = "mongodb://test-user:test-password@test-host/production?appName=test&authSource=test";
    expect(() => assertTestDatabaseUri(uri)).toThrow("database name must contain 'test'");
});

test("Should allow a URI targeting a test database", () => {
    expect(() => assertTestDatabaseUri("mongodb://127.0.0.1/gadget-catalog-test?authSource=admin")).not.toThrow();
});

test("Should refuse database access outside the test environment", () => {
    const previous = process.env.NODE_ENV;
    try {
        process.env.NODE_ENV = "production";
        expect(() => assertTestDatabase("gadget-catalog-test")).toThrow("NODE_ENV must be test");
    } finally {
        process.env.NODE_ENV = previous;
    }
});
