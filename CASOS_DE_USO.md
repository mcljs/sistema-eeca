# Casos de Uso - Sistema de Evaluación de Profesores
## Escuela de Estadística UCV

Este documento describe los flujos de trabajo típicos del sistema.

---

## Caso de Uso 1: Estudiante llena encuesta semanal

### Actor
Estudiante regular de la Escuela de Estadística

### Precondiciones
- El estudiante está registrado en el sistema
- Conoce su cédula de identidad
- Está cursando al menos una materia
- Es semana de evaluación (1-16 del semestre)

### Flujo Normal

1. **Login**
   ```bash
   POST /auth/login
   {
     "username": "V28123456"
   }
   ```
   Sistema devuelve token JWT

2. **Ver materias pendientes de evaluación**
   ```bash
   GET /academico/materias/pendientes?semanaNumero=5&año=2024&periodoAcademico=2024-2
   x_header_access_token: <token>
   ```
   El sistema muestra solo las materias que el estudiante NO ha evaluado esta semana

3. **Verificar si ya llenó la encuesta (opcional)**
   ```bash
   GET /academico/encuestas/verificar?materiaId=abc-123&semanaNumero=5&año=2024&periodoAcademico=2024-2
   x_header_access_token: <token>
   ```
   Sistema responde: `{ "yaLleno": false }`

4. **Llenar encuesta**
   ```bash
   POST /academico/encuestas
   x_header_access_token: <token>
   {
     "materiaId": "abc-123",
     "semanaNumero": 5,
     "año": 2024,
     "periodoAcademico": "2024-2",
     "profesorAsistio": true,
     "clasesQueFalto": 0,
     "dioPlanevaluacion": "ya_lo_dio",
     "entregoNotas": "si",
     "recuperoClase": "no_aplica",
     "hizoCorrecciones": "si",
     "denunciaComentario": "Excelente profesor"
   }
   ```

5. **Confirmación**
   Sistema guarda la encuesta y responde con los datos guardados

### Flujos Alternativos

**A1: Ya llenó la encuesta esta semana**
- En paso 3, sistema responde `{ "yaLleno": true, "encuesta": {...} }`
- No puede crear otra encuesta para la misma materia y semana

**A2: Profesor faltó a clase**
```json
{
  "profesorAsistio": false,
  "clasesQueFalto": 2,
  // ... resto de campos
}
```

**A3: Estudiante en régimen**
```json
{
  // ... campos normales
  "tutorAsignado": true,
  "tutorAcompaño": true
}
```

---

## Caso de Uso 2: Delegado consulta estadísticas

### Actor
Estudiante delegado de clase

### Precondiciones
- Es delegado (`esDelegado: true`)
- Tiene token válido

### Flujo Normal

1. **Ver ranking de profesores**
   ```bash
   GET /academico/estadisticas/ranking
   x_header_access_token: <token>
   ```

2. **Ver estadísticas detalladas de un profesor**
   ```bash
   GET /academico/estadisticas/profesor/xyz-789
   x_header_access_token: <token>
   ```
   Recibe:
   - Porcentaje de asistencia
   - Cumplimiento de plan de evaluación
   - Entrega de notas
   - Tendencia semanal
   - Total de denuncias

3. **Ver estadísticas por ciclo**
   ```bash
   GET /academico/estadisticas/ciclo/CicloBasico
   x_header_access_token: <token>
   ```

4. **Compartir resultados con compañeros**
   - Usa los datos para informar en reuniones de delegados

---

## Caso de Uso 3: Administrador carga estudiantes al inicio del semestre

### Actor
Administrador del sistema / Personal académico

### Precondiciones
- Tiene acceso al endpoint de bulk
- Tiene archivo CSV/JSON con datos de estudiantes

### Flujo Normal

1. **Crear estudiantes uno por uno**
   ```bash
   POST /users
   {
     "cedula": "V28123456",
     "firstName": "Juan",
     "lastName": "Pérez",
     "email": "juan.perez@ucv.ve",
     "username": "juan.perez",
     "role": "ESTUDIANTE",
     "semestre": 3,
     "esDelegado": true,
     "enRegimen": false
   }
   ```

2. **O usar script para carga masiva**
   - Crear script que itere sobre CSV/Excel
   - Llamar a POST /users por cada estudiante
   - Manejar errores de duplicados

3. **Verificar creación**
   ```bash
   GET /users?role=ESTUDIANTE
   x_header_access_token: <token-admin>
   ```

---

## Caso de Uso 4: Coordinador asigna profesores a materias

### Actor
Coordinador académico

### Precondiciones
- Tiene profesores creados en el sistema
- Conoce la carga académica del semestre

### Flujo Normal

1. **Crear profesor nuevo**
   ```bash
   POST /users
   {
     "cedula": "V10123456",
     "firstName": "Luis",
     "lastName": "Martínez",
     "email": "luis.martinez@ucv.ve",
     "username": "luis.martinez",
     "password": "profesor123",
     "role": "PROFESOR"
   }
   ```

2. **Crear materia y asignar profesor**
   ```bash
   POST /academico/materias
   {
     "codigo": "EST-101",
     "nombre": "Estadística I",
     "ciclo": "CicloBasico",
     "semestre": 1,
     "profesorId": "uuid-del-profesor"
   }
   ```

3. **Verificar asignación**
   ```bash
   GET /academico/materias
   x_header_access_token: <token>
   ```
   Debe mostrar la materia con el profesor asignado

---

## Caso de Uso 5: Estudiante en régimen reporta seguimiento de tutor

### Actor
Estudiante en régimen académico

### Precondiciones
- Estudiante tiene `enRegimen: true`
- Tiene tutor asignado

### Flujo Normal

1. **Login normal**
   ```bash
   POST /auth/login
   { "username": "V27345678" }
   ```

2. **Llenar encuesta con info de tutoría**
   ```bash
   POST /academico/encuestas
   x_header_access_token: <token>
   {
     "materiaId": "abc-123",
     "semanaNumero": 5,
     // ... campos normales
     "tutorAsignado": true,
     "tutorAcompaño": true
   }
   ```

### Flujos Alternativos

**A1: No le han asignado tutor aún**
```json
{
  "tutorAsignado": false,
  "tutorAcompaño": null
}
```

**A2: Tutor asignado pero no acompañó esta semana**
```json
{
  "tutorAsignado": true,
  "tutorAcompaño": false
}
```

---

## Caso de Uso 6: Dirección de la Escuela revisa desempeño

### Actor
Director o Subdirector de la Escuela

### Precondiciones
- Tiene credenciales de acceso
- Es final de periodo académico

### Flujo Normal

1. **Ver ranking completo**
   ```bash
   GET /academico/estadisticas/ranking
   x_header_access_token: <token>
   ```
   Recibe lista ordenada de profesores por puntuación

2. **Revisar profesores con bajo desempeño**
   - Filtrar profesores con puntuación < 70

3. **Ver detalles de un profesor específico**
   ```bash
   GET /academico/estadisticas/profesor/xyz
   x_header_access_token: <token>
   ```

4. **Revisar denuncias**
   - Si `totalDenuncias > 5`, revisar comentarios
   - Acceso a encuestas completas para investigación

5. **Tomar decisiones**
   - Reuniones con profesores de bajo desempeño
   - Reconocimientos a profesores destacados
   - Ajustes en carga académica

---

## Caso de Uso 7: Estudiante reporta profesor que faltó y no recuperó

### Actor
Estudiante afectado por inasistencias

### Flujo Normal

1. **Login**
   ```bash
   POST /auth/login
   { "username": "V28123456" }
   ```

2. **Llenar encuesta reportando falta**
   ```bash
   POST /academico/encuestas
   x_header_access_token: <token>
   {
     "materiaId": "abc-123",
     "semanaNumero": 5,
     "profesorAsistio": false,
     "clasesQueFalto": 2,
     "dioPlanevaluacion": "ya_lo_dio",
     "entregoNotas": "no_aplica",
     "recuperoClase": "no",
     "fechaRecuperacion": null,
     "hizoCorrecciones": "no_aplica",
     "denunciaComentario": "Profesor faltó lunes y miércoles sin avisar. No ha recuperado clases."
   }
   ```

3. **Sistema registra**
   - Reduce porcentaje de asistencia del profesor
   - Reduce porcentaje de recuperación
   - Incrementa contador de denuncias

4. **Estadísticas públicas se actualizan**
   - Otros estudiantes pueden ver el bajo desempeño
   - La dirección puede tomar acción

---

## Caso de Uso 8: Profesor recupera clase pendiente

### Actor
Estudiante que asiste a recuperación

### Flujo Normal

1. **Llenar encuesta indicando recuperación**
   ```bash
   POST /academico/encuestas
   x_header_access_token: <token>
   {
     "materiaId": "abc-123",
     "semanaNumero": 6,
     "profesorAsistio": true,
     "clasesQueFalto": 0,
     "recuperoClase": "si",
     "fechaRecuperacion": "2024-10-15",
     "denunciaComentario": "Profesor recuperó clase del lunes pasado"
   }
   ```

2. **Sistema actualiza estadísticas**
   - Incrementa porcentaje de recuperación
   - Mejora puntuación general del profesor

---

## Caso de Uso 9: Exportar reporte del semestre (futuro)

### Actor
Administrador

### Precondiciones
- Final del periodo académico

### Flujo Normal

1. **Solicitar reporte completo**
   ```bash
   GET /academico/estadisticas/reporte?periodo=2024-2&formato=pdf
   x_header_access_token: <token>
   ```
   **Nota:** Este endpoint aún no está implementado (futuro)

2. **Sistema genera PDF con:**
   - Ranking completo
   - Gráficas de tendencias
   - Estadísticas por ciclo
   - Resumen de denuncias

3. **Descarga y archiva**
   - Guarda para registros históricos

---

## Reglas de Negocio Aplicadas

### RN1: Unicidad de encuesta
- Un estudiante no puede llenar más de una encuesta por materia por semana
- Validado en: [EncuestaService.create()](src/academico/services/encuesta.service.ts:37)

### RN2: Coherencia de asistencia
- Si `profesorAsistio = false`, entonces `clasesQueFalto > 0`
- Si `profesorAsistio = true`, entonces `clasesQueFalto = 0`
- Validado en: [EncuestaService.create()](src/academico/services/encuesta.service.ts:50)

### RN3: Recuperación con fecha
- Si `recuperoClase = 'si'`, debe proporcionar `fechaRecuperacion`
- Validado en: [EncuestaService.create()](src/academico/services/encuesta.service.ts:58)

### RN4: Estudiantes en régimen
- Si `estudiante.enRegimen = true`, debe responder preguntas de tutoría
- Validado en: [EncuestaService.create()](src/academico/services/encuesta.service.ts:63)

### RN5: Materia con profesor
- Solo se pueden crear encuestas para materias con profesor asignado
- Validado en: [EncuestaService.create()](src/academico/services/encuesta.service.ts:29)

### RN6: Cálculo de ranking
- Ponderación: 40% asistencia, 20% plan, 20% notas, 10% correcciones, 10% recuperación
- Implementado en: [EstadisticasService.getRanking()](src/academico/services/estadisticas.service.ts:196)

---

## Próximos Casos de Uso a Implementar

- [ ] Notificación automática a delegados semanalmente
- [ ] Alertas cuando un profesor baja de 70% de puntuación
- [ ] Sistema de respuesta del profesor a denuncias
- [ ] Moderación de comentarios inapropiados
- [ ] Exportación de reportes en Excel
- [ ] Dashboard visual con gráficas
- [ ] Integración con sistema de horarios
- [ ] Historial de evaluaciones por periodo académico

---

## Contacto

Para reportar bugs o sugerir mejoras, contactar al equipo de desarrollo.
