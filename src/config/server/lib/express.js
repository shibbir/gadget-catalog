const config = require("../config");
const path = require("path");
const express = require("express");
const hbs = require("express-hbs");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const cookieSession = require("cookie-session");

module.exports = function() {
    const app = express();

    app.use(compression());
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(cookieParser(process.env.COOKIE_SECRET));
    app.use(express.static(path.join(process.cwd(), "public")));

    app.engine("html", hbs.express4({ extname: ".html" }));
    app.set("view engine", "html");
    app.set("views", path.join(process.cwd(), "src/modules/core/server"));

    app.set("port", process.env.PORT);

    app.enable("trust proxy");
    app.use("/auth", cookieSession({
        name: "oauth-state",
        keys: [process.env.COOKIE_SECRET],
        path: "/auth",
        maxAge: 10 * 60 * 1000,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production"
    }));

    app.locals.jsFiles = config.client.js;
    app.locals.cssFiles = config.client.css;
    app.locals.RECAPTCHA_ENTERPRISE_SITE_KEY = process.env.RECAPTCHA_ENTERPRISE_SITE_KEY;

    config.server.routes.forEach(function(routePath) {
        require(path.resolve(routePath))(app);
    });

    config.server.strategies.forEach(function(strategy) {
        require(path.resolve(strategy))();
    });

    return app;
};
