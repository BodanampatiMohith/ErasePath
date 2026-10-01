const mysql = require('mysql2/promise');
const { faker } = require('@faker-js/faker');
const crypto = require('node:crypto');
require('dotenv').config({ path: '../.env' });

faker.seed(42);

async function main() {
  const password = process.env.TARGET_PASSWORD;
  if (!password) throw new Error('TARGET_PASSWORD is required in the root .env file.');

  const db = await mysql.createConnection({
    host: process.env.TARGET_HOST ?? 'localhost',
    port: Number(process.env.TARGET_PORT ?? 3308),
    user: process.env.TARGET_USER ?? 'ep_target',
    password,
    database: process.env.TARGET_DATABASE ?? 'erasepath_demo',
  });

  try {
    for (let index = 1; index <= 200; index++) {
      const first = faker.person.firstName();
      const last = faker.person.lastName();
      const email = `${first}.${last}${index}@example.com`.toLowerCase();
      const phone = `+91${faker.string.numeric(10)}`;
      const [userResult] = await db.execute(
        'INSERT INTO users (external_id, full_name, email, phone, date_of_birth) VALUES (?,?,?,?,?)',
        [`USER_${1000 + index}`, `${first} ${last}`, email, phone, faker.date.birthdate({ min: 18, max: 70, mode: 'age' })],
      );
      const userId = userResult.insertId;

      await db.execute(
        'INSERT INTO addresses (user_id, line1, city, postal_code, country) VALUES (?,?,?,?,?)',
        [userId, faker.location.streetAddress(), faker.location.city(), faker.location.zipCode(), 'India'],
      );

      for (let session = 0; session < 2; session++) {
        await db.execute(
          'INSERT INTO sessions (user_id, token_hash, ip_address, user_agent) VALUES (?,?,?,?)',
          [userId, crypto.randomBytes(32).toString('hex'), faker.internet.ipv4(), faker.internet.userAgent().slice(0, 250)],
        );
      }

      const orderCount = faker.number.int({ min: 1, max: 3 });
      for (let orderIndex = 0; orderIndex < orderCount; orderIndex++) {
        const amount = faker.number.float({ min: 200, max: 9000, fractionDigits: 2 });
        const [orderResult] = await db.execute(
          'INSERT INTO orders (user_id, amount, status, shipping_phone) VALUES (?,?,?,?)',
          [userId, amount, 'DELIVERED', phone],
        );

        const itemCount = faker.number.int({ min: 1, max: 3 });
        for (let item = 0; item < itemCount; item++) {
          await db.execute(
            'INSERT INTO order_items (order_id, sku, qty, price) VALUES (?,?,?,?)',
            [orderResult.insertId, faker.string.alphanumeric(8).toUpperCase(), faker.number.int({ min: 1, max: 4 }), faker.number.float({ min: 50, max: 2000, fractionDigits: 2 })],
          );
        }

        await db.execute(
          'INSERT INTO payments (order_id, user_id, card_last4, amount) VALUES (?,?,?,?)',
          [orderResult.insertId, userId, faker.string.numeric(4), amount],
        );
        await db.execute(
          'INSERT INTO invoices (customer_id, invoice_number, billed_to_name, total) VALUES (?,?,?,?)',
          [userId, `INV-${index}-${orderIndex}`, `${first} ${last}`, amount],
        );
      }

      for (let event = 0; event < 3; event++) {
        await db.execute(
          'INSERT INTO analytics_events (user_id, event_type, ip_address) VALUES (?,?,?)',
          [userId, faker.helpers.arrayElement(['page_view', 'add_to_cart', 'checkout']), faker.internet.ipv4()],
        );
      }

      if (index % 3 === 0) {
        await db.execute(
          'INSERT INTO support_tickets (customer_email, subject, body) VALUES (?,?,?)',
          [email, faker.lorem.sentence(), `Hi, this is ${first}. ${faker.lorem.paragraph()}`],
        );
      }
    }

    const [[{ count }]] = await db.query('SELECT COUNT(*) AS count FROM users');
    console.log(`Seeded ${count} synthetic users.`);
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});