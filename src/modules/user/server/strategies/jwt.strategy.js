const passport = require("passport");
const JwtStrategy = require("passport-jwt").Strategy;
const User = require("../user.model");

module.exports = function() {
    function cookieExtractor(req) {
        let token;
        if (req?.signedCookies) {
            token = req.signedCookies["access_token"];
        }
        return token;
    }

    passport.use(new JwtStrategy({
        secretOrKey: process.env.TOKEN_SECRET,
        jwtFromRequest: cookieExtractor
    }, async function(payload, done) {
        try {
            const user = await User.findById(payload.id);

            if(user && (payload.version || 0) === (user.authVersion || 0)) done(null, user);
            else done(null, false);
        } catch(err) {
            done(err, false);
        }
    }));
};
