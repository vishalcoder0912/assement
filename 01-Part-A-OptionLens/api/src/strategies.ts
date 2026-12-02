import {Module,Controller,Get,Post,Delete,Body,Param,Req,UseGuards,Injectable,BadRequestException,NotFoundException} from '@nestjs/common';
import mongoose from 'mongoose';
import {Database,DatabaseModule,Results} from './database';
import {AuthModule,AuthGuard,AuthRequest} from './auth';
import {ChainModule,ChainService} from './chains';
import {StrategyDto,ScenarioDto} from './dto';
import {analyze,timeToExpiry,Leg,scenario} from './engine';
import {ExplainModule,ExplainService} from './explain';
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
  results(ownerId:string){return Results.find({ownerId}).select('_id name chainId createdAt').sort({createdAt:-1}).limit(100).lean();}
  async calculate(ownerId:string,dto:StrategyDto){const {c,legs}=await this.prepare(ownerId,dto);const r=Number(process.env.RISK_FREE_RATE??.065);const t=timeToExpiry(c.expiry!,c.snapshotTime!);const data=analyze(legs,c.lotSize!,c.spot!,t,r);return Results.create({ownerId,chainId:dto.chainId,name:dto.name,data});}
  async result(ownerId:string,id:string){if(!mongoose.isValidObjectId(id))throw new NotFoundException();const result=await Results.findOne({_id:id,ownerId}).lean();if(!result)throw new NotFoundException();return result;}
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
