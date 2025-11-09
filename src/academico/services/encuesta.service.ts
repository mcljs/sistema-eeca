import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EncuestaEntity } from '../entities/encuesta.entity';
import { UsersEntity } from '../../users/entities/users.entity';
import { MateriaEntity } from '../entities/materia.entity';
import { CreateEncuestaDto } from '../dto/encuesta.dto';
import { ROLES } from '../../config/roles';

@Injectable()
export class EncuestaService {
  constructor(
    @InjectRepository(EncuestaEntity)
    private readonly encuestaRepository: Repository<EncuestaEntity>,
    @InjectRepository(UsersEntity)
    private readonly usersRepository: Repository<UsersEntity>,
    @InjectRepository(MateriaEntity)
    private readonly materiaRepository: Repository<MateriaEntity>,
  ) {}

  async create(estudianteId: string, createDto: CreateEncuestaDto): Promise<EncuestaEntity> {
    // Validar que el estudiante existe
    const estudiante = await this.usersRepository.findOne({
      where: { id: estudianteId, role: ROLES.ESTUDIANTE, activo: true },
    });

    if (!estudiante) {
      throw new NotFoundException('Estudiante no encontrado');
    }

    // Validar que la materia existe
    const materia = await this.materiaRepository.findOne({
      where: { id: createDto.materiaId, activa: true },
      relations: ['profesor'],
    });

    if (!materia) {
      throw new NotFoundException('Materia no encontrada');
    }

    if (!materia.profesor) {
      throw new BadRequestException('La materia no tiene profesor asignado');
    }

    // Validar que no exista una encuesta duplicada (misma materia + misma semana)
    const encuestaExistente = await this.encuestaRepository.findOne({
      where: {
        estudiante: { id: estudianteId },
        materia: { id: createDto.materiaId },
        semanaNumero: createDto.semanaNumero,
        año: createDto.año,
        periodoAcademico: createDto.periodoAcademico,
      },
    });

    if (encuestaExistente) {
      throw new BadRequestException(
        `Ya llenaste la encuesta de ${materia.nombre} para la semana ${createDto.semanaNumero}`,
      );
    }

    // Validaciones de lógica de negocio
    if (!createDto.profesorAsistio && createDto.clasesQueFalto === 0) {
      throw new BadRequestException('Si el profesor no asistió, debes indicar cuántas clases faltó');
    }

    if (createDto.profesorAsistio && createDto.clasesQueFalto > 0) {
      throw new BadRequestException('Si el profesor asistió, no puede tener clases faltadas');
    }

    if (createDto.recuperoClase === 'si' && !createDto.fechaRecuperacion) {
      throw new BadRequestException('Si el profesor recuperó una clase, debes indicar la fecha');
    }

    // Validaciones para estudiantes en régimen
    if (estudiante.enRegimen) {
      if (createDto.tutorAsignado === null || createDto.tutorAsignado === undefined) {
        throw new BadRequestException('Los estudiantes en régimen deben indicar si tienen tutor asignado');
      }
      if (createDto.tutorAsignado && (createDto.tutorAcompaño === null || createDto.tutorAcompaño === undefined)) {
        throw new BadRequestException('Si tienes tutor asignado, debes indicar si te acompañó esta semana');
      }
    }

    // Crear la encuesta
    const encuesta = this.encuestaRepository.create({
      ...createDto,
      estudiante,
      materia,
      profesor: materia.profesor,
    });

    return this.encuestaRepository.save(encuesta);
  }

  async findMisEncuestas(estudianteId: string): Promise<EncuestaEntity[]> {
    return this.encuestaRepository.find({
      where: { estudiante: { id: estudianteId } },
      relations: ['materia', 'profesor'],
      order: { año: 'DESC', semanaNumero: 'DESC' },
    });
  }

  async findByMateria(materiaId: string): Promise<EncuestaEntity[]> {
    return this.encuestaRepository.find({
      where: { materia: { id: materiaId } },
      relations: ['estudiante', 'profesor'],
      order: { año: 'DESC', semanaNumero: 'DESC' },
    });
  }

  async verificarEncuesta(
    estudianteId: string,
    materiaId: string,
    semanaNumero: number,
    año: number,
    periodoAcademico: string,
  ): Promise<{ yaLleno: boolean; encuesta?: EncuestaEntity }> {
    const encuesta = await this.encuestaRepository.findOne({
      where: {
        estudiante: { id: estudianteId },
        materia: { id: materiaId },
        semanaNumero,
        año,
        periodoAcademico,
      },
      relations: ['materia', 'profesor'],
    });

    return {
      yaLleno: !!encuesta,
      encuesta: encuesta || undefined,
    };
  }
}
