import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Headers,
  HttpCode,
  Param,
  Patch,
  Post,
  UnauthorizedException,
} from '@nestjs/common'
import { timingSafeEqual } from 'node:crypto'
import { PrismaService } from '../../../prisma/prisma.service'
import { AuthService } from '../auth/auth.service'
import { DiscoveryService } from './discovery.service'

@Controller('discovery')
export class DiscoveryController {
  constructor(
    private readonly service: DiscoveryService,
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  private async admin(header?: string) {
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException()
    const claims = await this.auth.verifyToken(header.slice(7))
    if (typeof claims?.userId !== 'string') throw new UnauthorizedException()
    const user = await this.prisma.user.findUnique({
      where: { user_id: claims.userId },
      select: { role: true },
    })
    if (user?.role !== 'ADMIN') throw new ForbiddenException()
    return claims.userId as string
  }

  @Get('published')
  published() {
    return this.service.published()
  }

  @Get('review')
  @Header('Cache-Control', 'private, no-store')
  async queue(@Headers('authorization') header?: string) {
    await this.admin(header)
    return this.service.queue()
  }

  @Patch('review/:id')
  @HttpCode(204)
  async review(
    @Param('id') id: string,
    @Body() body: { revision?: number; action?: string },
    @Headers('authorization') header?: string,
  ) {
    const admin = await this.admin(header)
    const { revision, action } = body ?? {}
    if (
      !Number.isInteger(revision) ||
      revision < 1 ||
      (action !== 'publish' && action !== 'ignore' && action !== 'unpublish')
    ) {
      throw new BadRequestException('Enter a valid revision and action')
    }
    await this.service.review(id, revision, action, admin)
  }

  @Post('scan')
  @HttpCode(200)
  scan(@Headers('authorization') header?: string) {
    const secret = process.env.CATALOG_SCAN_SECRET
    const supplied = Buffer.from(header ?? '')
    const expected = Buffer.from(`Bearer ${secret ?? ''}`)
    if (
      !secret ||
      secret.length < 32 ||
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    ) {
      throw new UnauthorizedException()
    }
    return this.service.scan()
  }
}
