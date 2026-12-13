module.exports = {
    globalSetup: "./jest/jest.setup.js",
    globalTeardown: "./jest/jest.teardown.js",
    setupFilesAfterEnv: ["./jest/jest.mocks.js"],
    testEnvironment: "node",
    transformIgnorePatterns: ["node_modules[/\\\\](?!(htmlparser2|domhandler|domutils|domelementtype|dom-serializer|entities)[/\\\\])"],
    transform: { "^.+\\.js$": ["babel-jest", { presets: ["@babel/preset-env"] }] },
    collectCoverage: true,
    coverageProvider: "v8",
    coverageDirectory: "coverage",
    maxWorkers: 1,
    globals: {
        __USERID__: "58e8d591a643633a109f29bc",
        __USERNAME__: "admin@gadgetcatalog.com",
        __PASSWORD__: "P@ssw0rd"
    }
};
