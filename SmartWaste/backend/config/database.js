import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
dotenv.config();

console.log("[DB] Connecting to host:", process.env.DB_HOST);

const sequelize = new Sequelize(
  process.env.DB_NAME || 'neondb',
  process.env.DB_USER || 'neondb_owner',
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    dialect: 'postgres',
    port: parseInt(process.env.DB_PORT) || 5432,
    logging: false,
    pool: {
      max: 5,
      min: 0,
      acquire: 20000,  // 20s — enough for Neon cold start (can take 8-10s)
      idle: 10000,
    },
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
      connectTimeout: 20000, // 20s TCP timeout
    },
  },
);

export default sequelize;