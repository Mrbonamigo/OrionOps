import { prisma } from '@orionops/db';

async function main() {
  await prisma.apiKey.findMany();
}

main();
