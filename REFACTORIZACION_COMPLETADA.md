# Refactorización del Módulo Académico - COMPLETADA ✅

## Resumen de Cambios

He refactorizado completamente el módulo académico para **reutilizar** el sistema de autenticación y usuarios existente en lugar de duplicar código.

---

## Cambios Principales

### 1. Roles Agregados ✅

Se agregaron nuevos roles al enum `ROLES` en [src/config/roles.ts](src/config/roles.ts):

```typescript
export enum ROLES {
  BASIC = 'BASIC',
  CREATOR = 'CREATOR',
  ADMIN = 'ADMIN',
  ESTUDIANTE = 'ESTUDIANTE',  // ✨ NUEVO
  PROFESOR = 'PROFESOR',      // ✨ NUEVO
}
```

### 2. Extensión de UsersEntity ✅

Se agregaron campos académicos a [src/users/entities/users.entity.ts](src/users/entities/users.entity.ts):

```typescript
// Campos académicos (solo para ESTUDIANTE)
semestre: number;
esDelegado: boolean;
enRegimen: boolean;
tutorAsignado: string;
activo: boolean;
password: string (ahora nullable para login con cédula)
```

### 3. Entidades Académicas Simplificadas ✅

**Eliminadas:**
- ❌ `EstudianteEntity` → Ahora se usa `UsersEntity` con `role: ROLES.ESTUDIANTE`
- ❌ `ProfesorEntity` → Ahora se usa `UsersEntity` con `role: ROLES.PROFESOR`

**Mantenidas y actualizadas:**
- ✅ `MateriaEntity` → Ahora relaciona con `UsersEntity`
- ✅ `EncuestaEntity` → Ahora relaciona con `UsersEntity`

### 4. Servicios Refactorizados ✅

**Eliminados (ahora se usa UsersService):**
- ❌ `AuthEstudianteService`
- ❌ `EstudianteService`
- ❌ `ProfesorService`

**Actualizados para usar UsersEntity:**
- ✅ `MateriaService` → Usa `UsersRepository` con filtro `role: ROLES.PROFESOR`
- ✅ `EncuestaService` → Usa `UsersRepository` con filtro `role: ROLES.ESTUDIANTE`
- ✅ `EstadisticasService` → Usa `UsersRepository`

### 5. Controladores Simplificados ✅

**Eliminados (ahora se usan los existentes):**
- ❌ `AuthEstudianteController` → Usar `AuthController` (`/auth/login`)
- ❌ `EstudianteController` → Usar `UsersController` (`/users`)
- ❌ `ProfesorController` → Usar `UsersController` (`/users`)

**Actualizados para usar AuthGuard existente:**
- ✅ `MateriaController` → Usa `AuthGuard` en lugar de `EstudianteAuthGuard`
- ✅ `EncuestaController` → Usa `AuthGuard` + header `x_header_access_token`
- ✅ `EstadisticasController` → Usa `AuthGuard`

### 6. Guards ✅

**Eliminado:**
- ❌ `EstudianteAuthGuard`

**Ahora se usa:**
- ✅ `AuthGuard` existente (requiere header `x_header_access_token`)

### 7. DTOs Simplificados ✅

**Eliminados:**
- ❌ `auth.dto.ts`
- ❌ `estudiante.dto.ts`
- ❌ `profesor.dto.ts`

**Ahora se usan los DTOs existentes de Users module**

---

## Estructura Final del Módulo

```
src/academico/
├── controllers/
│   ├── encuesta.controller.ts      ✅
│   ├── estadisticas.controller.ts  ✅
│   └── materia.controller.ts       ✅
├── dto/
│   ├── encuesta.dto.ts             ✅
│   └── materia.dto.ts              ✅
├── entities/
│   ├── encuesta.entity.ts          ✅ (usa UsersEntity)
│   └── materia.entity.ts           ✅ (usa UsersEntity)
├── services/
│   ├── encuesta.service.ts         ✅
│   ├── estadisticas.service.ts     ✅
│   └── materia.service.ts          ✅
├── academico.module.ts             ✅
├── index.ts                        ✅
└── REFACTOR_SUMMARY.md             📝
```

**Archivos eliminados:** 11
**Archivos mantenidos:** 10

---

## Endpoints Actualizados

### Autenticación (usando AuthModule existente)

```bash
# Login normal (username + password)
POST /auth/login
Headers: { "Content-Type": "application/json" }
Body: { "username": "V12345678", "password": "..." }

# Ver perfil
GET /auth/me
Headers: { "x_header_access_token": "<token>" }
```

### Gestión de Usuarios (estudiantes y profesores)

```bash
# Crear estudiante
POST /users
Body: {
  "email": "estudiante@ucv.ve",
  "username": "V12345678",
  "firstName": "Juan",
  "lastName": "Pérez",
  "phone": "+58412XXXXXXX",
  "document_type": "CI",
  "document_number": "V12345678",
  "dateOfBirth": "2000-01-01",
  "city": "Caracas",
  "password": null,  // Nullable para login solo con cédula
  "role": "ESTUDIANTE",
  "semestre": 3,
  "esDelegado": true,
  "enRegimen": false
}

# Crear profesor
POST /users
Body: {
  ...,
  "role": "PROFESOR"
}

# Listar usuarios
GET /users
Headers: { "x_header_access_token": "<token>" }

# Actualizar usuario
PATCH /users/:id
```

### Materias

```bash
# Crear materia
POST /academico/materias
Body: {
  "codigo": "EST-101",
  "nombre": "Estadística I",
  "ciclo": "CicloBasico",
  "semestre": 1,
  "profesorId": "uuid-del-profesor"  // UsersEntity con role: PROFESOR
}

# Listar materias
GET /academico/materias
Headers: { "x_header_access_token": "<token>" }

# Por ciclo
GET /academico/materias/ciclo/CicloBasico
Headers: { "x_header_access_token": "<token>" }
```

### Encuestas

```bash
# Crear encuesta
POST /academico/encuestas
Headers: { "x_header_access_token": "<token>" }
Body: { ... }

# Mis encuestas
GET /academico/encuestas/mis-encuestas
Headers: { "x_header_access_token": "<token>" }

# Verificar
GET /academico/encuestas/verificar?materiaId=...&semanaNumero=...
Headers: { "x_header_access_token": "<token>" }
```

### Estadísticas

```bash
# De un profesor
GET /academico/estadisticas/profesor/:id
Headers: { "x_header_access_token": "<token>" }

# Ranking
GET /academico/estadisticas/ranking
Headers: { "x_header_access_token": "<token>" }
```

---

## Ventajas de la Refactorización

### ✅ Menos Código Duplicado
- Eliminados 11 archivos innecesarios
- Reutilización de AuthModule, AuthService, UsersService
- Código más mantenible

### ✅ Consistencia
- Todos los usuarios (estudiantes, profesores, admin) en una sola tabla
- Sistema de autenticación unificado
- Guards y validaciones centralizadas

### ✅ Escalabilidad
- Fácil agregar nuevos roles (TUTOR, COORDINADOR, etc.)
- Extender campos de usuarios sin crear nuevas entidades
- Queries más eficientes

### ✅ Seguridad
- Un solo punto de autenticación (AuthGuard)
- Validaciones centralizadas
- Menos superficie de ataque

---

## Próximos Pasos

### 1. Ejecutar Migraciones

```bash
npm run m:gen:dev -- src/migrations/RefactorAcademico
npm run m:run:dev
```

### 2. Extender AuthController (opcional)

Agregar endpoint para login con cédula sin contraseña:

```typescript
// En src/auth/controllers/auth.controller.ts

@Post('login/cedula')
async loginConCedula(@Body() { cedula }: { cedula: string }) {
  const user = await this.usersService.findBy(cedula);
  
  if (user.role !== ROLES.ESTUDIANTE) {
    throw new UnauthorizedException('Solo estudiantes pueden usar login con cédula');
  }
  
  return this.authService.generateJWT(user);
}
```

### 3. Crear Usuarios de Prueba

```bash
# Crear estudiante
POST /users
{
  "email": "juan.perez@ucv.ve",
  "username": "V28123456",
  "firstName": "Juan",
  "lastName": "Pérez",
  "phone": "+584121234567",
  "document_type": "CI",
  "document_number": "V28123456",
  "dateOfBirth": "2000-05-15",
  "city": "Caracas",
  "password": null,
  "role": "ESTUDIANTE",
  "semestre": 3,
  "esDelegado": true,
  "enRegimen": false
}

# Crear profesor
POST /users
{
  "email": "maria.gonzalez@ucv.ve",
  "username": "V10123456",
  "firstName": "María",
  "lastName": "González",
  "phone": "+584129876543",
  "document_type": "CI",
  "document_number": "V10123456",
  "dateOfBirth": "1980-03-20",
  "city": "Caracas",
  "password": "secure_password",
  "role": "PROFESOR"
}
```

### 4. Probar Flujo Completo

```bash
# 1. Login
POST /auth/login
Body: { "username": "V28123456", "password": "..." }
Response: { "accessToken": "..." }

# 2. Crear materia
POST /academico/materias
Headers: { "x_header_access_token": "<token>" }

# 3. Crear encuesta
POST /academico/encuestas
Headers: { "x_header_access_token": "<token>" }

# 4. Ver estadísticas
GET /academico/estadisticas/ranking
Headers: { "x_header_access_token": "<token>" }
```

---

## Documentación Actualizada

- ✅ [REFACTOR_SUMMARY.md](src/academico/REFACTOR_SUMMARY.md) - Resumen técnico de cambios
- ✅ Este archivo - Guía completa de refactorización
- ⚠️  [MODULO_ACADEMICO.md](MODULO_ACADEMICO.md) - **Necesita actualización**
- ⚠️  [CASOS_DE_USO.md](CASOS_DE_USO.md) - **Necesita actualización**
- ⚠️  [ejemplo-setup.http](ejemplo-setup.http) - **Necesita actualización**

---

## Compilación

✅ **Proyecto compila sin errores**

```bash
npm run build
# ✅ Build successful
```

---

## Contacto

Para dudas sobre la refactorización, revisar:
- [REFACTOR_SUMMARY.md](src/academico/REFACTOR_SUMMARY.md)
- Este archivo (REFACTORIZACION_COMPLETADA.md)
