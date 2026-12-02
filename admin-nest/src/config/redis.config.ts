import { registerAs } from '@nestjs/config';
import type { RedisOptions } from 'ioredis';

export interface RedisModuleConfig {
  url?: string;
  options: RedisOptions;
}

/**
 * Redis 连接配置（原生 ioredis）：
 * 优先支持 REDIS_URL（兼容 Upstash 等云托管服务，rediss:// 或 REDIS_TLS=true 自动启用 TLS），
 * 未设置时回退到 REDIS_HOST / REDIS_PORT / REDIS_DB / REDIS_PWD。
 */
export default registerAs('redis', (): RedisModuleConfig => {
  const url = process.env.REDIS_URL?.trim();
  const password = process.env.REDIS_PWD?.trim();
  const explicitTls = process.env.REDIS_TLS?.trim().toLowerCase();
  const enableTls = explicitTls === 'true' || explicitTls === '1' || Boolean(url?.startsWith('rediss://'));

  if (url) {
    return {
      url,
      options: {
        // rediss:// 或显式开启 TLS 时注入 tls 配置，兼容托管 Redis
        ...(enableTls ? { tls: {} } : {}),
      },
    };
  }

  return {
    options: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      db: parseInt(process.env.REDIS_DB || '0', 10),
      // 仅在配置了非空密码时传递，避免无密码本地 Redis 触发 AUTH 报错
      ...(password ? { password } : {}),
      ...(enableTls ? { tls: {} } : {}),
    },
  };
});
