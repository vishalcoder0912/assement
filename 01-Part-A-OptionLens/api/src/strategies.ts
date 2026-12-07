import {Module,Controller,Get,Post,Delete,Body,Param,Req,UseGuards,Injectable,BadRequestException,NotFoundException} from '@nestjs/common';
import {Prisma} from '@prisma/client';
import {Database,DatabaseModule} from './database';
import {AuthModule,AuthGuard,AuthRequest} from './auth';
import {ChainModule,ChainService} from './chains';
import {StrategyDto,ScenarioDto} from './dto';
import {analyze,timeToExpiry,Leg,scenario} from './engine';
import {ExplainModule,ExplainService} from './explain';
type Analysis=ReturnType<typeof analyze>;
type ResultRecord={id:string;_id:string;ownerId:string;chainId:string;strategyId:string|null;name:string;data:Analysis;createdAt:Date};
@Injectable() export class StrategyService{
  constructor(private db:Database,private chains:ChainService,private explainService:ExplainService){}
  async prepare(ownerId:string,dto:StrategyDto){
    const c=await this.chains.find(ownerId,dto.chainId);
    const legs:Leg[]=dto.legs.map(l=>{const option=c.options.find(o=>o.strike===l.strike&&o.type===l.type);if(!option||typeof option.ltp!=='number'||!Number.isFinite(option.ltp))throw new BadRequestException('Leg missing from chain');return {...l,premium:option.ltp};});
    return {c,legs};
  }
  async save(ownerId:string,dto:StrategyDto){const {legs}=await this.prepare(ownerId,dto);return this.db.strategy.create({data:{ownerId,name:dto.name,chainId:dto.chainId,legs:{create:legs}},include:{legs:true}});}
  list(ownerId:string){return this.db.strategy.findMany({where:{ownerId},include:{legs:true},orderBy:{createdAt:'desc'},take:100});}
  async remove(ownerId:string,id:string){const result=await this.db.strategy.deleteMany({where:{id,ownerId}});if(!result.count)throw new NotFoundException('Strategy not found');return {deleted:true};}
  async results(ownerId:string){const rows=await this.db.result.findMany({where:{ownerId},select:{id:true,name:true,chainId:true,createdAt:true},orderBy:{createdAt:'desc'},take:100});return rows.map(r=>({...r,_id:r.id}));}
  async calculate(ownerId:string,dto:StrategyDto):Promise<ResultRecord>{const {c,legs}=await this.prepare(ownerId,dto);const r=Number(process.env.RISK_FREE_RATE??.065);const t=timeToExpiry(c.expiry,c.snapshotTime);const data=analyze(legs,c.lotSize,c.spot,t,r);const result=await this.db.result.create({data:{ownerId,chainId:dto.chainId,name:dto.name,data:data as unknown as Prisma.InputJsonValue}});return {...result,_id:result.id,data};}
  async result(ownerId:string,id:string):Promise<ResultRecord>{const result=await this.db.result.findFirst({where:{id,ownerId}});if(!result)throw new NotFoundException();return {...result,_id:result.id,data:result.data as unknown as Analysis};}
  async scenario(ownerId:string,id:string,dto:ScenarioDto){const r=await this.result(ownerId,id);return {curve:scenario(r.data,dto.daysForward,dto.ivPoints)};}
  async explain(ownerId:string,id:string){return this.explainService.explain((await this.result(ownerId,id)).data);}
}
@Controller() @UseGuards(AuthGuard) export class StrategyController{
  constructor(private s:StrategyService){}
  @Get('strategies') list(@Req() req:AuthRequest){return this.s.list(req.userId);}
  @Delete('strategies/:id') remove(@Req() req:AuthRequest,@Param('id') id:string){return this.s.remove(req.userId,id);}
  @Get('results') results(@Req() req:AuthRequest){return this.s.results(req.userId);}
  @Post('strategies') save(@Req() req:AuthRequest,@Body() dto:StrategyDto){return this.s.save(req.userId,dto);}
  @Post('strategies/analyze') analyze(@Req() req:AuthRequest,@Body() dto:StrategyDto){return this.s.calculate(req.userId,dto);}
  @Get('results/:id') result(@Req() req:AuthRequest,@Param('id') id:string){return this.s.result(req.userId,id);}
  @Post('results/:id/scenario') scenario(@Req() req:AuthRequest,@Param('id') id:string,@Body() dto:ScenarioDto){return this.s.scenario(req.userId,id,dto);}
  @Post('results/:id/explain') explain(@Req() req:AuthRequest,@Param('id') id:string){return this.s.explain(req.userId,id);}
}
@Module({imports:[AuthModule,ChainModule,DatabaseModule,ExplainModule],controllers:[StrategyController],providers:[StrategyService]}) export class StrategyModule{}
