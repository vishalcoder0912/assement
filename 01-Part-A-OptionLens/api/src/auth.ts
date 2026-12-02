import {Module,Injectable,Controller,Post,Body,UseGuards,Get,Req,CanActivate,ExecutionContext,UnauthorizedException,ConflictException} from '@nestjs/common';
import {Throttle} from '@nestjs/throttler';
import {JwtModule,JwtService} from '@nestjs/jwt';
import {Database,DatabaseModule} from './database';
import {Credentials} from './dto';
import * as bcrypt from 'bcryptjs';
import {Request} from 'express';
export type AuthRequest=Request & {userId:string};
@Injectable() export class AuthGuard implements CanActivate {
  constructor(private jwt:JwtService){}
  async canActivate(ctx:ExecutionContext){const req=ctx.switchToHttp().getRequest<AuthRequest>();const token=req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];if(!token)throw new UnauthorizedException();try{const payload=await this.jwt.verifyAsync<{sub:string}>(token,{algorithms:['HS256']});if(typeof payload.sub!=='string'||!payload.sub)throw Error();req.userId=payload.sub;return true;}catch{throw new UnauthorizedException('Invalid or expired token');}}
}
@Injectable() export class AuthService {
  constructor(private db:Database,private jwt:JwtService){}
  private async token(id:string,email:string){return {token:await this.jwt.signAsync({sub:id}),email};}
  async register(dto:Credentials){const email=dto.email.toLowerCase().trim();if(Buffer.byteLength(dto.password)>72)throw new UnauthorizedException('Password exceeds 72 bytes');try{const u=await this.db.user.create({data:{email,passwordHash:await bcrypt.hash(dto.password,12)}});return this.token(u.id,u.email);}catch(e){if((e as {code?:string}).code==='P2002')throw new ConflictException('Email already registered');throw e;}}
  async login(dto:Credentials){if(Buffer.byteLength(dto.password)>72)throw new UnauthorizedException('Invalid credentials');const u=await this.db.user.findUnique({where:{email:dto.email.toLowerCase().trim()}});if(!u||!(await bcrypt.compare(dto.password,u.passwordHash)))throw new UnauthorizedException('Invalid credentials');return this.token(u.id,u.email);}
}
@Controller('auth') export class AuthController {
  constructor(private auth:AuthService){}
  @Throttle({default:{limit:10,ttl:60000}}) @Post('register') register(@Body() dto:Credentials){return this.auth.register(dto);}
  @Throttle({default:{limit:10,ttl:60000}}) @Post('login') login(@Body() dto:Credentials){return this.auth.login(dto);}
  @Get('me') @UseGuards(AuthGuard) me(@Req() req:AuthRequest){return {id:req.userId};}
}
@Module({imports:[DatabaseModule,JwtModule.registerAsync({useFactory:()=>({secret:process.env.JWT_SECRET,signOptions:{expiresIn:'2h'}})})],controllers:[AuthController],providers:[AuthService,AuthGuard],exports:[AuthGuard,JwtModule]}) export class AuthModule{}
