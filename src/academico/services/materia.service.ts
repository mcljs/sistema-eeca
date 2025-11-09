import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MateriaEntity, CicloAcademico } from '../entities/materia.entity';
import { UsersEntity } from '../../users/entities/users.entity';
import { CreateMateriaDto, UpdateMateriaDto } from '../dto/materia.dto';
import { ROLES } from '../../config/roles';

@Injectable()
export class MateriaService {
  constructor(
    @InjectRepository(MateriaEntity)
    private readonly materiaRepository: Repository<MateriaEntity>,
    @InjectRepository(UsersEntity)
    private readonly usersRepository: Repository<UsersEntity>,
  ) {}

  async create(createDto: CreateMateriaDto): Promise<MateriaEntity> {
    const existeMateria = await this.materiaRepository.findOne({
      where: { codigo: createDto.codigo },
    });

    if (existeMateria) {
      throw new BadRequestException('Ya existe una materia con ese código');
    }

    const materia = this.materiaRepository.create(createDto);

    if (createDto.profesorId) {
      const profesor = await this.usersRepository.findOne({
        where: { id: createDto.profesorId, role: ROLES.PROFESOR },
      });
      if (!profesor) {
        throw new NotFoundException('Profesor no encontrado');
      }
      materia.profesor = profesor;
    }

    return this.materiaRepository.save(materia);
  }

  async findAll(): Promise<MateriaEntity[]> {
    return this.materiaRepository.find({
      relations: ['profesor'],
      order: { semestre: 'ASC', nombre: 'ASC' },
    });
  }

  async findByCiclo(ciclo: CicloAcademico): Promise<MateriaEntity[]> {
    return this.materiaRepository.find({
      where: { ciclo },
      relations: ['profesor'],
      order: { semestre: 'ASC', nombre: 'ASC' },
    });
  }

  async findOne(id: string): Promise<MateriaEntity> {
    const materia = await this.materiaRepository.findOne({
      where: { id },
      relations: ['profesor'],
    });

    if (!materia) {
      throw new NotFoundException('Materia no encontrada');
    }

    return materia;
  }

  async update(id: string, updateDto: UpdateMateriaDto): Promise<MateriaEntity> {
    const materia = await this.findOne(id);

    if (updateDto.codigo && updateDto.codigo !== materia.codigo) {
      const existeCodigo = await this.materiaRepository.findOne({
        where: { codigo: updateDto.codigo },
      });
      if (existeCodigo) {
        throw new BadRequestException('Ya existe una materia con ese código');
      }
    }

    if (updateDto.profesorId) {
      const profesor = await this.usersRepository.findOne({
        where: { id: updateDto.profesorId, role: ROLES.PROFESOR },
      });
      if (!profesor) {
        throw new NotFoundException('Profesor no encontrado');
      }
      materia.profesor = profesor;
    }

    Object.assign(materia, updateDto);
    return this.materiaRepository.save(materia);
  }

  async remove(id: string): Promise<void> {
    const materia = await this.findOne(id);
    materia.activa = false;
    await this.materiaRepository.save(materia);
  }

  async findMateriasPendientes(
    estudianteId: string,
    semanaNumero: number,
    año: number,
    periodoAcademico: string,
  ): Promise<any[]> {
    // Obtener todas las materias activas
    const todasLasMaterias = await this.materiaRepository.find({
      where: { activa: true },
      relations: ['profesor'],
    });

    // Para cada materia, verificar si ya tiene encuesta en esta semana
    const materiasPendientes = [];

    for (const materia of todasLasMaterias) {
      const yaLleno = await this.materiaRepository.query(
        `
        SELECT COUNT(*) as count
        FROM encuestas e
        WHERE e.estudiante_id = $1
          AND e.materia_id = $2
          AND e.semana_numero = $3
          AND e.año = $4
          AND e.periodo_academico = $5
        `,
        [estudianteId, materia.id, semanaNumero, año, periodoAcademico],
      );

      if (parseInt(yaLleno[0].count) === 0) {
        materiasPendientes.push({
          ...materia,
          pendiente: true,
          mensaje: 'Aún no has evaluado esta materia esta semana',
        });
      }
    }

    return materiasPendientes;
  }

  async findMateriasConEstado(
    estudianteId: string,
    semanaNumero: number,
    año: number,
    periodoAcademico: string,
  ): Promise<any[]> {
    // Obtener todas las materias activas
    const todasLasMaterias = await this.materiaRepository.find({
      where: { activa: true },
      relations: ['profesor'],
    });

    // Para cada materia, verificar su estado
    const materiasConEstado = [];

    for (const materia of todasLasMaterias) {
      const encuesta = await this.materiaRepository.query(
        `
        SELECT *
        FROM encuestas e
        WHERE e.estudiante_id = $1
          AND e.materia_id = $2
          AND e.semana_numero = $3
          AND e.año = $4
          AND e.periodo_academico = $5
        LIMIT 1
        `,
        [estudianteId, materia.id, semanaNumero, año, periodoAcademico],
      );

      materiasConEstado.push({
        id: materia.id,
        codigo: materia.codigo,
        nombre: materia.nombre,
        ciclo: materia.ciclo,
        semestre: materia.semestre,
        profesor: materia.profesor ? {
          id: materia.profesor.id,
          nombre: `${materia.profesor.firstName} ${materia.profesor.lastName}`,
        } : null,
        yaEvaluada: encuesta.length > 0,
        fechaEvaluacion: encuesta.length > 0 ? encuesta[0].created_at : null,
        encuestaId: encuesta.length > 0 ? encuesta[0].id : null,
      });
    }

    return materiasConEstado;
  }
}
