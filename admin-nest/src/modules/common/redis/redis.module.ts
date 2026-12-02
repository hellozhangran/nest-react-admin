import { DynamicModule, Global, Logger, Module, ModuleMetadata } from '@nestjs/common';
import Redis, { RedisOptions } from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';
import { RedisService } from './redis.service';

export interface RedisModuleAsyncOptions extends Pick<ModuleMetadata, 'imports'> {
  inject?: any[];
  useFactory: (...args: any[]) => Promise<RedisOptions> | RedisOptions;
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
  static forRoot(options: RedisOptions, isGlobal = true): DynamicModule {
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
   * 创建并绑定基础日志监听的 ioredis 客户端
   */
  private static createClient(options: RedisOptions): Redis {
    const client = new Redis(options);
    client.on('ready', () => {
      RedisModule.logger.log('Redis client ready');
    });
    client.on('error', (err) => {
      RedisModule.logger.error(`Redis client error: ${err.message}`);
    });
    return client;
  }
}
