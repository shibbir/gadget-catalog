const request = require("supertest");
const passport = require("passport");
const app = require("../src/config/server/lib/express")();
const User = require("../src/modules/user/server/user.model");

function profileFor(provider, email = "social@example.com") {
    return provider === "google"
        ? { id: "google-user", displayName: "Social User", emails: [{ value: email, verified: true }] }
        : { _json: { id: "facebook-user", name: "Social User", email } };
}

function verify(provider, profile) {
    return new Promise((resolve, reject) => {
        passport._strategy(provider)._verify("access-token", "refresh-token", profile, (err, user) => {
            if(err) return reject(err);
            resolve(user);
        });
    });
}

describe.each(["google", "facebook"])("%s OAuth", provider => {
    afterEach(() => jest.restoreAllMocks());

    test("Should create a new social account and recognize its provider ID", async () => {
        const user = await verify(provider, profileFor(provider));
        expect(user.role).toBe("basic");
        expect(user[provider].id).toBe(`${provider}-user`);
        const returning = await verify(provider, profileFor(provider));
        expect(returning.id).toBe(user.id);
        expect(await User.countDocuments()).toBe(2);
    });

    test("Should link a matching email to an existing local account", async () => {
        const original = await User.findById(global.__USERID__);
        const user = await verify(provider, profileFor(provider, global.__USERNAME__));
        expect(user.id).toBe(global.__USERID__);
        const admin = await User.findById(global.__USERID__);
        expect(admin[provider].id).toBe(`${provider}-user`);
        expect(admin[provider].accessToken).toBe("access-token");
        expect(admin.local.toObject()).toEqual(original.local.toObject());
        expect(admin.displayName).toBe(original.displayName);
        expect(admin.role).toBe(original.role);
        expect(await User.countDocuments()).toBe(1);
    });

    test("Should link a matching email to the other social provider and retain both sign-in methods", async () => {
        const otherProvider = provider === "google" ? "facebook" : "google";
        const original = await verify(otherProvider, profileFor(otherProvider));
        const user = await verify(provider, profileFor(provider));
        expect(user.id).toBe(original.id);
        const saved = await User.findById(original.id);
        expect(saved[otherProvider].toObject()).toEqual(original[otherProvider].toObject());
        expect(saved[provider].id).toBe(`${provider}-user`);
        expect(saved[provider].email).toBe("social@example.com");
        expect(saved[provider].accessToken).toBe("access-token");
        expect((await verify(otherProvider, profileFor(otherProvider))).id).toBe(original.id);
        expect((await verify(provider, profileFor(provider))).id).toBe(original.id);
        expect(await User.countDocuments()).toBe(2);
    });

    test.each(["mismatched", "different browser"])("Should reject %s OAuth state before exchanging a code", async kind => {
        const agent = request.agent(app);
        const start = await agent.get(`/auth/${provider}`).expect(302);
        const state = new URL(start.headers.location).searchParams.get("state");
        expect(state).toBeTruthy();
        const exchange = jest.spyOn(passport._strategy(provider)._oauth2, "getOAuthAccessToken");
        const client = kind === "different browser" ? request(app) : agent;
        const query = { state: kind === "mismatched" ? "forged-state" : state };

        const response = await client.get(`/auth/${provider}/callback`).query({ code: "fake-code", ...query });
        expect(response.statusCode).toBe(302);
        expect(response.headers.location).toContain("error=Authentication");
        expect(exchange).not.toHaveBeenCalled();
    });

    test("Should accept browser-bound state once", async () => {
        const agent = request.agent(app);
        const start = await agent.get(`/auth/${provider}`).expect(302);
        const state = new URL(start.headers.location).searchParams.get("state");
        const strategy = passport._strategy(provider);
        const exchange = jest.spyOn(strategy._oauth2, "getOAuthAccessToken").mockImplementation((_code, _params, done) => done(null, "access-token", "refresh-token", {}));
        jest.spyOn(strategy, "userProfile").mockImplementation((_token, done) => done(null, profileFor(provider)));

        const response = await agent.get(`/auth/${provider}/callback`).query({ code: "fake-code", state }).expect(302);
        expect(response.headers.location).toBe("/");
        expect(response.headers["set-cookie"]).toEqual(expect.arrayContaining([expect.stringMatching(/^access_token=/)]));
        await agent.get(`/auth/${provider}/callback`).query({ code: "fake-code", state }).expect(302);
        expect(exchange).toHaveBeenCalledTimes(1);
    });
});

test("Should reject an unverified Google email", async () => {
    const profile = profileFor("google");
    profile.emails[0].verified = false;
    expect(await verify("google", profile)).toBe(false);
    expect(await User.countDocuments()).toBe(1);
});
