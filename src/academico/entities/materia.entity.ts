import { Column, Entity, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../config/base.entity';
import { UsersEntity } from '../../users/entities/users.entity';
import { EncuestaEntity } from './encuesta.entity';

export enum CicloAcademico {
  PROPEDEUTICO = 'Propedeutico',
  CICLO_BASICO = 'CicloBasico',
  CIENCIAS_ACTUARIALES = 'CienciasActuariales',
  CIENCIAS_ESTADISTICAS = 'CienciasEstadisticas',
}

@Entity({ name: 'materias' })
export class MateriaEntity extends BaseEntity {
  @Column({ unique: true, length: 20 })
  codigo: string;

  @Column({ length: 150 })
  nombre: string;

  @Column({
    type: 'enum',
    enum: CicloAcademico,
  })
  ciclo: CicloAcademico;

  @Column({ type: 'int', comment: '0 = Propedéutico, 1-5 = Ciclo Básico, 6-10 = Especialización' })
  semestre: number;

  @Column({ type: 'boolean', default: true })
  activa: boolean;

  @ManyToOne(() => UsersEntity, { nullable: true })
  @JoinColumn({ name: 'profesor_id' })
  profesor: UsersEntity;

  @OneToMany(() => EncuestaEntity, (encuesta) => encuesta.materia)
  encuestas: EncuestaEntity[];
}
