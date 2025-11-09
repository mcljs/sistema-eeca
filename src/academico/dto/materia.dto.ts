import { IsString, IsEnum, IsInt, IsBoolean, IsOptional, IsUUID, MinLength, MaxLength, Min, Max } from 'class-validator';
import { CicloAcademico } from '../entities/materia.entity';

export class CreateMateriaDto {
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  codigo: string;

  @IsString()
  @MinLength(3)
  @MaxLength(150)
  nombre: string;

  @IsEnum(CicloAcademico)
  ciclo: CicloAcademico;

  @IsInt()
  @Min(0)
  @Max(10)
  semestre: number;

  @IsOptional()
  @IsUUID()
  profesorId?: string;
}

export class UpdateMateriaDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  codigo?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  nombre?: string;

  @IsOptional()
  @IsEnum(CicloAcademico)
  ciclo?: CicloAcademico;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10)
  semestre?: number;

  @IsOptional()
  @IsUUID()
  profesorId?: string;

  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}
