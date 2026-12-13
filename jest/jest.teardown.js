module.exports = async () => {
    if (process.env.NODE_ENV !== "test") {
        throw new Error("Refusing to drop database outside of test environment!");
    }

    const conn = global.__MONGO_CONN__;

    if (conn && conn.readyState !== 0) {
        try {
            await conn.close();
        } catch (err) {
            console.error("Error closing mongoose:", err);
        }
    }
};
