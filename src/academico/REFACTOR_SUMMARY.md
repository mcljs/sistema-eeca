# Refactorización del Módulo Académico

## Cambios Realizados

### 1. Reutilización del sistema de autenticación existente

En lugar de crear un sistema de autenticación duplicado, ahora usamos:
- **AuthModule** y **AuthService** existentes
- **AuthGuard** existente (con header `x_header_access_token`)
- **UsersEntity** para estudiantes y profesores

### 2. Roles agregados a ROLES enum

```typescript
export enum ROLES {
  BASIC = 'BASIC',
  CREATOR = 'CREATOR',
  ADMIN = 'ADMIN',
  ESTUDIANTE = 'ESTUDIANTE',  // NUEVO
  PROFESOR = 'PROFESOR',      // NUEVO
}
```

### 3. Campos académicos agregados a UsersEntity

```typescript
// Campos académicos (solo para ESTUDIANTE)
semestre: number;
esDelegado: boolean;
enRegimen: boolean;
tutorAsignado: string;
activo: boolean;
password: string (ahora nullable para login con cédula)
```

### 4. Entidades refactorizadas

#### Eliminadas:
- `EstudianteEntity` → Usar `UsersEntity` con `role: ROLES.ESTUDIANTE`
- `ProfesorEntity` → Usar `UsersEntity` con `role: ROLES.PROFESOR`

#### Mantenidas y actualizadas:
- `MateriaEntity` → Ahora usa `UsersEntity` como profesor
- `EncuestaEntity` → Ahora usa `UsersEntity` para estudiante y profesor

### 5. Servicios eliminados

- `AuthEstudianteService` → Usar `AuthService`
- `EstudianteService` → Usar `UsersService`
- `ProfesorService` → Usar `UsersService`

### 6. Controladores eliminados

- `AuthEstudianteController` → Usar `AuthController`
- `EstudianteController` → Usar `UsersController`  
- `ProfesorController` → Usar `UsersController`

### 7. DTOs eliminados

- `auth.dto.ts`
- `estudiante.dto.ts`
- `profesor.dto.ts`

Usar DTOs existentes de Users module.

### 8. Servicios actualizados

- `EncuestaService` → Usa `UsersEntity` en lugar de `EstudianteEntity`
- `MateriaService` → Usa `UsersEntity` en lugar de `ProfesorEntity`
- `EstadisticasService` → Usa `UsersEntity`

### 9. Guards eliminados

- `EstudianteAuthGuard` → Usar `AuthGuard` existente

## Flujo de Autenticación Actualizado

### Opción 1: Login con cédula (sin contraseña)

Modificar `AuthService` para permitir login solo con cédula para estudiantes:

```typescript
// En auth.controller.ts
@Post('login/cedula')
async loginConCedula(@Body() { cedula }: { cedula: string }) {
  const estudiante = await this.usersService.findBy(cedula);
  
  if (estudiante.role !== ROLES.ESTUDIANTE) {
    throw new UnauthorizedException('Solo estudiantes pueden usar login con cédula');
  }
  
  return this.authService.generateJWT(estudiante);
}
```

### Opción 2: Crear usuarios sin contraseña

Al crear estudiantes, hacer el campo `password` nullable y permitir login con solo cédula.

## Endpoints Actualizados

### Autenticación
- `POST /auth/login` - Login normal (username + password)
- `POST /auth/login/cedula` - Login con cédula (solo estudiantes)  
- `GET /auth/me` - Perfil del usuario actual

### Users (ahora incluye estudiantes y profesores)
- `POST /users` - Crear usuario (role: ESTUDIANTE | PROFESOR)
- `GET /users` - Listar todos
- `GET /users/:id` - Obtener uno
- `PATCH /users/:id` - Actualizar
- `DELETE /users/:id` - Eliminar

### Materias
- `POST /academico/materias` - Crear materia
- `GET /academico/materias` - Listar
- `GET /academico/materias/ciclo/:ciclo` - Por ciclo
- `GET /academico/materias/:id` - Una materia
- `PATCH /academico/materias/:id` - Actualizar  
- `DELETE /academico/materias/:id` - Desactivar

### Encuestas (requieren AuthGuard)
- `POST /academico/encuestas` - Crear
- `GET /academico/encuestas/mis-encuestas` - Del usuario actual
- `GET /academico/encuestas/materia/:id` - De una materia
- `GET /academico/encuestas/verificar` - Verificar si ya llenó

### Estadísticas (requieren AuthGuard)
- `GET /academico/estadisticas/profesor/:id` - De un profesor
- `GET /academico/estadisticas/materia/:id` - De una materia
- `GET /academico/estadisticas/ranking` - Ranking general
- `GET /academico/estadisticas/ciclo/:ciclo` - Por ciclo

## Migración de Datos

Para migrar estudiantes existentes a la tabla users:

```sql
INSERT INTO users (
  email, username, firstName, lastName, phone, 
  document_type, document_number, dateOfBirth, city,
  password, role, semestre, esDelegado, enRegimen, 
  tutorAsignado, activo, created_at, updated_at
)
SELECT 
  email, cedula as username, nombre as firstName, apellido as lastName, telefono as phone,
  'CI' as document_type, cedula as document_number, '2000-01-01' as dateOfBirth, 'Caracas' as city,
  NULL as password, 'ESTUDIANTE' as role, semestre, esDelegado, enRegimen,
  tutorAsignado, activo, created_at, updated_at
FROM estudiantes;
```

## Próximos Pasos

1. Extender `AuthService` para login con cédula
2. Extender `UsersController` para filtrar por role
3. Actualizar `MateriaService` y `EstadisticasService`
4. Actualizar `EncuestaController` para usar `AuthGuard`
5. Actualizar documentación
6. Crear migraciones
