const jwt = require("jsonwebtoken");
const request = require("supertest");
const cookie = require("cookie-signature");

const app = require("../src/config/server/lib/express")();
const Item = require("../src/modules/item/server/item.model");
const Brand = require("../src/modules/brand/server/brand.model");
const Category = require("../src/modules/category/server/category.model");

const access_token = jwt.sign({ id: global.__USERID__ }, process.env.TOKEN_SECRET, { expiresIn: "1h", issuer: global.__USERID__ });
const signed_access_token = cookie.sign(access_token, process.env.COOKIE_SECRET);

describe("Item Routes", function() {
    let category;
    let brand;
    let item;

    beforeEach(async () => {
        brand = await Brand.create({
            name: "Acme",
            slug: "acme",
            createdBy: global.__USERID__
        });

        category = await Category.create({
            name: "Cameras",
            slug: "cameras",
            createdBy: global.__USERID__
        });

        item = await Item.create({
            name: "Travel Camera",
            categoryId: category._id,
            brandId: brand._id,
            createdBy: global.__USERID__,
            currency: "USD",
            purchaseDate: new Date("2018-06-15T12:00:00Z"),
            description: "Travel &amp; photography"
        });

    });

    test("Should fetch all the items", async () => {
        const response = await request(app)
            .get("/api/items")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body.metadata).toEqual({
            limit: 20, currentPage: 1, pageCount: 1, totalCount: 1
        });
        expect(response.body.data).toEqual([
            expect.objectContaining({ _id: item.id, id: item.id, name: "Travel Camera" })
        ]);
    });

    test("Should summarize spending by currency, including zero prices and excluding other users", async () => {
        const mongoose = require("mongoose");
        const defaults = { categoryId: category._id, brandId: brand._id, createdBy: global.__USERID__, currency: "USD" };
        const expensive = await Item.create({ ...defaults, name: "Premium Camera", price: 200 });
        await Item.create([
            { ...defaults, name: "Free Accessory", price: 0 },
            { ...defaults, name: "Euro Lens", currency: "EUR", price: 90 },
            { ...defaults, name: "Other Camera", price: 9000, createdBy: new mongoose.Types.ObjectId() }
        ]);

        const response = await request(app).get("/api/items/spending-insights")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual([
            { currency: "EUR", total: 90, average: 90, pricedItems: 1,
                highestItem: expect.objectContaining({ name: "Euro Lens", price: 90 }) },
            { currency: "USD", total: 200, average: 100, pricedItems: 2,
                highestItem: { id: expensive.id, name: "Premium Camera", price: 200 } }
        ]);
    });

    test("Should return no spending when prices are missing and require authentication", async () => {
        const response = await request(app).get("/api/items/spending-insights")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);
        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual([]);
        const anonymous = await request(app).get("/api/items/spending-insights");
        expect(anonymous.statusCode).toBe(401);
    });

    test("Should create a new item", async () => {
        const response = await request(app)
            .post("/api/items")
            .send({
                name: "Studio Camera",
                categoryId: category._id,
                brandId: brand._id,
                currency: "USD",
                description: "Studio & portraits"
            })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body).toMatchObject({
            name: "Studio Camera", categoryId: category.id, brandId: brand.id,
            currency: "USD", createdBy: global.__USERID__, description: "Studio &amp; portraits"
        });
        expect(await Item.findById(response.body._id).lean()).toMatchObject({
            name: "Studio Camera", description: "Studio &amp; portraits", currency: "USD"
        });
    });

    test("Should fetch an item", async () => {
        const response = await request(app)
            .get(`/api/items/${item._id}`)
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body).toMatchObject({
            _id: item.id, id: item.id, name: "Travel Camera", description: "Travel &amp; photography",
            brand: { _id: brand.id, name: "Acme" },
            category: { _id: category.id, id: category.id, name: "Cameras" }
        });
    });

    test("Should sanitize unsafe HTML in existing descriptions while preserving rich text", async () => {
        const description = '<p>Safe <strong>text</strong></p><img src=x onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">link</a>';
        const validator = require("validator");
        await Item.updateOne({ _id: item._id }, { description: validator.escape(description) });

        const response = await request(app).get(`/api/items/${item._id}`)
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(200);
        expect(response.body.description).toBe('<p>Safe <strong>text</strong></p><a>link</a>');
    });

    test("Should update an item", async () => {
        const response = await request(app)
            .put(`/api/items/${item._id}`)
            .send({
                name: "Updated Camera",
                categoryId: category._id,
                brandId: brand._id,
                currency: "EUR",
                price: 250,
                description: "Updated & improved"
            })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body).toMatchObject({
            _id: item.id, name: "Updated Camera", currency: "EUR", price: 250,
            description: "Updated &amp; improved"
        });
        expect(await Item.findById(item._id).lean()).toMatchObject({
            name: "Updated Camera", currency: "EUR", price: 250, description: "Updated &amp; improved"
        });
    });

    test("Should fetch yearly report", async () => {
        await Item.create([
            {
                name: "Second Camera",
                brandId: brand._id,
                categoryId: category._id,
                currency: "USD",
                createdBy: global.__USERID__,
                purchaseDate: new Date("2018-07-01T12:00:00Z")
            },
            {
                name: "Next Year Camera",
                brandId: brand._id,
                categoryId: category._id,
                currency: "USD",
                createdBy: global.__USERID__,
                purchaseDate: new Date("2019-06-15T12:00:00Z")
            },
            {
                name: "Older Camera",
                brandId: brand._id,
                categoryId: category._id,
                currency: "USD",
                createdBy: global.__USERID__,
                purchaseDate: new Date("2014-07-01T12:00:00Z")
            },
            {
                name: "Private Camera",
                brandId: brand._id,
                categoryId: category._id,
                currency: "USD",
                createdBy: "5ed192c5709670e3e9badb4d",
                purchaseDate: new Date("2018-07-01T12:00:00Z")
            }
        ]);

        const response = await request(app)
            .get("/api/items/item-count?start_year=2015&end_year=2019")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(response.body).toEqual({ "2018": 2, "2019": 1 });
    });

    test("Should return an empty yearly report when no items match", async () => {
        const response = await request(app)
            .get("/api/items/item-count?start_year=2020&end_year=2021")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({});
    });

    test("Should delete an item", async () => {
        const response = await request(app)
            .delete(`/api/items/${item._id}`)
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toEqual(200);
        expect(await Item.findById(item._id)).toBeNull();
    });

    test.each(["get", "put", "delete"])("Should return 404 for %s on a missing item", async method => {
        const response = await request(app)[method]("/api/items/5ed192c5709670e3e9badb4d")
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(404);
        expect(await Item.countDocuments()).toBe(1);
    });

    test.each(["put", "delete"])("Should prevent %s on another user's item", async method => {
        await Item.updateOne({ _id: item._id }, { createdBy: "5ed192c5709670e3e9badb4d" });

        const response = await request(app)[method](`/api/items/${item._id}`)
            .send({ name: "Unauthorized Change", categoryId: category.id, brandId: brand.id, currency: "EUR" })
            .set("Cookie", [`access_token=s:${signed_access_token}`]);

        expect(response.statusCode).toBe(404);
        expect(await Item.findById(item._id).lean()).toMatchObject({ name: "Travel Camera", currency: "USD" });
    });
});
