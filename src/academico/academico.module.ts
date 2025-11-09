import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// Entities
import { UsersEntity } from '../users/entities/users.entity';
import { MateriaEntity } from './entities/materia.entity';
import { EncuestaEntity } from './entities/encuesta.entity';

// Services
import { MateriaService } from './services/materia.service';
import { EncuestaService } from './services/encuesta.service';
import { EstadisticasService } from './services/estadisticas.service';

// Controllers
import { MateriaController } from './controllers/materia.controller';
import { EncuestaController } from './controllers/encuesta.controller';
import { EstadisticasController } from './controllers/estadisticas.controller';

// Import modules
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UsersEntity,
      MateriaEntity,
      EncuestaEntity,
    ]),
    UsersModule,
    AuthModule,
  ],
  controllers: [
    MateriaController,
    EncuestaController,
    EstadisticasController,
  ],
  providers: [
    MateriaService,
    EncuestaService,
    EstadisticasService,
  ],
  exports: [
    MateriaService,
    EncuestaService,
    EstadisticasService,
  ],
})
export class AcademicoModule {}
