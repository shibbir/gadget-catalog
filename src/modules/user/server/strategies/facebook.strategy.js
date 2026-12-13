const passport = require("passport");
const User = require("../user.model");
const FacebookStrategy = require("passport-facebook").Strategy;

module.exports = function() {
    passport.use(new FacebookStrategy({
        graphAPIVersion: "v4.0",
        clientID: process.env.FACEBOOK_CLIENT_ID,
        clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
        callbackURL: "/auth/facebook/callback",
        profileFields: ["id", "displayName", "email"],
        state: true
    }, function(accessToken, refreshToken, profile, done) {
        const { id, name, email } = profile._json;
        if(typeof id !== "string" || !id || typeof email !== "string" || !email) {
            return done(null, false, { message: "A Facebook account with an email is required." });
        }

        process.nextTick(async function() {
            try {
                const user = await User.findOne({ "facebook.id": id });

                if(user) {
                    user.facebook = { id, name, email, accessToken};

                    await user.save();
                    done(null, user);
                } else {
                    const existing = await User.findOne({ $or: [
                        { "local.email": email }, { "facebook.email": email }, { "google.email": email }
                    ]});
                    if(existing) return done(null, false, { message: "Sign in using your existing account provider." });

                    let user = new User({
                        displayName: name,
                        facebook: { id, name, email, accessToken }
                    });

                    user = await user.save();
                    done(null, user);
                }
            } catch(err) {
                done(err);
            }
        });
    }));
};
