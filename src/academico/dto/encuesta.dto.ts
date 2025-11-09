import { IsString, IsBoolean, IsInt, IsEnum, IsOptional, IsUUID, Min, Max, MaxLength, IsDateString } from 'class-validator';

export enum RespuestaTernaria {
  SI = 'si',
  NO = 'no',
  NO_APLICA = 'no_aplica',
}

export enum RespuestaPlanEvaluacion {
  SI = 'si',
  NO = 'no',
  YA_LO_DIO = 'ya_lo_dio',
}

export class CreateEncuestaDto {
  @IsUUID()
  materiaId: string;

  @IsInt()
  @Min(1)
  @Max(16)
  semanaNumero: number;

  @IsInt()
  @Min(2020)
  @Max(2050)
  año: number;

  @IsString()
  @MaxLength(10)
  periodoAcademico: string;

  @IsBoolean()
  profesorAsistio: boolean;

  @IsInt()
  @Min(0)
  @Max(7)
  clasesQueFalto: number;

  @IsOptional()
  @IsEnum(RespuestaPlanEvaluacion)
  dioPlanevaluacion?: RespuestaPlanEvaluacion;

  @IsOptional()
  @IsEnum(RespuestaTernaria)
  entregoNotas?: RespuestaTernaria;

  @IsOptional()
  @IsEnum(RespuestaTernaria)
  recuperoClase?: RespuestaTernaria;

  @IsOptional()
  @IsDateString()
  fechaRecuperacion?: string;

  @IsOptional()
  @IsEnum(RespuestaTernaria)
  hizoCorrecciones?: RespuestaTernaria;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  denunciaComentario?: string;

  @IsOptional()
  @IsBoolean()
  tutorAsignado?: boolean;

  @IsOptional()
  @IsBoolean()
  tutorAcompaño?: boolean;
}

export class VerificarEncuestaDto {
  @IsUUID()
  materiaId: string;

  @IsInt()
  @Min(1)
  @Max(16)
  semanaNumero: number;

  @IsInt()
  @Min(2020)
  @Max(2050)
  año: number;

  @IsString()
  @MaxLength(10)
  periodoAcademico: string;
}
