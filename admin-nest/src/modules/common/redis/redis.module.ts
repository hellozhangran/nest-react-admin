import { DynamicModule, Global, Logger, Module, ModuleMetadata } from '@nestjs/common';
import Redis, { RedisOptions } from 'ioredis';
import type { RedisModuleConfig } from '@/config/redis.config';
import { REDIS_CLIENT } from './redis.constants';
import { RedisService } from './redis.service';

export type RedisModuleOptions = RedisOptions | RedisModuleConfig;

export interface RedisModuleAsyncOptions extends Pick<ModuleMetadata, 'imports'> {
  inject?: any[];
  useFactory: (...args: any[]) => Promise<RedisModuleOptions> | RedisModuleOptions;
}

/**
 * 判断传入配置是否为带 url 的 RedisModuleConfig 结构
 */
function isRedisModuleConfig(config: RedisModuleOptions): config is RedisModuleConfig {
  return typeof config === 'object' && config !== null && 'options' in config;
}

/**
 * 全局 Redis 模块，基于原生 ioredis 注入客户端实例
 */
@Global()
@Module({})
export class RedisModule {
  private static readonly logger = new Logger(RedisModule.name);

  /**
   * 同步注册 Redis 客户端
   */
  static forRoot(options: RedisModuleOptions, isGlobal = true): DynamicModule {
    return {
      global: isGlobal,
      module: RedisModule,
      providers: [
        {
          provide: REDIS_CLIENT,
          useFactory: () => RedisModule.createClient(options),
        },
        RedisService,
      ],
      exports: [REDIS_CLIENT, RedisService],
    };
  }

  /**
   * 异步注册 Redis 客户端（通常配合 ConfigService 使用）
   */
  static forRootAsync(options: RedisModuleAsyncOptions, isGlobal = true): DynamicModule {
    return {
      global: isGlobal,
      module: RedisModule,
      imports: options.imports || [],
      providers: [
        {
          provide: REDIS_CLIENT,
          inject: options.inject || [],
          useFactory: async (...args: any[]) => {
            const redisOptions = await options.useFactory(...args);
            return RedisModule.createClient(redisOptions);
          },
        },
        RedisService,
      ],
      exports: [REDIS_CLIENT, RedisService],
    };
  }

  /**
   * 创建并绑定基础日志监听的 ioredis 客户端，兼容 URL 与分散参数两种配置
   */
  private static createClient(config: RedisModuleOptions): Redis {
    const client = isRedisModuleConfig(config)
      ? config.url
        ? new Redis(config.url, config.options)
        : new Redis(config.options)
      : new Redis(config);

    client.on('ready', () => {
      RedisModule.logger.log('Redis client ready');
    });
    client.on('error', (err) => {
      RedisModule.logger.error(`Redis client error: ${err.message}`);
    });
    return client;
  }
}
