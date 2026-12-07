import {BadRequestException,Controller,Get,Post,Body,Param,Req,UseGuards,Module,NotFoundException,Injectable} from '@nestjs/common';
import {Prisma} from '@prisma/client';
import {parse} from 'csv-parse/sync';
import {AuthGuard,AuthModule,AuthRequest} from './auth';
import {Database,DatabaseModule} from './database';
import {UploadDto} from './dto';
import {timeToExpiry,Kind} from './engine';
export type OptionRow={symbol:string;expiry:string;strike:number;type:Kind;ltp:number;bid:number;ask:number;oi:number};
const headers=['symbol','expiry','strike','type','ltp','bid','ask','oi'];
export function validateChain(dto:UploadDto):OptionRow[]{
  let records:string[][];
  try{records=parse(dto.csv,{bom:true,skip_empty_lines:false,trim:true,relax_column_count:true});}catch(e){throw new BadRequestException('CSV parsing error: '+(e as Error).message);}
  if(!records.length||records[0].join(',')!==headers.join(','))throw new BadRequestException('Row 1: expected '+headers.join(','));
  const seen=new Set<string>(),rows:OptionRow[]=[];
  for(let i=1;i<records.length;i++){const a=records[i];if(a.length===1&&a[0]===''&&i===records.length-1)continue;
    const fail=(m:string):never=>{throw new BadRequestException('Row '+(i+1)+': '+m);};
    if(a.length!==8||a.some(x=>x===''))fail('Expected eight nonempty fields');
    const [symbol,expiry,strike,type,ltp,bid,ask,oi]=a;
    const numbers=[strike,ltp,bid,ask,oi].map(Number);
    if(numbers.some(x=>!Number.isFinite(x)||x<0||x>1000000000)||numbers[0]<=0||!Number.isInteger(numbers[4]))fail('Invalid numeric field');
    if(numbers[2]>numbers[3])fail('Bid exceeds ask');
    if(type!=='CE'&&type!=='PE')fail('Type must be CE or PE');
    try{timeToExpiry(expiry,dto.snapshotTime);}catch(e){fail((e as Error).message);}
    if(rows.length&&(rows[0].symbol!==symbol||rows[0].expiry!==expiry))fail('Only one symbol and expiry per snapshot');
    const key=numbers[0]+':'+type;if(seen.has(key))fail('Duplicate strike and type');seen.add(key);
    rows.push({symbol,expiry,strike:numbers[0],type:type as Kind,ltp:numbers[1],bid:numbers[2],ask:numbers[3],oi:numbers[4]});
  }
  if(!rows.length)throw new BadRequestException('CSV has no data');if(rows.length>10000)throw new BadRequestException('Maximum 10000 contracts per snapshot');return rows;
}
type ChainRecord={id:string;_id:string;ownerId:string;symbol:string;expiry:string;spot:number;lotSize:number;snapshotTime:string;options:OptionRow[];createdAt:Date};
@Injectable() export class ChainService{
  constructor(private db:Database){}
  async upload(ownerId:string,dto:UploadDto):Promise<ChainRecord>{const options=validateChain(dto);const chain=await this.db.chain.create({data:{ownerId,spot:dto.spot,lotSize:dto.lotSize,snapshotTime:dto.snapshotTime,symbol:options[0].symbol,expiry:options[0].expiry,options:options as unknown as Prisma.InputJsonValue}});return {...chain,_id:chain.id,options};}
  async find(ownerId:string,id:string):Promise<ChainRecord>{const chain=await this.db.chain.findFirst({where:{id,ownerId}});if(!chain)throw new NotFoundException('Chain not found');return {...chain,_id:chain.id,options:chain.options as unknown as OptionRow[]};}
  async list(ownerId:string){const rows=await this.db.chain.findMany({where:{ownerId},select:{id:true,symbol:true,expiry:true,spot:true,lotSize:true,snapshotTime:true,createdAt:true},orderBy:{createdAt:'desc'},take:100});return rows.map(r=>({...r,_id:r.id}));}
}
@Controller('chains') @UseGuards(AuthGuard) export class ChainController{
  constructor(private service:ChainService){}
  @Post('upload') upload(@Req() req:AuthRequest,@Body() dto:UploadDto){return this.service.upload(req.userId,dto);}
  @Get() list(@Req() req:AuthRequest){return this.service.list(req.userId);}
  @Get(':id') find(@Req() req:AuthRequest,@Param('id') id:string){return this.service.find(req.userId,id);}
}
@Module({imports:[AuthModule,DatabaseModule],controllers:[ChainController],providers:[ChainService],exports:[ChainService]}) export class ChainModule{}
