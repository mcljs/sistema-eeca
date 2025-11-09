import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../config/base.entity';
import { UsersEntity } from '../../users/entities/users.entity';
import { MateriaEntity } from './materia.entity';

@Entity({ name: 'encuestas' })
export class EncuestaEntity extends BaseEntity {
  // Relaciones
  @ManyToOne(() => UsersEntity)
  @JoinColumn({ name: 'estudiante_id' })
  estudiante: UsersEntity;

  @ManyToOne(() => MateriaEntity, (materia) => materia.encuestas)
  @JoinColumn({ name: 'materia_id' })
  materia: MateriaEntity;

  @ManyToOne(() => UsersEntity)
  @JoinColumn({ name: 'profesor_id' })
  profesor: UsersEntity;

  // Control de tiempo
  @Column({ type: 'int', comment: 'Número de semana del semestre (1-16)' })
  semanaNumero: number;

  @Column({ type: 'int' })
  año: number;

  @Column({ length: 10, comment: 'Ej: 2024-1, 2024-2' })
  periodoAcademico: string;

  // Evaluación del profesor
  @Column({ type: 'boolean', comment: '¿El profesor asistió a todas las clases esta semana?' })
  profesorAsistio: boolean;

  @Column({ type: 'int', default: 0, comment: 'Número de clases que faltó' })
  clasesQueFalto: number;

  @Column({
    type: 'enum',
    enum: ['si', 'no', 'ya_lo_dio'],
    nullable: true,
    comment: '¿Dio/entregó el plan de evaluación?'
  })
  dioPlanevaluacion: string;

  @Column({
    type: 'enum',
    enum: ['si', 'no', 'no_aplica'],
    nullable: true,
    comment: '¿Entregó notas de alguna evaluación?'
  })
  entregoNotas: string;

  @Column({
    type: 'enum',
    enum: ['si', 'no', 'no_aplica'],
    nullable: true,
    comment: '¿Recuperó alguna clase perdida?'
  })
  recuperoClase: string;

  @Column({ type: 'date', nullable: true, comment: 'Fecha en que recuperó la clase' })
  fechaRecuperacion: Date;

  @Column({
    type: 'enum',
    enum: ['si', 'no', 'no_aplica'],
    nullable: true,
    comment: '¿Hizo correcciones del parcial/examen?'
  })
  hizoCorrecciones: string;

  // Comentarios y denuncias (anónimas públicamente pero rastreables)
  @Column({ type: 'text', nullable: true })
  denunciaComentario: string;

  // Para estudiantes en régimen
  @Column({ type: 'boolean', nullable: true, comment: '¿Ya te asignaron tutor académico?' })
  tutorAsignado: boolean;

  @Column({ type: 'boolean', nullable: true, comment: '¿Tu tutor te acompañó/contactó esta semana?' })
  tutorAcompaño: boolean;
}
