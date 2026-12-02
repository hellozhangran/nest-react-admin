import { registerAs } from '@nestjs/config';
import type { RedisOptions } from 'ioredis';

/**
 * Redis 连接配置（原生 ioredis）
 */
export default registerAs('redis', (): RedisOptions => {
  const password = process.env.REDIS_PWD?.trim();

  return {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    db: parseInt(process.env.REDIS_DB || '0', 10),
    // 仅在配置了非空密码时传递，避免无密码本地 Redis 触发 AUTH 报错
    ...(password ? { password } : {}),
  };
});
