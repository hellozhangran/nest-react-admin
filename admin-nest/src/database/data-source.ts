import * as dotenv from 'dotenv';
import { resolve } from 'path';
import { DataSource } from 'typeorm';
import { buildDatabaseOptions } from '../config/database.config';

// 按运行环境加载对应的 env 文件，确保 TypeORM CLI 与 Seed 与应用使用同一套配置
const envFile = process.env.NODE_ENV === 'production' ? '.env.prod' : '.env';
dotenv.config({ path: resolve(process.cwd(), envFile) });

/**
 * TypeORM CLI 与 Seed 复用的独立 DataSource 实例
 */
const AppDataSource = new DataSource(buildDatabaseOptions(process.env));

export default AppDataSource;
