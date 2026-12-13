require("dotenv").config({ quiet: true });
const express = require("./src/config/server/lib/express");
const db = require("./src/config/server/lib/mongoose");

db.connect().then(() => {
    const app = express();
    app.listen(app.get("port"), () => {
        console.info(`Server running on port ${app.get("port")} in ${app.settings.env} mode...`);
    });
});
