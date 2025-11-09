# Instrucciones de Migración - Módulo Académico

## Pasos para implementar el módulo de evaluación de profesores

### 1. Verificar instalación de dependencias

Todas las dependencias necesarias ya están en el proyecto:
- `@nestjs/typeorm`
- `typeorm`
- `class-validator`
- `class-transformer`
- `jsonwebtoken`
- `@types/jsonwebtoken`

### 2. Generar y ejecutar migración de base de datos

```bash
# Generar migración
npm run m:gen:dev -- src/migrations/CreateModuloAcademico

# Ejecutar migración
npm run m:run:dev
```

Esto creará las siguientes tablas:
- `estudiantes`
- `profesores`
- `materias`
- `encuestas`

### 3. Verificar que el módulo está registrado

El módulo `AcademicoModule` ya ha sido agregado a [src/app.module.ts](src/app.module.ts:23).

### 4. Iniciar el servidor

```bash
# Modo desarrollo
npm run start:dev

# Modo producción
npm run build
npm run start:prod
```

### 5. Configurar datos iniciales

#### Opción A: Usar el archivo de ejemplo HTTP

Abre [ejemplo-setup.http](ejemplo-setup.http) con la extensión REST Client de VSCode y ejecuta las peticiones en orden:

1. Crear profesores
2. Crear materias (actualizar los UUID de profesores)
3. Cargar estudiantes masivamente
4. Hacer login
5. Crear encuestas de prueba

#### Opción B: Usar cURL o Postman

Ver ejemplos en [MODULO_ACADEMICO.md](MODULO_ACADEMICO.md).

### 6. Estructura de archivos creados

```
src/academico/
├── controllers/
│   ├── auth-estudiante.controller.ts
│   ├── encuesta.controller.ts
│   ├── estadisticas.controller.ts
│   ├── estudiante.controller.ts
│   ├── materia.controller.ts
│   └── profesor.controller.ts
├── dto/
│   ├── auth.dto.ts
│   ├── encuesta.dto.ts
│   ├── estudiante.dto.ts
│   ├── materia.dto.ts
│   └── profesor.dto.ts
├── entities/
│   ├── encuesta.entity.ts
│   ├── estudiante.entity.ts
│   ├── materia.entity.ts
│   └── profesor.entity.ts
├── guards/
│   └── estudiante-auth.guard.ts
├── services/
│   ├── auth-estudiante.service.ts
│   ├── encuesta.service.ts
│   ├── estadisticas.service.ts
│   ├── estudiante.service.ts
│   ├── materia.service.ts
│   └── profesor.service.ts
└── academico.module.ts
```

### 7. Endpoints disponibles

#### Autenticación
- `POST /academico/auth/login` - Login con cédula
- `GET /academico/auth/profile` - Perfil del estudiante

#### Estudiantes
- `POST /academico/estudiantes` - Crear estudiante
- `POST /academico/estudiantes/bulk` - Carga masiva
- `GET /academico/estudiantes` - Listar
- `GET /academico/estudiantes/:id` - Obtener uno
- `PATCH /academico/estudiantes/:id` - Actualizar
- `DELETE /academico/estudiantes/:id` - Desactivar

#### Profesores
- `POST /academico/profesores` - Crear
- `GET /academico/profesores` - Listar
- `GET /academico/profesores/:id` - Obtener uno
- `PATCH /academico/profesores/:id` - Actualizar
- `DELETE /academico/profesores/:id` - Desactivar

#### Materias
- `POST /academico/materias` - Crear
- `GET /academico/materias` - Listar
- `GET /academico/materias/ciclo/:ciclo` - Por ciclo
- `GET /academico/materias/:id` - Obtener una
- `PATCH /academico/materias/:id` - Actualizar
- `DELETE /academico/materias/:id` - Desactivar

#### Encuestas (requieren autenticación)
- `POST /academico/encuestas` - Crear evaluación
- `GET /academico/encuestas/mis-encuestas` - Mis encuestas
- `GET /academico/encuestas/materia/:id` - Por materia
- `GET /academico/encuestas/verificar` - Verificar si ya llenó

#### Estadísticas (requieren autenticación)
- `GET /academico/estadisticas/profesor/:id` - De un profesor
- `GET /academico/estadisticas/materia/:id` - De una materia
- `GET /academico/estadisticas/ranking` - Ranking general
- `GET /academico/estadisticas/ciclo/:ciclo` - Por ciclo

### 8. Verificar funcionamiento

```bash
# 1. Login
curl -X POST http://localhost:3000/academico/auth/login \
  -H "Content-Type: application/json" \
  -d '{"cedula":"V28123456"}'

# 2. Guardar el token recibido
export TOKEN="<token-recibido>"

# 3. Ver perfil
curl -X GET http://localhost:3000/academico/auth/profile \
  -H "Authorization: Bearer $TOKEN"

# 4. Listar materias
curl -X GET http://localhost:3000/academico/materias \
  -H "Authorization: Bearer $TOKEN"

# 5. Ver ranking de profesores
curl -X GET http://localhost:3000/academico/estadisticas/ranking \
  -H "Authorization: Bearer $TOKEN"
```

### 9. Datos de ejemplo

Carga estudiantes de prueba desde [ejemplo-estudiantes.json](ejemplo-estudiantes.json):

```bash
curl -X POST http://localhost:3000/academico/estudiantes/bulk \
  -H "Content-Type: application/json" \
  -d @ejemplo-estudiantes.json
```

### 10. Troubleshooting

#### Error: "Cannot find module '@nestjs/typeorm'"
```bash
npm install @nestjs/typeorm typeorm
```

#### Error: "JWT_SECRET is not defined"
Agrega a tu archivo `.env`:
```
JWT_SECRET=secret-key-ucv
```

#### Error: "Relation not found"
Ejecuta las migraciones:
```bash
npm run m:run:dev
```

#### Error en compilación TypeScript
```bash
npm run build
```
Revisa errores de tipos y corrige.

### 11. Configuración de CORS (si es necesario)

Si vas a consumir desde un frontend, asegúrate de tener CORS habilitado en [src/main.ts](src/main.ts):

```typescript
app.enableCors({
  origin: ['http://localhost:4200', 'http://localhost:3001'],
  credentials: true,
});
```

### 12. Documentación Swagger (opcional)

Puedes agregar decoradores de Swagger para documentación automática:

```bash
npm install @nestjs/swagger swagger-ui-express
```

Luego en `main.ts`:

```typescript
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

const config = new DocumentBuilder()
  .setTitle('API Módulo Académico UCV')
  .setDescription('Sistema de evaluación de profesores')
  .setVersion('1.0')
  .addBearerAuth()
  .build();

const document = SwaggerModule.createDocument(app, config);
SwaggerModule.setup('api/docs', app, document);
```

### 13. Testing

Para probar los endpoints sistemáticamente:

1. Usa Postman importando la colección desde `ejemplo-setup.http`
2. O usa la extensión REST Client en VSCode
3. O crea tests unitarios con Jest

### 14. Siguiente pasos

Una vez verificado el funcionamiento:

1. Cargar datos reales de estudiantes y profesores
2. Configurar periodo académico actual
3. Comunicar a los delegados para que promuevan el llenado de encuestas
4. Monitorear las estadísticas semanalmente
5. Generar reportes periódicos para la dirección de la escuela

### 15. Mantenimiento

- **Backup semanal** de la base de datos
- **Revisar logs** de errores
- **Actualizar periodo académico** al inicio de cada semestre
- **Exportar estadísticas** al final del periodo

---

## Contacto y Soporte

Para dudas técnicas o problemas con la implementación, contactar al equipo de desarrollo.
