const jwt = require("jsonwebtoken");
const request = require("supertest");
const cookie = require("cookie-signature");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const axios = require("axios");
const { verifyRecaptcha } = require("../src/modules/core/server/recaptcha");

const app = require("../src/config/server/lib/express")();
const User = require("../src/modules/user/server/user.model");

const access_token = jwt.sign({ id: global.__USERID__ }, process.env.TOKEN_SECRET, { expiresIn: "1h", issuer: global.__USERID__ });
const signed_access_token = cookie.sign(access_token, process.env.COOKIE_SECRET);

describe("User Routes", function() {
    test("Should validate local email addresses and reject oversized input", () => {
        for(const [email, valid] of [
            ["user@example.com", true],
            ["user+catalog@example.com", true],
            ["user@example", false],
            ["user@@example.com", false],
            ["a".repeat(20000), false]
        ]) {
            const user = new User({ displayName: "Test User", local: { email } });
            expect(Boolean(user.validateSync()?.errors["local.email"])).toBe(!valid);
        }
    });

    test("Should verify and complete Facebook data deletion with a working receipt", async () => {
        await User.updateOne({ _id: global.__USERID__ }, {
            $set: { facebook: { id: "123456", name: "Facebook name", email: "facebook@example.com", accessToken: "test-token" } }
        });
        const payload = Buffer.from(JSON.stringify({ algorithm: "HMAC-SHA256", user_id: "123456" })).toString("base64url");
        const signature = crypto.createHmac("sha256", process.env.FACEBOOK_CLIENT_SECRET).update(payload).digest("base64url");
        const signed_request = `${signature}.${payload}`;
        const response = await request(app).post("/auth/facebook/data-deletion-request-callback")
            .type("form").send({ signed_request });
        expect(response.statusCode).toBe(200);
        expect(response.body.confirmation_code).toMatch(/^[a-f0-9]{96}$/);
        const user = await User.findById(global.__USERID__);
        expect(user.facebook?.id).toBeUndefined();
        expect(user.local.email).toBe(global.__USERNAME__);
        expect(user.displayName).toBe(user.local.name);
        expect(user.authVersion).toBe(1);
        const statusUrl = new URL(response.body.url);
        expect(statusUrl.origin).toBe(process.env.APP_URL);
        const status = await request(app).get(statusUrl.pathname + statusUrl.search);
        expect(status.statusCode).toBe(200);
        expect(status.text).toContain("Completed");
        expect((await request(app).get("/api/profile").set("Cookie", [`access_token=s:${signed_access_token}`])).statusCode).toBe(401);
        expect((await request(app).post("/auth/facebook/data-deletion-request-callback").send({ signed_request })).statusCode).toBe(200);
        expect((await User.findById(global.__USERID__)).authVersion).toBe(1);
    });

    test.each([undefined, "invalid", "AAAA.e30"])("Should reject invalid Facebook deletion requests: %s", async signed_request => {
        const response = await request(app).post("/auth/facebook/data-deletion-request-callback").send({ signed_request });
        expect(response.statusCode).toBe(400);
        expect((await User.findById(global.__USERID__)).local.email).toBe(global.__USERNAME__);
    });

    test("Should reject forged Facebook deletion receipts", async () => {
        const response = await request(app).get(`/auth/facebook/data-deletion-status?code=${"a".repeat(96)}`);
        expect(response.statusCode).toBe(404);
    });

    test.each(["success", "expired token", "network failure"])("Should handle Facebook disconnect: %s", async outcome => {
        await User.updateOne({ _id: global.__USERID__ }, {
            $set: { facebook: { id: "facebook-test-id", email: "facebook@example.com", accessToken: "test-token" } }
        });
        const revoke = jest.spyOn(axios, "delete");
        if(outcome === "success") revoke.mockResolvedValueOnce({ data: { success: true } });
        else if(outcome === "expired token") revoke.mockRejectedValueOnce({ response: { data: { error: { code: 190 } } } });
        else revoke.mockRejectedValueOnce(new Error("Network unavailable"));

        try {
            const response = await request(app).put("/api/auth/disconnect?provider=facebook")
                .set("Cookie", [`access_token=s:${signed_access_token}`]);
            expect(response.statusCode).toBe(outcome === "network failure" ? 502 : 200);
            const user = await User.findById(global.__USERID__);
            expect(Boolean(user.facebook?.id)).toBe(outcome === "network failure");
            expect(user.local.email).toBe(global.__USERNAME__);
            expect(revoke).toHaveBeenCalledWith("https://graph.facebook.com/facebook-test-id/permissions", {
                headers: { Authorization: "Bearer test-token" }, timeout: 10000
            });
        } finally {
            revoke.mockRestore();
        }
    });

    test("Should reject disconnecting Facebook as the last sign-in method", async () => {
        await User.updateOne({ _id: global.__USERID__ }, {
            $set: { facebook: { id: "facebook-test-id", accessToken: "test-token" } },
            $unset: { local: 1, google: 1 }
        });
        const response = await request(app).put("/api/auth/disconnect?provider=facebook")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);
        expect(response.statusCode).toBe(400);
        expect((await User.findById(global.__USERID__)).facebook.id).toBe("facebook-test-id");
    });

    test("Should create a basic user", async () => {
        const response = await request(app)
            .post("/api/register")
            .send({
                name: "Test User",
                email: "new-user@example.com",
                password: "NewUserPassword123!"
            });

        expect(response.statusCode).toEqual(200);
        expect(response.body).toEqual({ name: "Test User", isAdmin: false });
        const saved = await User.findOne({ "local.email": "new-user@example.com" });
        expect(saved.role).toBe("basic");
        expect(saved.validPassword("NewUserPassword123!")).toBe(true);
        expect(saved.local.password).not.toBe("NewUserPassword123!");
        expect(response.headers["set-cookie"]).toEqual(expect.arrayContaining([
            expect.stringMatching(/^access_token=s%3A/),
            expect.stringMatching(/^refresh_token=s%3A/)
        ]));
    });

    test("Should login with valid username and password", async () => {
        const response = await request(app)
            .post("/api/login")
            .send({
                username: global.__USERNAME__,
                password: global.__PASSWORD__,
                grant_type: "password"
            });

        expect(response.statusCode).toEqual(200);
        expect(response.body).toMatchObject({
            _id: global.__USERID__,
            name: "Test Admin",
            isAdmin: true,
            local: { email: global.__USERNAME__ }
        });
        expect(response.body.local).not.toHaveProperty("password");
        expect(response.body.local).not.toHaveProperty("refresh_token");
        const cookies = response.headers["set-cookie"];
        expect(cookies).toEqual(expect.arrayContaining([
            expect.stringMatching(/^access_token=s%3A/),
            expect.stringMatching(/^refresh_token=s%3A/)
        ]));
        const profile = await request(app).get("/api/profile")
            .set("Cookie", cookies.map(value => value.split(";")[0]));
        expect(profile.statusCode).toBe(200);
        expect(profile.body._id).toBe(global.__USERID__);
    });

    test("Should fetch profile for signed in user", async () => {
        const response = await request(app)
            .get("/api/profile")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body).toMatchObject({
            _id: global.__USERID__,
            name: "Test Admin",
            isAdmin: true,
            local: { email: global.__USERNAME__ }
        });
        expect(Object.keys(response.body.local)).toEqual(["email"]);
    });

    test("Should get unauthorized error for an invalid access token", async () => {
        const fake_access_token = jwt.sign({ id: global.__USERID__ }, process.env.TOKEN_SECRET, { expiresIn: "-10s", issuer: global.__USERID__ });
        const fake_refresh_token = jwt.sign({ id: global.__USERID__ }, process.env.TOKEN_SECRET, { expiresIn: "1h", issuer: global.__USERID__ });
        const signed_fake_access_token = cookie.sign(fake_access_token, process.env.COOKIE_SECRET);
        const signed_fake_refresh_token = cookie.sign(fake_refresh_token, process.env.COOKIE_SECRET);

        const response = await request(app)
            .get("/api/profile")
            .set("Cookie", [`access_token=s:${signed_fake_access_token};refresh_token=s:${signed_fake_refresh_token}`]);

        expect(response.statusCode).toEqual(401);
        expect(response.headers["set-cookie"]).toEqual(expect.arrayContaining([
            expect.stringMatching(/^access_token=;/),
            expect.stringMatching(/^refresh_token=;/)
        ]));
    });

    test("Should allow user to update the password", async () => {
        const response = await request(app)
            .put("/api/profile/change-password")
            .set("Cookie", [`access_token=s:${signed_access_token}`])
            .send({
                currentPassword: global.__PASSWORD__,
                newPassword: "ChangedPassword123!"
            });

        expect(response.statusCode).toEqual(200);
        const saved = await User.findById(global.__USERID__);
        expect(saved.validPassword("ChangedPassword123!")).toBe(true);
        expect(saved.validPassword(global.__PASSWORD__)).toBe(false);
    });

    test("Should send an email if user forgets password", async () => {
        const requestedAt = Date.now();
        const response = await request(app)
            .post("/api/forgot-password")
            .set("Origin", "https://attacker.example.com")
            .send({ email: global.__USERNAME__ });

        expect(response.statusCode).toEqual(200);
        const saved = await User.findById(global.__USERID__);
        expect(saved.local.resetPasswordToken).toMatch(/^[a-f0-9]{64}$/);
        expect(saved.local.resetPasswordExpires.getTime()).toBeGreaterThanOrEqual(requestedAt + 3600000);
        expect(saved.local.resetPasswordExpires.getTime()).toBeLessThanOrEqual(Date.now() + 3600000);
        const transport = nodemailer.createTransport.mock.results[0].value;
        const html = transport.sendMail.mock.calls[0][0].html;
        const resetToken = html.match(/token&#x3D;([a-f0-9]{64})/)[1];
        expect(saved.local.resetPasswordToken).toBe(crypto.createHash("sha256").update(resetToken).digest("hex"));
        expect(html).not.toContain("attacker.example.com");
        expect(transport.sendMail).toHaveBeenCalledWith(expect.objectContaining({
            to: global.__USERNAME__,
            subject: "[Gadget Catalog] Password Reset Request",
            html: expect.stringContaining(`https://catalog.example.com/reset-password?token&#x3D;${resetToken}`)
        }), expect.any(Function));
    });

    test("Should reject registration with an existing email", async () => {
        const response = await request(app).post("/api/register").send({
            name: "Duplicate User",
            email: global.__USERNAME__,
            password: "DuplicatePassword123!"
        });

        expect(response.statusCode).toBe(400);
        expect(response.text).toBe("This email address is already registered.");
        expect(await User.countDocuments()).toBe(1);
    });

    test.each([
        ["missing@example.com", global.__PASSWORD__],
        [global.__USERNAME__, "WrongPassword123!"]
    ])("Should reject invalid credentials for %s", async (username, password) => {
        const response = await request(app).post("/api/login").send({ username, password, grant_type: "password" });

        expect(response.statusCode).toBe(401);
        expect(response.text).toBe("Invalid credentials.");
        expect(response.headers["set-cookie"]).toBeUndefined();
    });

    test("Should reject login when reCAPTCHA reports a low score", async () => {
        verifyRecaptcha.mockResolvedValueOnce({
            tokenProperties: { valid: true, action: "Login" },
            riskAnalysis: { score: 0.1 }
        });

        const response = await request(app).post("/api/login").send({
            username: global.__USERNAME__,
            password: global.__PASSWORD__,
            grant_type: "password",
            recaptcha_token: "test-token"
        });

        expect(response.statusCode).toBe(401);
        expect(response.text).toBe("Security validation failed. Please try again.");
        expect(verifyRecaptcha).toHaveBeenCalledWith("test-token", "Login");
        expect(response.headers["set-cookie"]).toBeUndefined();
    });

    test("Should reject a password change with an incorrect current password", async () => {
        const response = await request(app).put("/api/profile/change-password")
            .set("Cookie", [`access_token=s:${signed_access_token}`])
            .send({ currentPassword: "WrongPassword123!", newPassword: "ChangedPassword123!" });

        expect(response.statusCode).toBe(400);
        expect(response.text).toBe("Invalid password!");
        expect((await User.findById(global.__USERID__)).validPassword(global.__PASSWORD__)).toBe(true);
    });

    test("Should return 404 for a password reset email to an unknown account", async () => {
        const response = await request(app).post("/api/forgot-password")
            .send({ email: "missing@example.com" });

        expect(response.statusCode).toBe(404);
        expect(nodemailer.createTransport).not.toHaveBeenCalled();
        expect((await User.findById(global.__USERID__)).local.resetPasswordToken).toBeUndefined();
    });

    test("Should consume a reset token once and invalidate existing sessions", async () => {
        const before = await User.findById(global.__USERID__);
        const oldRefreshCookie = cookie.sign(before.local.refresh_token, process.env.COOKIE_SECRET);
        await request(app).post("/api/forgot-password").send({ email: global.__USERNAME__ }).expect(200);
        const html = nodemailer.createTransport.mock.results[0].value.sendMail.mock.calls[0][0].html;
        const token = html.match(/token&#x3D;([a-f0-9]{64})/)[1];
        const passwords = { newPassword: "ResetPassword123!", confirmNewPassword: "ResetPassword123!" };

        const responses = await Promise.all([
            request(app).put(`/api/reset-password?token=${token}`).send(passwords),
            request(app).put(`/api/reset-password?token=${token}`).send(passwords)
        ]);
        expect(responses.map(response => response.statusCode).sort()).toEqual([200, 401]);

        const saved = await User.findById(global.__USERID__);
        expect(saved.validPassword(passwords.newPassword)).toBe(true);
        expect(saved.validPassword(global.__PASSWORD__)).toBe(false);
        expect(saved.local.resetPasswordToken).toBeUndefined();
        expect(saved.local.resetPasswordExpires).toBeUndefined();
        expect(saved.local.refresh_token).toBeUndefined();
        await request(app).get("/api/profile")
            .set("Cookie", [`access_token=s:${signed_access_token};refresh_token=s:${oldRefreshCookie}`]).expect(401);
        await request(app).post("/api/login").send({
            username: global.__USERNAME__, password: passwords.newPassword, grant_type: "password"
        }).expect(200);
    });

    test.each(["expired", "unknown"])("Should reject a %s reset token without changing the password", async kind => {
        const token = "a".repeat(64);
        await User.updateOne({ _id: global.__USERID__ }, { $set: {
            "local.resetPasswordToken": crypto.createHash("sha256").update(token).digest("hex"),
            "local.resetPasswordExpires": new Date(Date.now() - 1000)
        } });
        const query = `?token=${kind === "expired" ? token : "b".repeat(64)}`;

        await request(app).put(`/api/reset-password${query}`)
            .send({ newPassword: "ResetPassword123!", confirmNewPassword: "ResetPassword123!" }).expect(401);
        expect((await User.findById(global.__USERID__)).validPassword(global.__PASSWORD__)).toBe(true);
    });

    test.each([
        ["short", "short"],
        ["ResetPassword123!", "DifferentPassword123!"],
        ["a".repeat(73), "a".repeat(73)]
    ])("Should reject invalid reset passwords (%s)", async (newPassword, confirmNewPassword) => {
        await request(app).put(`/api/reset-password?token=${"a".repeat(64)}`)
            .send({ newPassword, confirmNewPassword }).expect(400);
        expect((await User.findById(global.__USERID__)).validPassword(global.__PASSWORD__)).toBe(true);
    });
});
