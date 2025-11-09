# Guía Completa: Sistema de Encuestas

## Cómo Funciona el Sistema

### 1. Prevención de Duplicados ✅

**Regla:** Un estudiante **NO puede** crear múltiples encuestas para la misma materia en la misma semana.

**Validación automática en:**
[EncuestaService.create()](src/academico/services/encuesta.service.ts:45)

```typescript
// Si el estudiante ya llenó la encuesta, lanza error:
throw new BadRequestException(
  `Ya llenaste la encuesta de ${materia.nombre} para la semana ${createDto.semanaNumero}`
);
```

**Ejemplo:**
```bash
# Primera encuesta - ✅ Se crea exitosamente
POST /academico/encuestas
{
  "materiaId": "abc-123",
  "semanaNumero": 5,
  "año": 2024,
  "periodoAcademico": "2024-2",
  ...
}

# Segunda encuesta de la MISMA materia y semana - ❌ ERROR
POST /academico/encuestas
{
  "materiaId": "abc-123",  # MISMA materia
  "semanaNumero": 5,       # MISMA semana
  "año": 2024,
  "periodoAcademico": "2024-2",
  ...
}

Response: 400 Bad Request
{
  "message": "Ya llenaste la encuesta de Estadística I para la semana 5"
}
```

---

## 2. Nuevos Endpoints para Filtrar Materias

### A) Materias PENDIENTES (solo las que NO has evaluado)

```bash
GET /academico/materias/pendientes?semanaNumero=5&año=2024&periodoAcademico=2024-2
Headers: { "x_header_access_token": "<token>" }
```

**Response:**
```json
[
  {
    "id": "uuid-1",
    "codigo": "EST-101",
    "nombre": "Estadística I",
    "ciclo": "CicloBasico",
    "semestre": 1,
    "profesor": {
      "id": "uuid-prof-1",
      "firstName": "María",
      "lastName": "González"
    },
    "pendiente": true,
    "mensaje": "Aún no has evaluado esta materia esta semana"
  },
  {
    "id": "uuid-2",
    "codigo": "MAT-101",
    "nombre": "Cálculo I",
    ...
  }
]
```

**✅ Ventaja:** El frontend solo muestra materias que el estudiante NO ha evaluado todavía.

---

### B) Materias CON ESTADO (todas, marcando cuáles ya evaluaste)

```bash
GET /academico/materias/con-estado?semanaNumero=5&año=2024&periodoAcademico=2024-2
Headers: { "x_header_access_token": "<token>" }
```

**Response:**
```json
[
  {
    "id": "uuid-1",
    "codigo": "EST-101",
    "nombre": "Estadística I",
    "ciclo": "CicloBasico",
    "semestre": 1,
    "profesor": {
      "id": "uuid-prof-1",
      "nombre": "María González"
    },
    "yaEvaluada": true,              // ✅ Ya la evaluó
    "fechaEvaluacion": "2024-10-15T10:30:00",
    "encuestaId": "uuid-encuesta-1"
  },
  {
    "id": "uuid-2",
    "codigo": "MAT-101",
    "nombre": "Cálculo I",
    "ciclo": "CicloBasico",
    "semestre": 1,
    "profesor": {
      "id": "uuid-prof-2",
      "nombre": "Roberto Gutiérrez"
    },
    "yaEvaluada": false,             // ❌ Aún no la evaluó
    "fechaEvaluacion": null,
    "encuestaId": null
  }
]
```

**✅ Ventaja:** El frontend puede mostrar:
- Badge "✅ Evaluada" en materias ya llenadas
- Botón "Evaluar ahora" solo en pendientes
- Fecha de cuándo la evaluó

---

## 3. Flujo Completo en el Frontend

### Opción 1: Mostrar SOLO Pendientes (Recomendado)

```javascript
// 1. Obtener materias pendientes de esta semana
const response = await fetch('/academico/materias/pendientes?semanaNumero=5&año=2024&periodoAcademico=2024-2', {
  headers: { 'x_header_access_token': token }
});

const materiasPendientes = await response.json();

// 2. Mostrar en UI
materiasPendientes.forEach(materia => {
  mostrarTarjeta({
    titulo: materia.nombre,
    profesor: `${materia.profesor.firstName} ${materia.profesor.lastName}`,
    boton: "Evaluar ahora" // Solo aparece porque está pendiente
  });
});

// 3. Al hacer clic, crear encuesta
const crearEncuesta = async (materiaId) => {
  await fetch('/academico/encuestas', {
    method: 'POST',
    headers: {
      'x_header_access_token': token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      materiaId,
      semanaNumero: 5,
      año: 2024,
      periodoAcademico: '2024-2',
      profesorAsistio: true,
      ...
    })
  });
  
  // 4. Recargar lista (ahora esa materia NO aparecerá)
  recargarMateriasPendientes();
};
```

---

### Opción 2: Mostrar TODAS con Estado

```javascript
// 1. Obtener todas las materias con estado
const response = await fetch('/academico/materias/con-estado?semanaNumero=5&año=2024&periodoAcademico=2024-2', {
  headers: { 'x_header_access_token': token }
});

const materiasConEstado = await response.json();

// 2. Renderizar con estados visuales
materiasConEstado.forEach(materia => {
  if (materia.yaEvaluada) {
    mostrarTarjeta({
      titulo: materia.nombre,
      badge: "✅ Evaluada",
      fecha: materia.fechaEvaluacion,
      boton: null, // NO mostrar botón "Evaluar"
      color: "verde" // Indicador visual
    });
  } else {
    mostrarTarjeta({
      titulo: materia.nombre,
      badge: "⏳ Pendiente",
      boton: "Evaluar ahora",
      color: "gris"
    });
  }
});
```

---

## 4. Verificar Estado Antes de Crear

```javascript
// Antes de mostrar formulario, verificar si ya llenó
const verificar = async (materiaId) => {
  const response = await fetch(
    `/academico/encuestas/verificar?materiaId=${materiaId}&semanaNumero=5&año=2024&periodoAcademico=2024-2`,
    { headers: { 'x_header_access_token': token } }
  );
  
  const { yaLleno, encuesta } = await response.json();
  
  if (yaLleno) {
    mostrarMensaje(`Ya evaluaste esta materia el ${encuesta.createdAt}`);
    return false; // NO permitir crear nueva encuesta
  }
  
  return true; // Puede crear encuesta
};

// Uso
if (await verificar(materiaId)) {
  mostrarFormularioEncuesta(materiaId);
} else {
  bloquearFormulario();
}
```

---

## 5. Casos de Uso Visuales

### Escenario 1: Lunes (inicio de semana)

**Pantalla del estudiante:**
```
📋 Materias Pendientes de Evaluación - Semana 5

┌─────────────────────────────────────────┐
│ Estadística I                           │
│ Prof. María González                    │
│ [Evaluar ahora] ⏳ Pendiente           │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Cálculo I                               │
│ Prof. Roberto Gutiérrez                 │
│ [Evaluar ahora] ⏳ Pendiente           │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Probabilidad I                          │
│ Prof. Carmen Díaz                       │
│ [Evaluar ahora] ⏳ Pendiente           │
└─────────────────────────────────────────┘
```

---

### Escenario 2: Miércoles (ya evaluó algunas)

**Pantalla del estudiante:**
```
📋 Materias Pendientes de Evaluación - Semana 5

┌─────────────────────────────────────────┐
│ Cálculo I                               │
│ Prof. Roberto Gutiérrez                 │
│ [Evaluar ahora] ⏳ Pendiente           │
└─────────────────────────────────────────┘

═══════════════════════════════════════════

✅ Materias Ya Evaluadas

┌─────────────────────────────────────────┐
│ Estadística I                           │
│ Prof. María González                    │
│ ✅ Evaluada (2024-10-14 10:30)         │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Probabilidad I                          │
│ Prof. Carmen Díaz                       │
│ ✅ Evaluada (2024-10-15 15:45)         │
└─────────────────────────────────────────┘
```

---

### Escenario 3: Viernes (todas evaluadas)

**Pantalla del estudiante:**
```
📋 Materias Pendientes de Evaluación - Semana 5

🎉 ¡Excelente! Ya evaluaste todas tus materias esta semana.

═══════════════════════════════════════════

✅ Materias Evaluadas (3/3)

┌─────────────────────────────────────────┐
│ Estadística I                           │
│ ✅ Evaluada (2024-10-14 10:30)         │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Cálculo I                               │
│ ✅ Evaluada (2024-10-16 09:15)         │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Probabilidad I                          │
│ ✅ Evaluada (2024-10-15 15:45)         │
└─────────────────────────────────────────┘

[Ver Estadísticas]
```

---

## 6. Protección en el Backend

### ¿Qué pasa si intento crear múltiples encuestas?

```bash
# Intento 1 - ✅ Éxito
POST /academico/encuestas
{ "materiaId": "abc", "semanaNumero": 5, ... }

Response: 201 Created
{
  "id": "encuesta-uuid",
  "createdAt": "2024-10-14T10:30:00",
  ...
}

# Intento 2 (misma materia y semana) - ❌ Error
POST /academico/encuestas
{ "materiaId": "abc", "semanaNumero": 5, ... }

Response: 400 Bad Request
{
  "statusCode": 400,
  "message": "Ya llenaste la encuesta de Estadística I para la semana 5",
  "error": "Bad Request"
}
```

---

## 7. Resumen de Endpoints

### Para el Estudiante

```bash
# 1. Ver solo materias que NO ha evaluado
GET /academico/materias/pendientes?semanaNumero=5&año=2024&periodoAcademico=2024-2
Headers: { "x_header_access_token": "<token>" }

# 2. Ver todas las materias con estado (evaluada/pendiente)
GET /academico/materias/con-estado?semanaNumero=5&año=2024&periodoAcademico=2024-2
Headers: { "x_header_access_token": "<token>" }

# 3. Verificar si ya llenó una materia específica
GET /academico/encuestas/verificar?materiaId=abc&semanaNumero=5&año=2024&periodoAcademico=2024-2
Headers: { "x_header_access_token": "<token>" }

# 4. Crear encuesta (solo si NO existe)
POST /academico/encuestas
Headers: { "x_header_access_token": "<token>" }
Body: { ... }

# 5. Ver sus encuestas pasadas
GET /academico/encuestas/mis-encuestas
Headers: { "x_header_access_token": "<token>" }
```

---

## 8. Recomendaciones para el Frontend

### ✅ Mejor UX

1. **Usar `/materias/pendientes`** para mostrar solo lo que falta
2. **Recargar lista** después de crear encuesta
3. **Mostrar progreso:** "Has evaluado 2 de 5 materias"
4. **Deshabilitar botón** si ya evaluó
5. **Mostrar timestamp** de cuándo evaluó

### ❌ Evitar

1. NO confiar solo en el frontend (el backend valida)
2. NO permitir editar encuestas ya creadas
3. NO mostrar todas las materias si ya las evaluó

---

## 9. Ejemplo de Componente React

```jsx
function EncuestasSemanales() {
  const [materias, setMaterias] = useState([]);
  const semana = 5;
  const año = 2024;
  const periodo = "2024-2";

  useEffect(() => {
    // Opción 1: Solo pendientes
    fetch(`/academico/materias/pendientes?semanaNumero=${semana}&año=${año}&periodoAcademico=${periodo}`, {
      headers: { 'x_header_access_token': token }
    })
    .then(res => res.json())
    .then(data => setMaterias(data));
  }, []);

  const handleEvaluar = async (materiaId) => {
    const formData = { /* datos del formulario */ };
    
    try {
      await fetch('/academico/encuestas', {
        method: 'POST',
        headers: {
          'x_header_access_token': token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          materiaId,
          semanaNumero: semana,
          año,
          periodoAcademico: periodo,
          ...formData
        })
      });

      // Recargar materias pendientes (la evaluada ya no aparecerá)
      recargarMaterias();
      alert('¡Encuesta enviada exitosamente!');
    } catch (error) {
      alert('Ya evaluaste esta materia');
    }
  };

  return (
    <div>
      <h2>Materias Pendientes - Semana {semana}</h2>
      {materias.length === 0 ? (
        <p>🎉 ¡Ya evaluaste todas tus materias!</p>
      ) : (
        materias.map(materia => (
          <MateriaCard
            key={materia.id}
            materia={materia}
            onEvaluar={() => handleEvaluar(materia.id)}
          />
        ))
      )}
    </div>
  );
}
```

---

## 10. Validaciones del Sistema

### Validación 1: Unicidad ✅
**Un estudiante NO puede crear dos encuestas para la misma materia en la misma semana**

### Validación 2: Estudiante Activo ✅
**Solo estudiantes activos pueden crear encuestas**

### Validación 3: Materia Activa ✅
**Solo materias activas pueden ser evaluadas**

### Validación 4: Profesor Asignado ✅
**La materia debe tener profesor asignado**

### Validación 5: Lógica de Negocio ✅
- Si `profesorAsistio = false`, entonces `clasesQueFalto > 0`
- Si `recuperoClase = 'si'`, debe proporcionar `fechaRecuperacion`
- Estudiantes en régimen deben responder preguntas de tutoría

---

## Conclusión

El sistema **garantiza** que:
1. ✅ Un estudiante NO puede duplicar encuestas
2. ✅ El frontend puede filtrar materias ya evaluadas
3. ✅ Se valida en backend (no solo frontend)
4. ✅ Se proporciona feedback claro al usuario

**Usa los nuevos endpoints** `/materias/pendientes` o `/materias/con-estado` para una mejor experiencia de usuario.
