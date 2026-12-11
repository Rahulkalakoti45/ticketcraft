import 'dotenv/config';

// Point every test at the test database, never the dev one.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-secret';
process.env.BCRYPT_ROUNDS = '4';
