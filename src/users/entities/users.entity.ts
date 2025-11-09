import { Column, Entity, OneToMany } from 'typeorm';
import { Exclude } from 'class-transformer';

import { BaseEntity } from '../../config/base.entity';
import { ROLES } from '../../config/roles';
import { IUser } from '../../interfaces/user.interface';
import { EnvioEntity } from 'src/tabulador/entities/envio.entity';

@Entity({ name: 'users' })
export class UsersEntity extends BaseEntity implements IUser {
  @Column({ unique: true })
  email: string;
  @Column({ unique: true })
  username: string;
  @Column()
  firstName: string;
  @Column()
  lastName: string;
  @Column()
  phone: string;
  @Column()
  document_type: string;
  @Column({ unique: true })
  document_number: string;
  @Column()
  dateOfBirth: string;
  @Column()
  city: string;
  @Column({ nullable: true })
  @Exclude()
  password: string;
  @Column({ type: 'enum', enum: ROLES })
  role: ROLES;

  // Campos académicos (solo para ESTUDIANTE)
  @Column({ type: 'int', nullable: true, comment: '0 = Propedéutico, 1-5 = Ciclo Básico, 6-10 = Especialización' })
  semestre: number;

  @Column({ type: 'boolean', default: false })
  esDelegado: boolean;

  @Column({ type: 'boolean', default: false })
  enRegimen: boolean;

  @Column({ length: 200, nullable: true })
  tutorAsignado: string;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @OneToMany(() => EnvioEntity, (usersTabulador) => usersTabulador.user)
  tabuladorIncludes: EnvioEntity[];
}
