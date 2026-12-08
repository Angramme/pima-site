// Prisma 8: the contract is read from the existing Prisma 6 schema, so schema.prisma stays
// the one description of the data. `pnpm prisma contract emit` regenerates src/lib/contract/
import { defineConfig as ormConfig, prisma6Schema } from '@prisma/orm-mongo/config';
import { definePrismaConfig } from 'prisma/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: prisma6Schema('prisma/schema.prisma'),
    output: './src/lib/contract',
    db: { connection: process.env['DATABASE_URL'] },
  }),
});
