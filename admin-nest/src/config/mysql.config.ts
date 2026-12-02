import { registerAs } from '@nestjs/config';

/**
 * MySQL 数据库配置
 */
export default registerAs('mysql', () => ({
  type: 'mysql' as const,
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PWD || 'root',
  database: process.env.DB_DATABASE || 'test',
  entities: [__dirname + '/../modules/**/*.entity{.ts,.js}'],
  synchronize: process.env.NODE_ENV !== 'production',
  timezone: '+08:00',
  logging: false, // process.env.NODE_ENV !== 'production',
  // mysql2 >= 3.26 对非 TLS 的 caching_sha2_password 默认禁用公钥拉取，本地开发需显式开启
  extra: {
    allowPublicKeyRetrieval: true,
  },
}));
