# Módulo Académico - Sistema de Evaluación de Profesores
## Escuela de Estadística - UCV

Este módulo implementa un sistema completo de evaluación de profesores para la Escuela de Estadística de la Universidad Central de Venezuela (UCV).

## Estructura Académica

### Ciclos Educativos
- **Propedéutico**: Curso preuniversitario (semestre 0)
- **Ciclo Básico**: Semestres 1-5
- **Ciencias Actuariales**: Semestres 6-10
- **Ciencias Estadísticas**: Semestres 6-10

### Régimen Académico
Los estudiantes que reprueban múltiples materias entran en "régimen" y se les asigna un tutor académico que debe acompañarlos semanalmente.

## Arquitectura del Módulo

### Entidades

#### UsersEntity (Estudiantes y Profesores)
El sistema reutiliza la entidad `UsersEntity` existente con roles `ESTUDIANTE` y `PROFESOR`.

```typescript
{
  id: uuid
  cedula: string (unique)
  firstName: string
  lastName: string
  email: string (unique)
  username: string
  password: string (nullable - estudiantes pueden hacer login solo con cédula)
  role: ROLES (ESTUDIANTE | PROFESOR | ADMIN | BASIC | CREATOR)

  // Campos académicos (solo para ESTUDIANTE)
  semestre: number (0-10)
  esDelegado: boolean
  enRegimen: boolean
  tutorAsignado: string
  activo: boolean
}
```

#### MateriaEntity
```typescript
{
  id: uuid
  codigo: string (unique)
  nombre: string
  ciclo: enum (Propedeutico, CicloBasico, CienciasActuariales, CienciasEstadisticas)
  semestre: number (0-10)
  activa: boolean
  profesor: UsersEntity (relación ManyToOne con role PROFESOR)
}
```

#### EncuestaEntity
```typescript
{
  id: uuid
  estudiante: UsersEntity (relación ManyToOne con role ESTUDIANTE)
  materia: MateriaEntity
  profesor: UsersEntity (relación ManyToOne con role PROFESOR)

  // Control de tiempo
  semanaNumero: number (1-16)
  año: number
  periodoAcademico: string

  // Evaluación del profesor
  profesorAsistio: boolean
  clasesQueFalto: number
  dioPlanevaluacion: enum (si, no, ya_lo_dio)
  entregoNotas: enum (si, no, no_aplica)
  recuperoClase: enum (si, no, no_aplica)
  fechaRecuperacion: date
  hizoCorrecciones: enum (si, no, no_aplica)
  denunciaComentario: text

  // Para estudiantes en régimen
  tutorAsignado: boolean
  tutorAcompaño: boolean
}
```

## API Endpoints

### Autenticación

El sistema reutiliza el **AuthModule existente** con el header `x_header_access_token`.

#### POST /auth/login
Login estándar (usuario/contraseña o cédula sin contraseña para estudiantes).

**Request:**
```json
{
  "username": "juan.perez",
  "password": "secret123"
}
// O para estudiantes sin contraseña:
{
  "username": "V12345678"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "username": "juan.perez",
    "role": "ESTUDIANTE"
  }
}
```

#### Autenticación en headers
Todos los endpoints protegidos usan:
```
x_header_access_token: <token>
```

---

### Usuarios (Estudiantes y Profesores)

El módulo académico utiliza el **UsersModule existente** para gestionar estudiantes y profesores.

#### POST /users
Crear un usuario (estudiante o profesor).

**Request para ESTUDIANTE:**
```json
{
  "cedula": "V12345678",
  "firstName": "Juan",
  "lastName": "Pérez",
  "email": "juan.perez@ucv.ve",
  "username": "juan.perez",
  "role": "ESTUDIANTE",
  "semestre": 3,
  "esDelegado": false,
  "enRegimen": false
}
```

**Request para PROFESOR:**
```json
{
  "cedula": "V98765432",
  "firstName": "María",
  "lastName": "González",
  "email": "maria.gonzalez@ucv.ve",
  "username": "maria.gonzalez",
  "password": "secure_password",
  "role": "PROFESOR"
}
```

#### GET /users
Listar todos los usuarios (con filtros por rol).

**Query params:**
- `role=ESTUDIANTE` - Solo estudiantes
- `role=PROFESOR` - Solo profesores

#### GET /users/:id
Obtener un usuario específico.

#### PATCH /users/:id
Actualizar un usuario.

#### DELETE /users/:id
Desactivar un usuario (soft delete con campo `activo`).

---

### Materias

#### POST /academico/materias
Crear una materia.

**Request:**
```json
{
  "codigo": "EST-101",
  "nombre": "Estadística I",
  "ciclo": "CicloBasico",
  "semestre": 1,
  "profesorId": "uuid-del-profesor"
}
```

#### GET /academico/materias
Listar todas las materias.

#### GET /academico/materias/ciclo/:ciclo
Filtrar materias por ciclo.

**Valores válidos:** `Propedeutico`, `CicloBasico`, `CienciasActuariales`, `CienciasEstadisticas`

#### GET /academico/materias/:id
Obtener una materia específica.

#### PATCH /academico/materias/:id
Actualizar una materia.

#### DELETE /academico/materias/:id
Desactivar una materia.

---

### Encuestas

#### POST /academico/encuestas
Crear evaluación semanal (requiere autenticación).

**Headers:**
```
x_header_access_token: <token>
```

**Request:**
```json
{
  "materiaId": "uuid",
  "semanaNumero": 5,
  "año": 2024,
  "periodoAcademico": "2024-2",
  "profesorAsistio": true,
  "clasesQueFalto": 0,
  "dioPlanevaluacion": "ya_lo_dio",
  "entregoNotas": "si",
  "recuperoClase": "no_aplica",
  "hizoCorrecciones": "si",
  "denunciaComentario": "El profesor es muy dedicado",
  "tutorAsignado": false,
  "tutorAcompaño": null
}
```

**Validaciones de negocio:**
- Un estudiante solo puede llenar UNA encuesta por materia por semana
- Si `profesorAsistio = false`, `clasesQueFalto` debe ser > 0
- Si `recuperoClase = 'si'`, debe proporcionar `fechaRecuperacion`
- Estudiantes en régimen deben responder preguntas de tutor

#### GET /academico/encuestas/mis-encuestas
Obtener todas las encuestas del estudiante actual.

**Headers:** `x_header_access_token: <token>`

#### GET /academico/encuestas/materia/:id
Obtener todas las encuestas de una materia.

**Headers:** `x_header_access_token: <token>`

#### GET /academico/encuestas/verificar
Verificar si ya llenó la encuesta de una materia en una semana específica.

**Headers:** `x_header_access_token: <token>`

**Query params:**
- `materiaId`: uuid
- `semanaNumero`: number
- `año`: number
- `periodoAcademico`: string

**Response:**
```json
{
  "yaLleno": true,
  "encuesta": { ... }
}
```

---

### Materias con Estado de Evaluación

#### GET /academico/materias/pendientes
Obtener solo las materias que el estudiante NO ha evaluado en la semana especificada.

**Headers:** `x_header_access_token: <token>`

**Query params:**
- `semanaNumero`: number
- `año`: number
- `periodoAcademico`: string

**Response:**
```json
[
  {
    "id": "uuid",
    "codigo": "EST-101",
    "nombre": "Estadística I",
    "ciclo": "CicloBasico",
    "semestre": 1,
    "profesor": {
      "id": "uuid",
      "firstName": "María",
      "lastName": "González"
    },
    "pendiente": true
  }
]
```

#### GET /academico/materias/con-estado
Obtener todas las materias del estudiante con estado de evaluación (ya evaluada o pendiente).

**Headers:** `x_header_access_token: <token>`

**Query params:**
- `semanaNumero`: number
- `año`: number
- `periodoAcademico`: string

**Response:**
```json
[
  {
    "id": "uuid",
    "codigo": "EST-101",
    "nombre": "Estadística I",
    "profesor": {
      "id": "uuid",
      "firstName": "María",
      "lastName": "González"
    },
    "yaEvaluada": true,
    "fechaEvaluacion": "2024-10-15T10:30:00",
    "encuestaId": "uuid"
  },
  {
    "id": "uuid",
    "codigo": "MAT-101",
    "nombre": "Cálculo I",
    "profesor": {...},
    "yaEvaluada": false,
    "fechaEvaluacion": null,
    "encuestaId": null
  }
]
```

---

### Estadísticas

Todas las estadísticas son públicas para estudiantes autenticados.

#### GET /academico/estadisticas/profesor/:id
Estadísticas completas de un profesor.

**Response:**
```json
{
  "profesor": {
    "id": "uuid",
    "nombre": "María",
    "apellido": "González",
    "email": "maria.gonzalez@ucv.ve"
  },
  "totalEncuestas": 120,
  "porcentajeAsistencia": 95.5,
  "porcentajePlanevaluacion": 100,
  "porcentajeEntregaNotas": 87.3,
  "porcentajeRecuperacionClases": 75.0,
  "porcentajeCorrecciones": 92.1,
  "totalDenuncias": 3,
  "tendenciaSemanal": [
    {
      "semana": 1,
      "año": 2024,
      "periodoAcademico": "2024-2",
      "encuestas": 15,
      "asistencia": 100
    },
    ...
  ]
}
```

#### GET /academico/estadisticas/materia/:id
Estadísticas de una materia específica.

**Response:**
```json
{
  "materia": {
    "id": "uuid",
    "codigo": "EST-101",
    "nombre": "Estadística I"
  },
  "profesor": {
    "id": "uuid",
    "nombre": "María",
    "apellido": "González"
  },
  "estadisticas": { ... }
}
```

#### GET /academico/estadisticas/ranking
Ranking general de profesores.

**Response:**
```json
[
  {
    "profesorId": "uuid",
    "nombreCompleto": "María González",
    "puntuacionPromedio": 92.5,
    "totalEncuestas": 120,
    "porcentajeAsistencia": 95.5
  },
  ...
]
```

**Fórmula de puntuación:**
```
puntuacion = (
  porcentajeAsistencia * 0.4 +
  porcentajePlanevaluacion * 0.2 +
  porcentajeEntregaNotas * 0.2 +
  porcentajeCorrecciones * 0.1 +
  porcentajeRecuperacionClases * 0.1
)
```

#### GET /academico/estadisticas/ciclo/:ciclo
Estadísticas de todas las materias de un ciclo.

**Valores válidos:** `Propedeutico`, `CicloBasico`, `CienciasActuariales`, `CienciasEstadisticas`

---

## Reglas de Negocio

### Encuestas

1. **Unicidad:** Un estudiante solo puede llenar una encuesta por materia por semana
2. **Asistencia:** Si el profesor no asistió, debe indicar cuántas clases faltó
3. **Recuperación:** Si recuperó una clase, debe proporcionar la fecha
4. **Estudiantes en régimen:** Deben responder las preguntas sobre tutorías
5. **Anonimato:** Las denuncias/comentarios son anónimas públicamente pero rastreables internamente

### Estadísticas

1. **Públicas:** Cualquier estudiante autenticado puede ver estadísticas
2. **Tiempo real:** Se calculan en el momento de la consulta
3. **Tendencias:** Agrupadas por semana académica
4. **Ranking:** Ponderación configurable de métricas

---

## Instalación y Configuración

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
Asegúrate de tener `JWT_SECRET` en tu archivo `.env`:

```env
JWT_SECRET=secret-key-ucv
```

### 3. Ejecutar migraciones
```bash
npm run m:gen:dev -- src/migrations/CreateAcademicoModule
npm run m:run:dev
```

### 4. Iniciar el servidor
```bash
npm run start:dev
```

---

## Ejemplo de Flujo de Uso

### 1. Cargar estudiantes desde CSV
```bash
POST /academico/estudiantes/bulk
```

### 2. Crear profesores y materias
```bash
POST /academico/profesores
POST /academico/materias
```

### 3. Estudiante hace login
```bash
POST /auth/login
{
  "username": "V12345678"
}
```

### 4. Ver materias pendientes de evaluación
```bash
GET /academico/materias/pendientes?semanaNumero=5&año=2024&periodoAcademico=2024-2
x_header_access_token: <token>
```

### 5. Estudiante llena encuesta semanal
```bash
POST /academico/encuestas
x_header_access_token: <token>
{
  "materiaId": "uuid",
  "semanaNumero": 5,
  "año": 2024,
  "periodoAcademico": "2024-2",
  ...
}
```

### 6. Ver estadísticas de un profesor
```bash
GET /academico/estadisticas/profesor/:id
x_header_access_token: <token>
```

### 7. Ver ranking general
```bash
GET /academico/estadisticas/ranking
x_header_access_token: <token>
```

---

## Seguridad

- **Autenticación JWT:** Todos los endpoints de lectura/escritura requieren token
- **Validación de datos:** Class-validator en todos los DTOs
- **Prevención de duplicados:** Validación de cédula y email únicos
- **Soft deletes:** No se eliminan registros, solo se marcan como inactivos
- **Anonimato controlado:** Denuncias visibles públicamente sin ID del estudiante

---

## Testing

### Ejemplo con Postman/curl

```bash
# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"V12345678"}'

# Ver materias pendientes
curl -X GET "http://localhost:3000/academico/materias/pendientes?semanaNumero=5&año=2024&periodoAcademico=2024-2" \
  -H "x_header_access_token: <token>"

# Crear encuesta
curl -X POST http://localhost:3000/academico/encuestas \
  -H "x_header_access_token: <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "materiaId": "uuid",
    "semanaNumero": 5,
    "año": 2024,
    "periodoAcademico": "2024-2",
    "profesorAsistio": true,
    "clasesQueFalto": 0,
    "dioPlanevaluacion": "si",
    "entregoNotas": "si",
    "recuperoClase": "no_aplica",
    "hizoCorrecciones": "si"
  }'

# Ver estadísticas
curl -X GET http://localhost:3000/academico/estadisticas/profesor/uuid \
  -H "x_header_access_token: <token>"
```

---

## Próximas Mejoras

- [ ] Exportar reportes en PDF/Excel
- [ ] Notificaciones por email a delegados
- [ ] Dashboard visual con gráficas
- [ ] Sistema de comentarios moderados
- [ ] Integración con sistema de horarios
- [ ] API para aplicación móvil

---

## Soporte

Para problemas o sugerencias, contactar al equipo de desarrollo de la Escuela de Estadística UCV.
