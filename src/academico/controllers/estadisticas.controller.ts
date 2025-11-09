import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { EstadisticasService } from '../services/estadisticas.service';
import { CicloAcademico } from '../entities/materia.entity';
import { AuthGuard } from '../../auth/guards/auth.guard';

@Controller('academico/estadisticas')
@UseGuards(AuthGuard)
export class EstadisticasController {
  constructor(private readonly estadisticasService: EstadisticasService) {}

  @Get('profesor/:id')
  getEstadisticasProfesor(@Param('id') id: string) {
    return this.estadisticasService.getEstadisticasProfesor(id);
  }

  @Get('materia/:id')
  getEstadisticasMateria(@Param('id') id: string) {
    return this.estadisticasService.getEstadisticasMateria(id);
  }

  @Get('ranking')
  getRanking() {
    return this.estadisticasService.getRanking();
  }

  @Get('ciclo/:ciclo')
  getEstadisticasPorCiclo(@Param('ciclo') ciclo: CicloAcademico) {
    return this.estadisticasService.getEstadisticasPorCiclo(ciclo);
  }
}
