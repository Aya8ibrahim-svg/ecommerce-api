const http = require('http');
const express = require('express');
const mongoose = require('mongoose');

const Product = require('../models/Product');
const Category = require('../models/Category');
const productRoutes = require('../routes/product.routes');
const errorHandler = require('../middleware/errorHandler');
const {
  buildBaseMatch,
  buildPriceMatch,
  escapeRegex,
} = require('../services/productSearch.service');

const TEST_DB_URI =
  process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/ecommerce_test';

describe('productSearch.service (unit)', () => {
  test('escapeRegex neutralises every regex metacharacter', () => {
    expect(escapeRegex('.*+?^${}()|[]\\')).toBe(
      '\\.\\*\\+\\?\\^\\$\\{\\}\\(\\)\\|\\[\\]\\\\'
    );
  });

  test('buildBaseMatch always restricts to active products', () => {
    expect(buildBaseMatch({})).toEqual({ isActive: true });
  });

  test('buildBaseMatch builds one regex per search word', () => {
    const match = buildBaseMatch({ q: 'wireless  keyboard' });
    expect(match.$and).toHaveLength(2);
    expect(match.$and[0].name.$regex).toBe('wireless');
  });

  test('buildBaseMatch supports tagsMatch any / all', () => {
    expect(buildBaseMatch({ tags: ['a', 'b'] }).tags).toEqual({
      $in: ['a', 'b'],
    });
    expect(buildBaseMatch({ tags: ['a', 'b'], tagsMatch: 'all' }).tags).toEqual(
      { $all: ['a', 'b'] }
    );
  });

  test('buildPriceMatch handles open-ended ranges and zero', () => {
    expect(buildPriceMatch({})).toBeNull();
    expect(buildPriceMatch({ minPrice: 10 })).toEqual({
      finalPrice: { $gte: 10 },
    });
    expect(buildPriceMatch({ minPrice: 0, maxPrice: 0 })).toEqual({
      finalPrice: { $gte: 0, $lte: 0 },
    });
  });
});



describe('GET /api/products/search (integration)', () => {
  let server;
  let baseUrl;
  let laptops;
  let accessories;

  const search = async (query = '') => {
    const res = await fetch(`${baseUrl}/api/products/search${query}`);
    return { status: res.status, body: await res.json() };
  };

  const names = (body) => body.data.map((p) => p.name);

  beforeAll(async () => {
    jest.spyOn(console, 'error').mockImplementation(() => { });

    await mongoose.connect(TEST_DB_URI);
    await Product.init();
    await Product.deleteMany({});

    const app = express();
    app.use(express.json());
    app.use('/api/products', productRoutes);
    app.use(errorHandler);

    await new Promise((resolve) => {
      server = http.createServer(app).listen(0, resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    const suffix = new mongoose.Types.ObjectId().toString();
    laptops = await Category.create({ name: `Laptops ${suffix}` });
    accessories = await Category.create({ name: `Accessories ${suffix}` });

    const description = 'A product description that is long enough to pass.';
    const base = Date.now() - 1_000_000;

    // Order here == creation order (createdAt strictly increasing).
    const seed = [
      { name: 'Apple MacBook Air', brand: 'Apple', category: laptops._id, price: 1200, tags: ['laptop', 'ultrabook'], sold: 50, ratingsAverage: 4.8 },
      { name: 'Dell XPS 13', brand: 'Dell', category: laptops._id, price: 1000, priceAfterDiscount: 800, tags: ['laptop', 'ultrabook', 'windows'], sold: 30, ratingsAverage: 4.5 },
      { name: 'Logitech Wireless Keyboard', brand: 'Logitech', category: accessories._id, price: 60, tags: ['wireless', 'keyboard'], sold: 200, ratingsAverage: 4.2 },
      { name: 'Gaming Keyboard RGB', brand: 'Razer', category: accessories._id, price: 150, priceAfterDiscount: 90, tags: ['gaming', 'keyboard', 'rgb'], sold: 120, ratingsAverage: 4.6 },
      { name: 'Wireless Gaming Mouse', brand: 'Razer', category: accessories._id, price: 80, tags: ['gaming', 'wireless', 'mouse'], sold: 90, ratingsAverage: 4.0 },
      { name: 'apple usb cable', brand: 'apple', category: accessories._id, price: 20, tags: ['cable'] },
      { name: 'Hidden Keyboard Product', brand: 'Ghost', category: accessories._id, price: 5, tags: ['keyboard'], isActive: false },
      { name: 'Mug [Special] 100% (v2)', brand: 'Mugco', category: accessories._id, price: 10, tags: ['mug'] },
      { name: 'كيبورد لاسلكي', brand: 'لوجيتك', category: accessories._id, price: 70, tags: ['wireless'] },
    ];

    for (let i = 0; i < seed.length; i += 1) {

      await Product.create({
        description,
        imageCover: 'https://example.com/img.jpg',
        stock: 10,
        createdAt: new Date(base + i * 1000),
        ...seed[i],
      });
    }
  }, 60000);

  afterAll(async () => {
    await Product.deleteMany({});
    await Category.deleteMany({ _id: { $in: [laptops._id, accessories._id] } });
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    jest.restoreAllMocks();
  });

  describe('basic behaviour', () => {
    test('is not captured by the /:id route', async () => {
      const { status, body } = await search();
      expect(status).toBe(200);
      expect(body.status).toBe('success');
    });

    test('returns only active products by default, newest first', async () => {
      const { body } = await search();
      expect(body.pagination.total).toBe(8);
      expect(names(body)).not.toContain('Hidden Keyboard Product');
      expect(body.data[0].name).toBe('كيبورد لاسلكي');
    });

    test('listing items expose finalPrice / inStock and hide heavy fields', async () => {
      const { body } = await search('?q=XPS');
      const [item] = body.data;
      expect(item.finalPrice).toBe(800);
      expect(item.inStock).toBe(true);
      expect(item.id).toBeDefined();
      expect(item.description).toBeUndefined();
      expect(item.images).toBeUndefined();
    });

    test('ignores unknown and operator-style params', async () => {
      const { status, body } = await search('?utm_source=x&brand[$ne]=zzz');
      expect(status).toBe(200);
      expect(body.pagination.total).toBe(8);
    });
  });

  describe('search by name', () => {
    test('is case-insensitive and matches partial words', async () => {
      const { body } = await search('?q=KEYB');
      expect(names(body).sort()).toEqual(
        ['Gaming Keyboard RGB', 'Logitech Wireless Keyboard'].sort()
      );
    });

    test('multi-word search matches in any order', async () => {
      const a = await search('?q=wireless%20keyboard');
      const b = await search('?q=keyboard%20wireless');
      expect(names(a.body)).toEqual(['Logitech Wireless Keyboard']);
      expect(names(b.body)).toEqual(['Logitech Wireless Keyboard']);
    });

    test('supports Arabic', async () => {
      const { body } = await search(`?q=${encodeURIComponent('كيبورد')}`);
      expect(names(body)).toEqual(['كيبورد لاسلكي']);
    });

    test('treats regex characters literally', async () => {
      const literal = await search(`?q=${encodeURIComponent('[Special]')}`);
      expect(names(literal.body)).toEqual(['Mug [Special] 100% (v2)']);

      const wildcard = await search(`?q=${encodeURIComponent('.*')}`);
      expect(wildcard.status).toBe(200);
      expect(wildcard.body.pagination.total).toBe(0);
    });

    test('empty q behaves like no search', async () => {
      const { body } = await search('?q=');
      expect(body.pagination.total).toBe(8);
    });
  });

  describe('filters', () => {
    test('by category (single and multiple)', async () => {
      const one = await search(`?category=${laptops._id}`);
      expect(one.body.pagination.total).toBe(2);

      const both = await search(`?category=${laptops._id},${accessories._id}`);
      expect(both.body.pagination.total).toBe(8);
    });

    test('by brand is case-insensitive but exact', async () => {
      const apple = await search('?brand=apple');
      expect(names(apple.body).sort()).toEqual(
        ['Apple MacBook Air', 'apple usb cable'].sort()
      );

      const partial = await search('?brand=app');
      expect(partial.body.pagination.total).toBe(0);

      const multi = await search('?brand=Apple,Dell');
      expect(multi.body.pagination.total).toBe(3);

      const repeated = await search('?brand=Dell&brand=Logitech');
      expect(repeated.body.pagination.total).toBe(2);
    });

    test('by tags: any (default), all, and case-insensitive input', async () => {
      const gaming = await search('?tags=GAMING');
      expect(gaming.body.pagination.total).toBe(2);

      const any = await search('?tags=gaming,wireless');
      expect(any.body.pagination.total).toBe(4);

      const all = await search('?tags=gaming,wireless&tagsMatch=all');
      expect(names(all.body)).toEqual(['Wireless Gaming Mouse']);
    });

    test('by price range uses the discounted price when there is one', async () => {
      // Dell: price 1000 but sells for 800 -> must be inside 700..900.
      const mid = await search('?minPrice=700&maxPrice=900');
      expect(names(mid.body)).toEqual(['Dell XPS 13']);

      const min = await search('?minPrice=100');
      expect(names(min.body).sort()).toEqual(
        ['Apple MacBook Air', 'Dell XPS 13'].sort()
      );

      const max = await search('?maxPrice=80');
      expect(max.body.pagination.total).toBe(5);
    });

    test('filters combine (AND)', async () => {
      const { body } = await search(
        `?category=${accessories._id}&brand=Razer&tags=gaming&maxPrice=95&q=keyboard`
      );
      expect(names(body)).toEqual(['Gaming Keyboard RGB']);
    });
  });

  describe('sorting', () => {
    test('price asc / desc (on final price)', async () => {
      const asc = await search('?sort=price');
      expect(asc.body.data.map((p) => p.finalPrice)).toEqual(
        [10, 20, 60, 70, 80, 90, 800, 1200]
      );

      const desc = await search('?sort=-price');
      expect(desc.body.data.map((p) => p.finalPrice)).toEqual(
        [1200, 800, 90, 80, 70, 60, 20, 10]
      );
    });

    test('by popularity and rating', async () => {
      const sold = await search('?sort=-sold&limit=5');
      expect(names(sold.body)).toEqual([
        'Logitech Wireless Keyboard',
        'Gaming Keyboard RGB',
        'Wireless Gaming Mouse',
        'Apple MacBook Air',
        'Dell XPS 13',
      ]);

      const rated = await search('?sort=-ratingsAverage&limit=3');
      expect(names(rated.body)).toEqual([
        'Apple MacBook Air',
        'Gaming Keyboard RGB',
        'Dell XPS 13',
      ]);
    });

    test('by name ignores letter case', async () => {
      const { body } = await search('?sort=name&limit=3');
      expect(names(body)).toEqual([
        'Apple MacBook Air',
        'apple usb cable',
        'Dell XPS 13',
      ]);
    });

    test('rejects fields outside the whitelist', async () => {
      const { status, body } = await search('?sort=stock');
      expect(status).toBe(400);
      expect(body.message).toMatch(/sort/);
    });
  });

  describe('pagination', () => {
    test('returns correct meta and slices', async () => {
      const p1 = await search('?limit=3&page=1');
      expect(p1.body.data).toHaveLength(3);
      expect(p1.body.pagination).toEqual({
        total: 8,
        page: 1,
        limit: 3,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: false,
      });

      const p3 = await search('?limit=3&page=3');
      expect(p3.body.data).toHaveLength(2);
      expect(p3.body.pagination.hasNextPage).toBe(false);
      expect(p3.body.pagination.hasPrevPage).toBe(true);
    });

    test('pages never overlap, even when sort values tie', async () => {
      const seen = [];
      for (const page of [1, 2, 3, 4]) {

        const { body } = await search(`?sort=-sold&limit=2&page=${page}`);
        seen.push(...names(body));
      }
      expect(seen).toHaveLength(8);
      expect(new Set(seen).size).toBe(8);
    });

    test('a page past the end is empty, not an error', async () => {
      const { status, body } = await search('?page=99');
      expect(status).toBe(200);
      expect(body.data).toEqual([]);
      expect(body.pagination.total).toBe(8);
    });

    test('uses defaults (page 1, limit 12) and caps limit at 50', async () => {
      const { body } = await search();
      expect(body.pagination.page).toBe(1);
      expect(body.pagination.limit).toBe(12);

      const tooBig = await search('?limit=1000');
      expect(tooBig.status).toBe(400);
    });
  });

  describe('validation errors (400)', () => {
    test.each([
      ['invalid category id', '?category=abc'],
      ['negative price', '?minPrice=-5'],
      ['max below min', '?minPrice=500&maxPrice=100'],
      ['page 0', '?page=0'],
      ['non numeric limit', '?limit=abc'],
      ['bad tagsMatch', '?tags=a&tagsMatch=some'],
    ])('%s', async (_label, query) => {
      const { status, body } = await search(query);
      expect(status).toBe(400);
      expect(body.status).toBe('fail');
      expect(typeof body.message).toBe('string');
    });
  });
});
