import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EncuestaEntity } from '../entities/encuesta.entity';
import { UsersEntity } from '../../users/entities/users.entity';
import { MateriaEntity } from '../entities/materia.entity';
import { CicloAcademico } from '../entities/materia.entity';
import { ROLES } from '../../config/roles';

export interface EstadisticasProfesor {
  profesor: {
    id: string;
    nombre: string;
    apellido: string;
    email: string;
  };
  totalEncuestas: number;
  porcentajeAsistencia: number;
  porcentajePlanevaluacion: number;
  porcentajeEntregaNotas: number;
  porcentajeRecuperacionClases: number;
  porcentajeCorrecciones: number;
  totalDenuncias: number;
  tendenciaSemanal: TendenciaSemanal[];
}

export interface TendenciaSemanal {
  semana: number;
  año: number;
  periodoAcademico: string;
  encuestas: number;
  asistencia: number;
}

export interface EstadisticasMateria {
  materia: {
    id: string;
    codigo: string;
    nombre: string;
  };
  profesor: {
    id: string;
    nombre: string;
    apellido: string;
  };
  estadisticas: Omit<EstadisticasProfesor, 'profesor'>;
}

export interface RankingProfesor {
  profesorId: string;
  nombreCompleto: string;
  puntuacionPromedio: number;
  totalEncuestas: number;
  porcentajeAsistencia: number;
}

@Injectable()
export class EstadisticasService {
  constructor(
    @InjectRepository(EncuestaEntity)
    private readonly encuestaRepository: Repository<EncuestaEntity>,
    @InjectRepository(UsersEntity)
    private readonly usersRepository: Repository<UsersEntity>,
    @InjectRepository(MateriaEntity)
    private readonly materiaRepository: Repository<MateriaEntity>,
  ) {}

  async getEstadisticasProfesor(profesorId: string): Promise<EstadisticasProfesor> {
    const profesor = await this.usersRepository.findOne({
      where: { id: profesorId, role: ROLES.PROFESOR },
    });

    if (!profesor) {
      throw new NotFoundException('Profesor no encontrado');
    }

    const encuestas = await this.encuestaRepository.find({
      where: { profesor: { id: profesorId } },
      order: { año: 'ASC', semanaNumero: 'ASC' },
    });

    if (encuestas.length === 0) {
      return {
        profesor: {
          id: profesor.id,
          nombre: profesor.firstName,
          apellido: profesor.lastName,
          email: profesor.email,
        },
        totalEncuestas: 0,
        porcentajeAsistencia: 0,
        porcentajePlanevaluacion: 0,
        porcentajeEntregaNotas: 0,
        porcentajeRecuperacionClases: 0,
        porcentajeCorrecciones: 0,
        totalDenuncias: 0,
        tendenciaSemanal: [],
      };
    }

    // Calcular estadísticas
    const totalEncuestas = encuestas.length;
    const asistencias = encuestas.filter(e => e.profesorAsistio).length;
    const planevaluacion = encuestas.filter(e => e.dioPlanevaluacion === 'si' || e.dioPlanevaluacion === 'ya_lo_dio').length;
    const entregaNotas = encuestas.filter(e => e.entregoNotas === 'si').length;
    const encuestasEntregaNotas = encuestas.filter(e => e.entregoNotas !== 'no_aplica').length;
    const recuperaciones = encuestas.filter(e => e.recuperoClase === 'si').length;
    const encuestasRecuperaciones = encuestas.filter(e => e.recuperoClase !== 'no_aplica').length;
    const correcciones = encuestas.filter(e => e.hizoCorrecciones === 'si').length;
    const encuestasCorrecciones = encuestas.filter(e => e.hizoCorrecciones !== 'no_aplica').length;
    const denuncias = encuestas.filter(e => e.denunciaComentario && e.denunciaComentario.trim() !== '').length;

    // Tendencia semanal
    const tendenciaMap = new Map<string, { semana: number; año: number; periodo: string; total: number; asistencias: number }>();

    encuestas.forEach(e => {
      const key = `${e.año}-${e.periodoAcademico}-${e.semanaNumero}`;
      if (!tendenciaMap.has(key)) {
        tendenciaMap.set(key, {
          semana: e.semanaNumero,
          año: e.año,
          periodo: e.periodoAcademico,
          total: 0,
          asistencias: 0,
        });
      }
      const tendencia = tendenciaMap.get(key)!;
      tendencia.total++;
      if (e.profesorAsistio) tendencia.asistencias++;
    });

    const tendenciaSemanal: TendenciaSemanal[] = Array.from(tendenciaMap.values()).map(t => ({
      semana: t.semana,
      año: t.año,
      periodoAcademico: t.periodo,
      encuestas: t.total,
      asistencia: t.total > 0 ? (t.asistencias / t.total) * 100 : 0,
    }));

    return {
      profesor: {
        id: profesor.id,
        nombre: profesor.firstName,
        apellido: profesor.lastName,
        email: profesor.email,
      },
      totalEncuestas,
      porcentajeAsistencia: (asistencias / totalEncuestas) * 100,
      porcentajePlanevaluacion: (planevaluacion / totalEncuestas) * 100,
      porcentajeEntregaNotas: encuestasEntregaNotas > 0 ? (entregaNotas / encuestasEntregaNotas) * 100 : 0,
      porcentajeRecuperacionClases: encuestasRecuperaciones > 0 ? (recuperaciones / encuestasRecuperaciones) * 100 : 0,
      porcentajeCorrecciones: encuestasCorrecciones > 0 ? (correcciones / encuestasCorrecciones) * 100 : 0,
      totalDenuncias: denuncias,
      tendenciaSemanal,
    };
  }

  async getEstadisticasMateria(materiaId: string): Promise<EstadisticasMateria> {
    const materia = await this.materiaRepository.findOne({
      where: { id: materiaId },
      relations: ['profesor'],
    });

    if (!materia) {
      throw new NotFoundException('Materia no encontrada');
    }

    if (!materia.profesor) {
      throw new NotFoundException('La materia no tiene profesor asignado');
    }

    const encuestas = await this.encuestaRepository.find({
      where: { materia: { id: materiaId } },
      order: { año: 'ASC', semanaNumero: 'ASC' },
    });

    // Calcular estadísticas igual que para profesor
    const totalEncuestas = encuestas.length;
    const asistencias = encuestas.filter(e => e.profesorAsistio).length;
    const planevaluacion = encuestas.filter(e => e.dioPlanevaluacion === 'si' || e.dioPlanevaluacion === 'ya_lo_dio').length;
    const entregaNotas = encuestas.filter(e => e.entregoNotas === 'si').length;
    const encuestasEntregaNotas = encuestas.filter(e => e.entregoNotas !== 'no_aplica').length;
    const recuperaciones = encuestas.filter(e => e.recuperoClase === 'si').length;
    const encuestasRecuperaciones = encuestas.filter(e => e.recuperoClase !== 'no_aplica').length;
    const correcciones = encuestas.filter(e => e.hizoCorrecciones === 'si').length;
    const encuestasCorrecciones = encuestas.filter(e => e.hizoCorrecciones !== 'no_aplica').length;
    const denuncias = encuestas.filter(e => e.denunciaComentario && e.denunciaComentario.trim() !== '').length;

    const tendenciaMap = new Map<string, { semana: number; año: number; periodo: string; total: number; asistencias: number }>();

    encuestas.forEach(e => {
      const key = `${e.año}-${e.periodoAcademico}-${e.semanaNumero}`;
      if (!tendenciaMap.has(key)) {
        tendenciaMap.set(key, {
          semana: e.semanaNumero,
          año: e.año,
          periodo: e.periodoAcademico,
          total: 0,
          asistencias: 0,
        });
      }
      const tendencia = tendenciaMap.get(key)!;
      tendencia.total++;
      if (e.profesorAsistio) tendencia.asistencias++;
    });

    const tendenciaSemanal: TendenciaSemanal[] = Array.from(tendenciaMap.values()).map(t => ({
      semana: t.semana,
      año: t.año,
      periodoAcademico: t.periodo,
      encuestas: t.total,
      asistencia: t.total > 0 ? (t.asistencias / t.total) * 100 : 0,
    }));

    return {
      materia: {
        id: materia.id,
        codigo: materia.codigo,
        nombre: materia.nombre,
      },
      profesor: {
        id: materia.profesor.id,
        nombre: materia.profesor.firstName,
        apellido: materia.profesor.lastName,
      },
      estadisticas: {
        totalEncuestas,
        porcentajeAsistencia: totalEncuestas > 0 ? (asistencias / totalEncuestas) * 100 : 0,
        porcentajePlanevaluacion: totalEncuestas > 0 ? (planevaluacion / totalEncuestas) * 100 : 0,
        porcentajeEntregaNotas: encuestasEntregaNotas > 0 ? (entregaNotas / encuestasEntregaNotas) * 100 : 0,
        porcentajeRecuperacionClases: encuestasRecuperaciones > 0 ? (recuperaciones / encuestasRecuperaciones) * 100 : 0,
        porcentajeCorrecciones: encuestasCorrecciones > 0 ? (correcciones / encuestasCorrecciones) * 100 : 0,
        totalDenuncias: denuncias,
        tendenciaSemanal,
      },
    };
  }

  async getRanking(): Promise<RankingProfesor[]> {
    const profesores = await this.usersRepository.find({
      where: { role: ROLES.PROFESOR, activo: true },
    });

    const rankings: RankingProfesor[] = [];

    for (const profesor of profesores) {
      const stats = await this.getEstadisticasProfesor(profesor.id);

      if (stats.totalEncuestas === 0) continue;

      // Calcular puntuación promedio (ponderada)
      const puntuacion = (
        stats.porcentajeAsistencia * 0.4 +
        stats.porcentajePlanevaluacion * 0.2 +
        stats.porcentajeEntregaNotas * 0.2 +
        stats.porcentajeCorrecciones * 0.1 +
        stats.porcentajeRecuperacionClases * 0.1
      ) / 100;

      rankings.push({
        profesorId: profesor.id,
        nombreCompleto: `${profesor.firstName} ${profesor.lastName}`,
        puntuacionPromedio: puntuacion * 100,
        totalEncuestas: stats.totalEncuestas,
        porcentajeAsistencia: stats.porcentajeAsistencia,
      });
    }

    // Ordenar por puntuación
    return rankings.sort((a, b) => b.puntuacionPromedio - a.puntuacionPromedio);
  }

  async getEstadisticasPorCiclo(ciclo: CicloAcademico): Promise<any[]> {
    const materias = await this.materiaRepository.find({
      where: { ciclo, activa: true },
      relations: ['profesor'],
    });

    const estadisticas = [];

    for (const materia of materias) {
      if (!materia.profesor) continue;

      const stats = await this.getEstadisticasMateria(materia.id);
      estadisticas.push(stats);
    }

    return estadisticas;
  }
}
