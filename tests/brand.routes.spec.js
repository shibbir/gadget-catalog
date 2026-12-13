const jwt = require("jsonwebtoken");
const request = require("supertest");
const cookie = require("cookie-signature");

const app = require("../src/config/server/lib/express")();
const Brand = require("../src/modules/brand/server/brand.model");

const access_token = jwt.sign({ id: global.__USERID__ }, process.env.TOKEN_SECRET, { expiresIn: "1h", issuer: global.__USERID__ });
const signed_access_token = cookie.sign(access_token, process.env.COOKIE_SECRET);

describe("Brand Routes", function() {
    let brand;

    beforeEach(async () => {
        brand = await Brand.create({
            name: "Acme",
            slug: "acme",
            createdBy: global.__USERID__
        });
    });

    test("Should list accessible brands alphabetically", async () => {
        const lastBrand = await Brand.create({ name: "Zulu", slug: "zulu", createdBy: global.__USERID__ });
        await Brand.create({ name: "Private Brand", slug: "private-brand", createdBy: "5ed192c5709670e3e9badb4d" });

        const response = await request(app)
            .get("/api/brands")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual([
            expect.objectContaining({ _id: brand.id, name: "Acme", slug: "acme", items: [] }),
            expect.objectContaining({ _id: lastBrand.id, name: "Zulu", slug: "zulu", items: [] })
        ]);
    });

    test("Should create a brand with a slug and authenticated owner", async () => {
        const response = await request(app)
            .post("/api/brands")
            .send({ name: "New Brand & Co." })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(200);
        expect(response.body).toMatchObject({
            name: "New Brand & Co.", slug: "new-brand-co", createdBy: global.__USERID__
        });
        const saved = await Brand.findById(response.body._id).lean();
        expect(saved).toMatchObject({ name: "New Brand & Co.", slug: "new-brand-co" });
        expect(saved.createdBy.toString()).toBe(global.__USERID__);
    });

    test("Should get brand by id", async () => {
        const response = await request(app)
            .get(`/api/brands/${brand._id}`)
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(200);
        expect(response.body).toMatchObject({ _id: brand.id, name: "Acme", slug: "acme" });
    });

    test("Should return 404 for a missing brand", async () => {
        const response = await request(app)
            .get("/api/brands/5ed192c5709670e3e9badb4d")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(404);
        expect(response.text).toBe("Brand not found.");
    });

    test("Should persist an updated brand name and slug", async () => {
        const response = await request(app)
            .put(`/api/brands/${brand._id}`)
            .send({ name: "Updated Brand!" })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(200);
        expect(response.body).toMatchObject({ _id: brand.id, name: "Updated Brand!", slug: "updated-brand" });
        expect(await Brand.findById(brand._id).lean()).toMatchObject({
            name: "Updated Brand!", slug: "updated-brand"
        });
    });

    test("Should reject renaming a brand to an existing name", async () => {
        await Brand.create({ name: "Other Brand", slug: "other-brand", createdBy: global.__USERID__ });

        const response = await request(app)
            .put(`/api/brands/${brand._id}`)
            .send({ name: "Other Brand" })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(400);
        expect(response.text).toBe("Brand name already exists.");
        expect(await Brand.findById(brand._id).lean()).toMatchObject({ name: "Acme", slug: "acme" });
    });

    test("Should return 404 when updating a missing brand", async () => {
        const response = await request(app)
            .put("/api/brands/5ed192c5709670e3e9badb4d")
            .send({ name: "Missing Brand" })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(404);
        expect(await Brand.countDocuments()).toBe(1);
        expect(await Brand.findById(brand._id).lean()).toMatchObject({ name: "Acme", slug: "acme" });
    });

    test("Should prevent updating another user's brand", async () => {
        const otherBrand = await Brand.create({
            name: "Private Brand", slug: "private-brand", createdBy: "5ed192c5709670e3e9badb4d"
        });

        const response = await request(app)
            .put(`/api/brands/${otherBrand._id}`)
            .send({ name: "Changed Brand" })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(404);
        expect(await Brand.findById(otherBrand._id).lean()).toMatchObject({
            name: "Private Brand", slug: "private-brand"
        });
    });
});
