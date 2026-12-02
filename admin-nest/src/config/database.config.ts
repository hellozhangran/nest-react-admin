import { registerAs } from '@nestjs/config';
import { join } from 'path';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

/**
 * 判断主机地址是否为本地/容器内地址，用于自动推导是否默认启用 SSL
 */
function isLocalHost(host?: string): boolean {
  if (!host) return true;
  const normalized = host.trim().toLowerCase();
  return (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized === 'postgres' ||
    normalized === 'db'
  );
}

/**
 * 解析 PostgreSQL SSL 配置：
 * 1. 显式配置 DB_SSL=true/false 时以显式配置为准；
 * 2. 未显式配置时，若 DATABASE_URL 带 sslmode（非 disable）或指向远程托管主机（如 Supabase/Neon），自动开启 SSL。
 */
function resolveSslOption(env: NodeJS.ProcessEnv, databaseUrl?: string, fallbackHost?: string) {
  const explicitSsl = env.DB_SSL?.trim().toLowerCase();
  const rejectUnauthorized = env.DB_SSL_REJECT_UNAUTHORIZED?.trim().toLowerCase() === 'true';

  if (explicitSsl === 'false' || explicitSsl === '0') {
    return false;
  }
  if (explicitSsl === 'true' || explicitSsl === '1') {
    return { rejectUnauthorized };
  }

  if (databaseUrl) {
    try {
      const parsed = new URL(databaseUrl);
      const sslmode = parsed.searchParams.get('sslmode')?.toLowerCase();
      if (sslmode === 'disable') {
        return false;
      }
      if (sslmode || !isLocalHost(parsed.hostname)) {
        return { rejectUnauthorized };
      }
      return false;
    } catch {
      return false;
    }
  }

  return isLocalHost(fallbackHost) ? false : { rejectUnauthorized };
}

/**
 * 构建 PostgreSQL TypeORM 连接配置，供 NestJS 应用与 TypeORM CLI/Seed 共享复用
 */
export function buildDatabaseOptions(env: NodeJS.ProcessEnv = process.env): PostgresConnectionOptions {
  const databaseUrl = env.DATABASE_URL?.trim();
  const host = env.DB_HOST || 'localhost';
  const ssl = resolveSslOption(env, databaseUrl, host);

  const baseOptions: PostgresConnectionOptions = {
    type: 'postgres',
    entities: [join(__dirname, '/../modules/**/*.entity{.ts,.js}')],
    migrations: [join(__dirname, '/../database/migrations/*{.ts,.js}')],
    migrationsTableName: 'typeorm_migrations',
    // 默认关闭自动同步，改由正式 Migration 管理表结构；仅显式配置 DB_SYNCHRONIZE=true 时开启
    synchronize: env.DB_SYNCHRONIZE === 'true',
    logging: env.DB_LOGGING === 'true',
    ssl,
  };

  if (databaseUrl) {
    return {
      ...baseOptions,
      url: databaseUrl,
    };
  }

  return {
    ...baseOptions,
    host,
    port: parseInt(env.DB_PORT || '5432', 10),
    username: env.DB_USER || 'postgres',
    password: env.DB_PWD || '12345678',
    database: env.DB_DATABASE || 'admin_nest',
  };
}

/**
 * NestJS ConfigModule 数据库配置命名空间
 */
export default registerAs('database', (): PostgresConnectionOptions => buildDatabaseOptions(process.env));
