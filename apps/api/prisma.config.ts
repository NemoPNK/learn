import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // `prisma generate` n'a pas besoin de la base : valeur vide tolérée.
    url: process.env.DATABASE_URL ?? '',
  },
});
