import { prisma } from '@orionops/db';

async function sanity() {
  // se isso compilar, o tipo está certo
  await prisma.apiKey.findMany();
}

void sanity();
