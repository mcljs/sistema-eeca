import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Req } from '@nestjs/common';
import { MateriaService } from '../services/materia.service';
import { CreateMateriaDto, UpdateMateriaDto } from '../dto/materia.dto';
import { CicloAcademico } from '../entities/materia.entity';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { Request } from 'express';

@Controller('academico/materias')
export class MateriaController {
  constructor(private readonly materiaService: MateriaService) {}

  @Post()
  create(@Body() createDto: CreateMateriaDto) {
    return this.materiaService.create(createDto);
  }

  @UseGuards(AuthGuard)
  @Get()
  findAll() {
    return this.materiaService.findAll();
  }

  @UseGuards(AuthGuard)
  @Get('pendientes')
  findPendientes(
    @Req() req: Request,
    @Query('semanaNumero') semanaNumero: string,
    @Query('año') año: string,
    @Query('periodoAcademico') periodoAcademico: string,
  ) {
    return this.materiaService.findMateriasPendientes(
      req.idUser,
      parseInt(semanaNumero),
      parseInt(año),
      periodoAcademico,
    );
  }

  @UseGuards(AuthGuard)
  @Get('con-estado')
  findConEstado(
    @Req() req: Request,
    @Query('semanaNumero') semanaNumero: string,
    @Query('año') año: string,
    @Query('periodoAcademico') periodoAcademico: string,
  ) {
    return this.materiaService.findMateriasConEstado(
      req.idUser,
      parseInt(semanaNumero),
      parseInt(año),
      periodoAcademico,
    );
  }

  @UseGuards(AuthGuard)
  @Get('ciclo/:ciclo')
  findByCiclo(@Param('ciclo') ciclo: CicloAcademico) {
    return this.materiaService.findByCiclo(ciclo);
  }

  @UseGuards(AuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.materiaService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdateMateriaDto) {
    return this.materiaService.update(id, updateDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.materiaService.remove(id);
  }
}
