import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../src/app.module'
import { PrismaService } from '../prisma/prisma.service'
import * as request from 'supertest'

describe('Catalog discovery routes', () => {
  let app: INestApplication
  const prisma = {
    discoveryListing: { findMany: jest.fn().mockResolvedValue([]) },
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile()
    app = module.createNestApplication()
    await app.init()
  })

  afterAll(async () => {
    await app?.close()
  })

  it('reads only published listings on the public route', async () => {
    await request(app.getHttpServer())
      .get('/discovery/published')
      .expect(200, [])
    expect(prisma.discoveryListing.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { publishedAt: { not: null } },
        take: 8,
      }),
    )
  })

  it('rejects anonymous review, publishing and schedule requests', async () => {
    await request(app.getHttpServer()).get('/discovery/review').expect(401)
    await request(app.getHttpServer())
      .patch('/discovery/review/1')
      .send({ revision: 1, action: 'publish' })
      .expect(401)
    await request(app.getHttpServer()).post('/discovery/scan').expect(401)
  })
})
