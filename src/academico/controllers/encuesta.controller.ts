import { Controller, Get, Post, Body, Query, Param, UseGuards, Req } from '@nestjs/common';
import { EncuestaService } from '../services/encuesta.service';
import { CreateEncuestaDto } from '../dto/encuesta.dto';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { Request } from 'express';

@Controller('academico/encuestas')
@UseGuards(AuthGuard)
export class EncuestaController {
  constructor(private readonly encuestaService: EncuestaService) {}

  @Post()
  create(@Req() req: Request, @Body() createDto: CreateEncuestaDto) {
    return this.encuestaService.create(req.idUser, createDto);
  }

  @Get('mis-encuestas')
  findMisEncuestas(@Req() req: Request) {
    return this.encuestaService.findMisEncuestas(req.idUser);
  }

  @Get('materia/:id')
  findByMateria(@Param('id') id: string) {
    return this.encuestaService.findByMateria(id);
  }

  @Get('verificar')
  verificar(
    @Req() req: Request,
    @Query('materiaId') materiaId: string,
    @Query('semanaNumero') semanaNumero: string,
    @Query('año') año: string,
    @Query('periodoAcademico') periodoAcademico: string,
  ) {
    return this.encuestaService.verificarEncuesta(
      req.idUser,
      materiaId,
      parseInt(semanaNumero),
      parseInt(año),
      periodoAcademico,
    );
  }
}
