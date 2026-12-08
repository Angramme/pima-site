// Prisma 8 client. The contract is generated from prisma/schema.prisma: `pnpm prisma contract emit`.
import mongo from '@prisma/orm-mongo/runtime';
import { contractFromJson } from '@prisma/orm-mongo/static';
import type { Contract } from './contract/contract.d';
import contractJson from './contract/contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

// lazy: connects on the first query, so builds never open a connection
const db = mongo({ contract, url: process.env.DATABASE_URL });
export default db;
