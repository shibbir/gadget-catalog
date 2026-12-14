const axios = require("axios");
const crypto = require("crypto");
const mongoose = require("mongoose");
const nodemailer = require("nodemailer");
const User = require("./user.model");
const { verifyRecaptcha } = require("../../core/server/recaptcha");
const { generateAccessToken, generateRefreshToken } = require("../../core/server/authorize.middleware");

function formatProfile(user) {
    const profile = {
        _id: user._id,
        name: user.displayName,
        isAdmin: user.role === "admin"
    };

    if(user.local) {
        profile.local = {
            email: user.local.email
        };
    }

    if(user.facebook) {
        profile.facebook = {
            email: user.facebook.email
        };
    }

    if(user.google) {
        profile.google = {
            email: user.google.email
        };
    }

    return profile;
}

async function register(req, res) {
    const { name, email, password } = req.body;

    try {
        const doc = await User.findOne({ $or: [
            { "local.email": email },
            { "facebook.email": email },
            { "google.email": email }
        ]});

        if(doc) {
            return res.status(400).send("This email address is already registered.");
        }

        const user = new User();

        user._id = new mongoose.Types.ObjectId();
        user.displayName = name;
        user.local.name = name;
        user.local.email = email;
        user.local.password = user.generateHash(password);
        user.local.refresh_token = generateRefreshToken(user);

        await user.save();

        res.cookie("access_token", generateAccessToken(user), { httpOnly: true, sameSite: true, signed: true });
        res.cookie("refresh_token", user.local.refresh_token, { httpOnly: true, sameSite: true, signed: true });

        res.json({
            name: name,
            isAdmin: false
        });
    } catch {
        res.sendStatus(500);
    }
}

async function login(req, res, next) {
    try {
        let doc;
        const { username, password, grant_type, recaptcha_token } = req.body;

        const data = await verifyRecaptcha(recaptcha_token, "Login");

        if(!data.tokenProperties.valid || data.tokenProperties.action !== "Login" || data.riskAnalysis.score < 0.5) return res.status(401).send("Security validation failed. Please try again.");

        if(!grant_type) return res.status(401).send("Invalid credentials.");

        if(grant_type === "password") {
            doc = await User.findOne({ "local.email": username });

            if(!doc || !doc.validPassword(password)) {
                return res.status(401).send("Invalid credentials.");
            }

            doc.local.refresh_token = generateRefreshToken(doc);
            await doc.save();
        }

        res.cookie("access_token", generateAccessToken(doc), { httpOnly: true, sameSite: true, signed: true });
        res.cookie("refresh_token", doc.local.refresh_token, { httpOnly: true, sameSite: true, signed: true });

        res.json(formatProfile(doc.toJSON()));
    } catch (err) {
        next(err);
    }
}

function logout(req, res) {
    res.clearCookie("access_token");
    res.clearCookie("refresh_token").redirect("/");
}

async function changePassword(req, res) {
    try {
        const doc = await User.findOne({ _id: req.user._id }, "local");

        if(!doc || !doc.validPassword(req.body.currentPassword)) {
            return res.status(400).send("Invalid password!");
        }

        doc.local.password = doc.generateHash(req.body.newPassword);
        await doc.save();

        res.status(200).send("Password changed successfully.");
    } catch {
        res.sendStatus(500);
    }
}

async function forgotPassword(req, res, next) {
    try {
        const doc = await User.findOne({ $or: [
            { "facebook.email": req.body.email },
            { "google.email": req.body.email },
            { "local.email": req.body.email }
        ]});

        if(!doc) return res.status(404).send("No account is associated with this email address.");

        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            auth: {
                user: process.env.MAILER_ADDRESS,
                pass: process.env.MAILER_PASSWORD
            }
        });

        const appUrl = new URL(process.env.APP_URL);
        if(!["http:", "https:"].includes(appUrl.protocol) ||
            (process.env.NODE_ENV === "production" && appUrl.protocol !== "https:")) {
            throw new Error("APP_URL must be a trusted HTTP(S) URL, using HTTPS in production.");
        }
        const resetToken = crypto.randomBytes(32).toString("hex");
        doc.local.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
        doc.local.resetPasswordExpires = Date.now() + 3600000;

        await doc.save();

        res.render("password-reset.html", {
            name: doc.displayName,
            origin_url: appUrl.origin,
            password_reset_url: `${appUrl.origin}/reset-password?token=${resetToken}`
        }, function(err, html) {
            if(err) return next(err);
            transporter.sendMail({
                from: `"Gadget Catalog" <${process.env.MAILER_ADDRESS}>`,
                to: req.body.email,
                subject: "[Gadget Catalog] Password Reset Request",
                html: html
            }, function (err) {
                if(err) return next(err);

                res.sendStatus(200);
            });
        });
    } catch(err) {
        next(err);
    }
}

async function resetPassword(req, res) {
    try {
        const { newPassword, confirmNewPassword } = req.body;
        if(typeof req.query.token !== "string" || !/^[a-f0-9]{64}$/.test(req.query.token)) return res.sendStatus(401);
        if(typeof newPassword !== "string" || newPassword.length < 8 ||
            Buffer.byteLength(newPassword, "utf8") > 72 || newPassword !== confirmNewPassword) return res.sendStatus(400);

        const doc = await User.findOneAndUpdate({
            "local.resetPasswordToken": crypto.createHash("sha256").update(req.query.token).digest("hex"),
            "local.resetPasswordExpires": {
                $gt: Date.now()
            }
        }, {
            $set: { "local.password": new User().generateHash(newPassword) },
            $unset: { "local.resetPasswordToken": 1, "local.resetPasswordExpires": 1, "local.refresh_token": 1 },
            $inc: { authVersion: 1 }
        });

        if(!doc) return res.status(401).send("Account doesn't exist or the token has expired.");

        res.clearCookie("access_token");
        res.clearCookie("refresh_token");
        res.sendStatus(200);
    } catch {
        res.sendStatus(500);
    }
}

function getSignedInUserProfile(req, res) {
    res.json(formatProfile(req.user.toJSON()));
}

async function disconnect(req, res, next) {
    try {
        if(!req.query.provider) return res.sendStatus(400);

        if(req.query.provider === "facebook") {
            if(!req.user.facebook?.id) return res.status(400).send("Facebook is not connected.");

            if(!(req.user.local?.email && req.user.local?.password) && !req.user.google?.id) {
                return res.status(400).send("Keep at least one sign-in method connected.");
            }

            try {
                await axios.delete(`https://graph.facebook.com/${req.user.facebook.id}/permissions`, {
                    headers: { Authorization: `Bearer ${req.user.facebook.accessToken}` },
                    timeout: 10000
                });
            } catch(err) {
                if(err.response?.data?.error?.code !== 190) {
                    return res.status(502).send("Unable to disconnect Facebook. Please try again.");
                }
            }
            const doc = await User.findOneAndUpdate({_id: req.user._id}, {$unset: {facebook: 1 }}, {returnDocument: "after"});
            res.json(formatProfile(doc.toJSON()));
        } else {
            const doc = await User.findOneAndUpdate({_id: req.user._id}, {$unset: {google: 1 }}, {returnDocument: "after"});
            res.json(formatProfile(doc.toJSON()));
        }
    } catch(err) {
        next(err);
    }
}

async function deleteFacebookData(req, res, next) {
    try {
        const secret = process.env.FACEBOOK_CLIENT_SECRET;
        if(!secret || !process.env.APP_URL) return res.sendStatus(503);

        const signedRequest = req.body?.signed_request;
        if(typeof signedRequest !== "string" || !/^[\w-]+\.[\w-]+$/.test(signedRequest)) return res.sendStatus(400);

        const [signature, payload] = signedRequest.split(".");
        const expected = crypto.createHmac("sha256", secret).update(payload).digest();
        const actual = Buffer.from(signature, "base64url");
        if(actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return res.sendStatus(400);

        let data;
        try {
            data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        } catch {
            return res.sendStatus(400);
        }

        if(data?.algorithm !== "HMAC-SHA256" || typeof data.user_id !== "string" || !/^\d+$/.test(data.user_id)) {
            return res.sendStatus(400);
        }
        const statusUrl = new URL("/auth/facebook/data-deletion-status", process.env.APP_URL);
        await User.updateMany({ "facebook.id": data.user_id }, [{
            $set: {
                displayName: { $ifNull: ["$local.name", { $ifNull: ["$google.name", "Catalog user"] }] },
                authVersion: { $add: [{ $ifNull: ["$authVersion", 0] }, 1] }
            }
        }, { $unset: "facebook" }], { updatePipeline: true });

        const receipt = crypto.randomBytes(16).toString("hex");
        const proof = crypto.createHmac("sha256", secret).update(`facebook-deletion:${receipt}`).digest("hex");
        const confirmationCode = receipt + proof;
        statusUrl.searchParams.set("code", confirmationCode);

        res.json({ url: statusUrl.href, confirmation_code: confirmationCode });
    } catch(err) {
        next(err);
    }
}

function facebookDeletionStatus(req, res) {
    res.set("Cache-Control", "no-store");
    const code = req.query.code;

    if(!process.env.FACEBOOK_CLIENT_SECRET) return res.sendStatus(503);
    if(typeof code !== "string" || !/^[a-f0-9]{96}$/.test(code)) return res.sendStatus(404);

    const expected = crypto.createHmac("sha256", process.env.FACEBOOK_CLIENT_SECRET).update(`facebook-deletion:${code.slice(0, 32)}`).digest();
    if(!crypto.timingSafeEqual(Buffer.from(code.slice(32), "hex"), expected)) return res.sendStatus(404);

    res.type("text").send("Completed: Facebook profile data and credentials have been deleted.");
}

exports.deleteFacebookData = deleteFacebookData;
exports.facebookDeletionStatus = facebookDeletionStatus;
exports.register = register;
exports.login = login;
exports.logout = logout;
exports.changePassword = changePassword;
exports.forgotPassword = forgotPassword;
exports.resetPassword = resetPassword;
exports.getSignedInUserProfile = getSignedInUserProfile;
exports.disconnect = disconnect;
