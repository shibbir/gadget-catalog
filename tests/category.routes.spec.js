const jwt = require("jsonwebtoken");
const request = require("supertest");
const cookie = require("cookie-signature");

const app = require("../src/config/server/lib/express")();
const Category = require("../src/modules/category/server/category.model");

const access_token = jwt.sign({ id: global.__USERID__ }, process.env.TOKEN_SECRET, { expiresIn: "1h", issuer: global.__USERID__ });
const signed_access_token = cookie.sign(access_token, process.env.COOKIE_SECRET);

describe("Category Routes", function() {
    let category;

    beforeEach(async () => {
        category = await Category.create({
            name: "Cameras",
            slug: "cameras"
        });
    });

    test("Should list categories alphabetically", async () => {
        const lastCategory = await Category.create({
            name: "Phones",
            slug: "phones"
        });

        const response = await request(app)
            .get("/api/categories")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body).toEqual([
            expect.objectContaining({ _id: category.id, name: "Cameras", items: [] }),
            expect.objectContaining({ _id: lastCategory.id, name: "Phones", items: [] })
        ]);
    });

    test("Should create a new category", async () => {
        const response = await request(app)
            .post("/api/categories")
            .send({ name: "Audio & Video!" })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body).toMatchObject({
            name: "Audio & Video!",
            slug: "audio-video"
        });
        const saved = await Category.findById(response.body._id).lean();
        expect(saved).toMatchObject({ name: "Audio & Video!", slug: "audio-video" });
    });

    test("Should get category by id", async () => {
        const response = await request(app)
            .get(`/api/categories/${category._id}`)
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body).toMatchObject({ _id: category.id, name: "Cameras", slug: "cameras" });
    });

    test("Should update an existing category", async () => {
        const response = await request(app)
            .put(`/api/categories/${category._id}`)
            .send({ name: "Digital Cameras!" })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body).toMatchObject({ _id: category.id, name: "Digital Cameras!", slug: "digital-cameras" });
        expect(await Category.findById(category._id).lean()).toMatchObject({
            name: "Digital Cameras!",
            slug: "digital-cameras"
        });
    });

    test("Should reject renaming a category to an existing name", async () => {
        await Category.create({ name: "Phones", slug: "phones" });

        const response = await request(app)
            .put(`/api/categories/${category._id}`)
            .send({ name: "Phones" })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(400);
        expect(response.text).toBe("Category name already exists.");
        expect(await Category.findById(category._id).lean()).toMatchObject({ name: "Cameras", slug: "cameras" });
    });

    test("Should return 404 when updating a missing category", async () => {
        const response = await request(app)
            .put("/api/categories/5ed192c5709670e3e9badb4d")
            .send({ name: "Missing Category" })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(404);
        expect(await Category.countDocuments()).toBe(1);
        expect(await Category.findById(category._id).lean()).toMatchObject({ name: "Cameras", slug: "cameras" });
    });
});
