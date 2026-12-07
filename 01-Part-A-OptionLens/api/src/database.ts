import {Injectable,OnModuleInit,OnModuleDestroy,Module} from '@nestjs/common';
import {PrismaClient} from '@prisma/client';
@Injectable()
export class Database extends PrismaClient implements OnModuleInit,OnModuleDestroy {
  async onModuleInit(){await this.$connect();}
  async onModuleDestroy(){await this.$disconnect();}
}
@Module({providers:[Database],exports:[Database]}) export class DatabaseModule {}
