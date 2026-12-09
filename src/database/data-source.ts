import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { BBM_ENTITIES } from './entities/index.js';

/**
 * TypeORM CLI DataSource for running/generating production SQL migrations:
 *   npx typeorm migration:generate -d dist/database/data-source.js src/database/migrations/Init
 *   npx typeorm migration:run -d dist/database/data-source.js
 */
export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? 'bbm',
  password: process.env.DB_PASSWORD ?? 'bbm_secret',
  database: process.env.DB_NAME ?? 'bbm_db',
  entities: BBM_ENTITIES,
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false,
});
