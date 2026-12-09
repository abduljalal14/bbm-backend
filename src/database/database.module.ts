import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BBM_ENTITIES } from './entities/index.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        const useSsl = config.get<string>('DB_SSL', 'false') === 'true';

        return {
          type: 'mysql' as const,
          ...(databaseUrl
            ? { url: databaseUrl }
            : {
                host: config.get<string>('DB_HOST', 'localhost'),
                port: config.get<number>('DB_PORT', 3306),
                username: config.get<string>('DB_USERNAME', 'bbm'),
                password: config.get<string>('DB_PASSWORD', 'bbm_secret'),
                database:
                  config.get<string>('DB_DATABASE') ||
                  config.get<string>('DB_NAME', 'bbm_db'),
              }),
          charset: 'utf8mb4',
          ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
          entities: BBM_ENTITIES,
          synchronize: config.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
          logging: config.get<string>('DB_LOGGING', 'false') === 'true',
        };
      },
    }),
  ],
})
export class DatabaseModule {}
