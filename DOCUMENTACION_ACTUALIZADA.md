# Documentación Actualizada - Sistema de Evaluación de Profesores

## Resumen de Cambios

Este documento resume las actualizaciones realizadas a la documentación del sistema para reflejar la arquitectura refactorizada que reutiliza el `AuthModule` y `UsersModule` existentes.

---

## 📋 Archivos Actualizados

### 1. [MODULO_ACADEMICO.md](MODULO_ACADEMICO.md)

**Cambios principales:**

#### Entidades
- ✅ Eliminadas referencias a `EstudianteEntity` y `ProfesorEntity` separadas
- ✅ Documentado uso de `UsersEntity` unificada con roles `ESTUDIANTE` y `PROFESOR`
- ✅ Actualizado estructura de campos académicos (firstName/lastName en lugar de nombre/apellido)

#### Autenticación
- ✅ Eliminado endpoint `/academico/auth/login`
- ✅ Documentado uso de `/auth/login` existente
- ✅ Cambiado header de `Authorization: Bearer <token>` a `x_header_access_token: <token>`

#### Gestión de Usuarios
- ✅ Eliminados endpoints `/academico/estudiantes` y `/academico/profesores`
- ✅ Documentado uso de `/users` con filtros por `role`
- ✅ Actualizado formato de creación de usuarios con campo `role`

#### Nuevos Endpoints
- ✅ Agregado endpoint `GET /academico/materias/pendientes` para materias no evaluadas
- ✅ Agregado endpoint `GET /academico/materias/con-estado` para todas las materias con estado de evaluación

#### Ejemplos de Uso
- ✅ Actualizados todos los ejemplos curl con headers correctos
- ✅ Agregado ejemplo de filtrado de materias pendientes
- ✅ Actualizados flujos de trabajo para reflejar nueva arquitectura

---

### 2. [ejemplo-setup.http](ejemplo-setup.http)

**Cambios principales:**

#### Creación de Profesores
```http
# ANTES
POST /academico/profesores
{ "cedula": "...", "nombre": "...", "apellido": "..." }

# AHORA
POST /users
{ "cedula": "...", "firstName": "...", "lastName": "...", "role": "PROFESOR", "password": "..." }
```

#### Creación de Estudiantes
```http
# ANTES
POST /academico/estudiantes/bulk
[...]

# AHORA
POST /users (uno por uno)
{ "cedula": "...", "firstName": "...", "lastName": "...", "role": "ESTUDIANTE", "semestre": 3, ... }
```

#### Autenticación
```http
# ANTES
POST /academico/auth/login
{ "cedula": "V12345678" }

# AHORA
POST /auth/login
{ "username": "V12345678" }
```

#### Headers
```http
# ANTES
Authorization: Bearer {{token}}

# AHORA
x_header_access_token: {{token}}
```

#### Nuevos Endpoints
- ✅ Agregado `GET /academico/materias/pendientes`
- ✅ Agregado `GET /academico/materias/con-estado`
- ✅ Agregado `GET /users?role=PROFESOR`
- ✅ Agregado `GET /users?role=ESTUDIANTE`

---

### 3. [CASOS_DE_USO.md](CASOS_DE_USO.md)

**Cambios principales:**

#### Caso de Uso 1: Estudiante llena encuesta semanal
- ✅ Cambiado login de `/academico/auth/login` a `/auth/login`
- ✅ Agregado paso de "Ver materias pendientes" usando `/academico/materias/pendientes`
- ✅ Actualizado header de autenticación

#### Caso de Uso 2: Delegado consulta estadísticas
- ✅ Actualizados todos los headers a `x_header_access_token`

#### Caso de Uso 3: Administrador carga estudiantes
- ✅ Eliminado endpoint `/academico/estudiantes/bulk`
- ✅ Documentado uso de `POST /users` con role ESTUDIANTE
- ✅ Agregado verificación con `GET /users?role=ESTUDIANTE`

#### Caso de Uso 4: Coordinador asigna profesores
- ✅ Cambiado `POST /academico/profesores` a `POST /users` con role PROFESOR
- ✅ Actualizado verificación de asignación

#### Casos de Uso 5, 6, 7, 8, 9
- ✅ Actualizados todos los headers de autenticación
- ✅ Actualizados endpoints de login

---

## 🔑 Cambios Clave de Arquitectura

### Antes (Arquitectura Duplicada)
```
AuthModule existente
  └── /auth/login
  └── AuthGuard

AcademicoModule (DUPLICADO)
  └── AuthEstudianteService
  └── EstudianteAuthGuard
  └── /academico/auth/login
  └── EstudianteEntity
  └── ProfesorEntity
```

### Ahora (Arquitectura Unificada)
```
AuthModule existente (REUTILIZADO)
  └── /auth/login
  └── AuthGuard (usado por AcademicoModule)

UsersModule existente (REUTILIZADO)
  └── UsersEntity
      └── role: ESTUDIANTE | PROFESOR | ADMIN
      └── Campos académicos: semestre, esDelegado, enRegimen, etc.

AcademicoModule (SIMPLIFICADO)
  └── MateriaEntity → UsersEntity (profesor)
  └── EncuestaEntity → UsersEntity (estudiante y profesor)
  └── Estadísticas con UsersRepository
```

---

## 📊 Nuevas Funcionalidades Documentadas

### 1. Filtrado de Materias por Estado de Evaluación

**Endpoint 1:** `GET /academico/materias/pendientes`
- Retorna solo las materias que el estudiante NO ha evaluado esta semana
- Ideal para UI que muestra solo tareas pendientes

**Endpoint 2:** `GET /academico/materias/con-estado`
- Retorna todas las materias con flag `yaEvaluada`
- Permite mostrar materias completadas y pendientes con badges visuales

**Beneficio:** Previene duplicados y mejora UX mostrando solo lo relevante.

---

## 🔄 Guía de Migración para Desarrolladores Frontend

### Cambio 1: Login
```javascript
// ANTES
POST /academico/auth/login
body: { cedula: "V12345678" }

// AHORA
POST /auth/login
body: { username: "V12345678" }
```

### Cambio 2: Headers
```javascript
// ANTES
headers: { 'Authorization': `Bearer ${token}` }

// AHORA
headers: { 'x_header_access_token': token }
```

### Cambio 3: Obtener Materias para Evaluar
```javascript
// ANTES (obtener todas y filtrar en cliente)
GET /academico/materias
// Luego filtrar en JavaScript las ya evaluadas

// AHORA (backend filtra)
GET /academico/materias/pendientes?semanaNumero=5&año=2024&periodoAcademico=2024-2
// Ya viene filtrado, solo materias pendientes
```

### Cambio 4: Crear Usuarios
```javascript
// ANTES
POST /academico/estudiantes
body: { cedula, nombre, apellido, ... }

// AHORA
POST /users
body: { cedula, firstName, lastName, role: "ESTUDIANTE", ... }
```

---

## ✅ Validaciones Actualizadas

### Prevención de Duplicados
- ✅ Un estudiante NO puede crear múltiples encuestas para la misma materia en la misma semana
- ✅ Validado en [EncuestaService.create()](src/academico/services/encuesta.service.ts:45)
- ✅ Endpoints `/materias/pendientes` y `/con-estado` facilitan implementación en frontend

### Reglas de Negocio Vigentes
- ✅ Si `profesorAsistio = false`, entonces `clasesQueFalto > 0`
- ✅ Si `recuperoClase = 'si'`, debe proporcionar `fechaRecuperacion`
- ✅ Estudiantes en régimen deben responder preguntas de tutoría
- ✅ Solo materias con profesor asignado pueden ser evaluadas

---

## 📦 Documentos Complementarios

Para más detalles, consultar:

1. **[GUIA_ENCUESTAS.md](GUIA_ENCUESTAS.md)** - Guía completa del sistema de encuestas con:
   - Prevención de duplicados
   - Flujo completo en frontend
   - Ejemplos de componentes React
   - Casos de uso visuales

2. **[REFACTORIZACION_COMPLETADA.md](REFACTORIZACION_COMPLETADA.md)** - Detalles técnicos de la refactorización:
   - Cambios en entities
   - Migraciones SQL
   - Archivos eliminados (11 archivos)
   - Archivos modificados (15 archivos)

3. **[src/academico/REFACTOR_SUMMARY.md](src/academico/REFACTOR_SUMMARY.md)** - Resumen técnico con:
   - SQL de migración
   - Cambios en endpoints
   - Decisiones arquitectónicas

---

## 🚀 Estado del Proyecto

### ✅ Completado
- [x] Refactorización para usar AuthModule y UsersModule existentes
- [x] Eliminación de código duplicado (11 archivos)
- [x] Implementación de endpoints de filtrado de materias
- [x] Actualización de MODULO_ACADEMICO.md
- [x] Actualización de ejemplo-setup.http
- [x] Actualización de CASOS_DE_USO.md
- [x] Creación de GUIA_ENCUESTAS.md
- [x] Build exitoso sin errores

### ⏳ Pendiente
- [ ] Ejecutar migraciones de base de datos
- [ ] Pruebas end-to-end con datos reales
- [ ] Opcional: Crear endpoint `/auth/login/cedula` para login sin contraseña explícito

---

## 📞 Contacto

Para preguntas sobre la documentación actualizada o la arquitectura refactorizada, contactar al equipo de desarrollo.

---

**Última actualización:** 2025-11-08
**Build status:** ✅ Exitoso
**Archivos documentados:** 3
**Archivos de código refactorizados:** 15
**Archivos eliminados:** 11
