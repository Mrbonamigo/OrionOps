// apps/api/src/env.ts
import dotenv from 'dotenv';
import path from 'path';

// 1) apps/api/.env (bom quando roda "pnpm -C apps/api ...")
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// 2) repo root .env (bom quando roda via turbo/raiz)
dotenv.config({ path: path.resolve(__dirname, '../../..', '.env') });
