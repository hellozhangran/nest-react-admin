import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';

/**
 * Redis 常用操作封装服务
 */
@Injectable()
export class RedisService implements OnModuleDestroy {
  constructor(@Inject(REDIS_CLIENT) private readonly client: Redis) {}

  /**
   * 应用退出时优雅断开 Redis 连接
   */
  async onModuleDestroy() {
    if (this.client.status !== 'end') {
      await this.client.quit().catch(() => {
        this.client.disconnect();
      });
    }
  }

  /**
   * 获取底层 ioredis 客户端实例
   */
  getClient(): Redis {
    return this.client;
  }

  /**
   * 获取 Redis 服务器基本信息
   */
  async getInfo() {
    const rawInfo = await this.client.info();
    const lines = rawInfo.split('\r\n');
    const parsedInfo: Record<string, string> = {};
    lines.forEach((line) => {
      const [key, value] = line.split(':');
      if (key && value !== undefined) {
        parsedInfo[key.trim()] = value.trim();
      }
    });
    return parsedInfo;
  }

  /**
   * 分页查询列表缓存数据
   */
  async skipFind(data: { key: string; pageSize: number; pageNum: number }) {
    const rawInfo = await this.client.lrange(
      data.key,
      (data.pageNum - 1) * data.pageSize,
      data.pageNum * data.pageSize,
    );
    return rawInfo;
  }

  /**
   * 获取当前 DB 缓存 Key 数量
   */
  async getDbSize() {
    return await this.client.dbsize();
  }

  /**
   * 写入 JSON 序列化后的字符串缓存，可选毫秒级过期时间
   */
  async set(key: string, val: any, ttl?: number): Promise<'OK' | null> {
    const data = JSON.stringify(val);
    if (!ttl) return await this.client.set(key, data);
    return await this.client.set(key, data, 'PX', ttl);
  }

  /**
   * 读取缓存值并尝试反序列化 JSON
   */
  async get(key: string): Promise<any> {
    if (!key || key === '*') return null;
    const res = await this.client.get(key);
    if (!res) return null;
    try {
      return JSON.parse(res);
    } catch {
      return res;
    }
  }

  /**
   * 批量读取多个 key 的值
   */
  async mget(keys: string[]): Promise<any[]> {
    if (!keys || keys.length === 0) return [];
    const list = await this.client.mget(keys);
    return list.map((item) => (item ? JSON.parse(item) : null));
  }

  /**
   * 删除单个或多个缓存 key
   */
  async del(keys: string | string[]): Promise<number> {
    if (!keys || keys === '*') return 0;
    const keyList = typeof keys === 'string' ? [keys] : keys;
    if (keyList.length === 0) return 0;
    return await this.client.del(...keyList);
  }

  /**
   * 按模式获取匹配的 key 列表
   */
  async keys(key?: string) {
    if (!key) return [];
    return await this.client.keys(key);
  }

  /**
   * 设置 hash 下单个 field 的值
   */
  async hset(key: string, field: string, value: string): Promise<string | number | null> {
    if (!key || !field) return null;
    return await this.client.hset(key, field, value);
  }

  /**
   * 获取 hash 下单个 field 的值
   */
  async hget(key: string, field: string): Promise<number | string | null> {
    if (!key || !field) return 0;
    return await this.client.hget(key, field);
  }

  /**
   * 获取 hash 下所有 field 的值
   */
  async hvals(key: string): Promise<string[]> {
    if (!key) return [];
    return await this.client.hvals(key);
  }

  /**
   * 删除 hash 下一个或多个 field
   */
  async hdel(key: string, fields: string | string[]): Promise<string[] | number> {
    if (!key || fields.length === 0) return 0;
    const fieldList = typeof fields === 'string' ? [fields] : fields;
    return await this.client.hdel(key, ...fieldList);
  }

  /**
   * 删除 hash 下所有 field
   */
  async hdelAll(key: string): Promise<string[] | number> {
    if (!key) return 0;
    const fields = await this.client.hkeys(key);
    if (fields.length === 0) return 0;
    return await this.hdel(key, fields);
  }

  /**
   * 向列表头部写入一个或多个值
   */
  async lpush(key: string, ...val: string[]): Promise<number> {
    if (!key) return 0;
    return await this.client.lpush(key, ...val);
  }

  /**
   * 获取列表区间数据
   */
  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    if (!key) return [];
    return await this.client.lrange(key, start, stop);
  }

  /**
   * 删除当前 DB 全部缓存
   */
  async reset() {
    const keys = await this.client.keys('*');
    if (keys.length === 0) return 0;
    return this.client.del(...keys);
  }
}
