import { plainToInstance } from 'class-transformer';
import {
  IsBooleanString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';

enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

class EnvironmentVariables {
  @IsOptional()
  @IsEnum(Environment)
  NODE_ENV?: Environment = Environment.Development;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT?: number = 3000;

  @IsOptional()
  @IsString()
  CORS_ORIGIN?: string = '*';

  @IsOptional()
  @IsString()
  DATABASE_URL?: string;

  @IsOptional()
  @IsString()
  DB_HOST?: string = 'localhost';

  @IsOptional()
  @IsInt()
  DB_PORT?: number = 3306;

  @IsOptional()
  @IsString()
  DB_USERNAME?: string = 'bbm';

  @IsOptional()
  @IsString()
  DB_PASSWORD?: string = 'bbm_secret';

  @IsOptional()
  @IsString()
  DB_DATABASE?: string;

  @IsOptional()
  @IsString()
  DB_NAME?: string = 'bbm_db';

  @IsOptional()
  @IsBooleanString()
  DB_SSL?: string = 'false';

  @IsOptional()
  @IsBooleanString()
  DB_SYNCHRONIZE?: string = 'true';

  @IsOptional()
  @IsBooleanString()
  REDIS_ENABLED?: string = 'false';

  @IsOptional()
  @IsString()
  REDIS_HOST?: string = 'localhost';

  @IsOptional()
  @IsInt()
  REDIS_PORT?: number = 6379;

  @IsOptional()
  @IsString()
  JWT_SECRET?: string = 'dev-jwt-secret-change-in-production';

  @IsOptional()
  @IsString()
  JWT_REFRESH_SECRET?: string = 'dev-jwt-refresh-secret-change-in-production';
}

export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration: ${errors.toString()}`);
  }
  return validated;
}
