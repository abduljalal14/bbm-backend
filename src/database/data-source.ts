import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { BBM_ENTITIES } from './entities/index.js';

const databaseUrl = process.env.DATABASE_URL;
const useSsl = process.env.DB_SSL === 'true';

/**
 * TypeORM CLI DataSource for MySQL migrations:
 *   npx typeorm migration:generate -d dist/database/data-source.js src/database/migrations/Init
 *   npx typeorm migration:run -d dist/database/data-source.js
 */
export const AppDataSource = new DataSource({
  type: 'mysql',
  ...(databaseUrl
    ? { url: databaseUrl }
    : {
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 3306),
        username: process.env.DB_USERNAME ?? 'bbm',
        password: process.env.DB_PASSWORD ?? 'bbm_secret',
        database: process.env.DB_DATABASE ?? process.env.DB_NAME ?? 'bbm_db',
      }),
  charset: 'utf8mb4',
  ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  entities: BBM_ENTITIES,
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false,
});
