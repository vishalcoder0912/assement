import {Injectable,OnModuleInit,OnModuleDestroy,Module} from '@nestjs/common';
import {PrismaClient} from '@prisma/client';
import mongoose,{Schema} from 'mongoose';
@Injectable()
export class Database extends PrismaClient implements OnModuleInit,OnModuleDestroy {
  async onModuleInit(){await this.$connect();await mongoose.connect(process.env.MONGO_URL!);}
  async onModuleDestroy(){await mongoose.disconnect();await this.$disconnect();}
}
const optionSchema=new Schema({symbol:String,expiry:String,strike:Number,type:String,ltp:Number,bid:Number,ask:Number,oi:Number},{_id:false});
export const Chains=mongoose.model('Chain',new Schema({ownerId:{type:String,required:true,index:true},symbol:String,expiry:String,spot:Number,lotSize:Number,snapshotTime:String,options:[optionSchema]},{timestamps:true}));
export const Results=mongoose.model('Result',new Schema({ownerId:{type:String,required:true,index:true},chainId:String,strategyId:String,name:String,data:{type:Schema.Types.Mixed,required:true}},{timestamps:true}));
@Module({providers:[Database],exports:[Database]}) export class DatabaseModule {}
