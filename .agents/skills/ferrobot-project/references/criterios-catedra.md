# Pautas y Criterios de Evaluación — Taller de Integración (UADER | FCyT)

> Fuente oficial: `TALLER INTEGRACIÓN. Puntos y criterios.pdf` (6 páginas).

---

## 1. Docentes Evaluadores

| Docente | Correo |
|---|---|
| Mg. Diaz Santiago R. (Responsable de Cátedra) | `diaz.santiago@uader.edu.ar` |
| An. Rios Nuñez Marcos Elias (JTP) | `rios.marcos@uader.edu.ar` |
| Lic. Arrejin Martin (JTP) | `arrejin.martin@uader.edu.ar` |

---

## 2. Instancias y Reglas de la Evaluación Final del Software

- **Requisito previo:** tener aprobada la regularidad (examen escrito/oral + revisión del informe) y la nota cargada en **SIU GUARANÍ**.
- **Cuándo:** durante períodos del año académico **excluyendo** períodos de mesas finales.
- **Dónde y quiénes:** presencial en **sede central Oro Verde** (virtual solo por excepción del evaluador). **Es indispensable que esté el grupo completo**; si falta un integrante, se puede evaluar pero **no se emite dictamen de aprobado** aunque el software cumpla todo.
- **Nivel de completitud exigido:** software al **95%–100%** con **todos los módulos desarrollados** y listos para demostrar.
- **Dictamen:** un solo docente evaluador puede aprobar o desaprobar (decisión inapelable). Si faltan requisitos, se emite dictamen fundado y el grupo debe solicitar nueva instancia de revisión.
- **Regla de ejecución local (eliminatoria):**
  - Debe funcionar **local en la PC de un integrante** (no se exige despliegue productivo).
  - Si **cualquier módulo falla** por depender de internet, correo electrónico u otro servicio externo, el grupo **no aprueba** ese dictamen.
- **Defensa oral / teoría:** el informe no debe contener explicaciones teóricas de relleno; las justificaciones técnicas y teóricas se preguntan oralmente en la presentación.
- **Criterio sobre el MER:** debe reflejar únicamente los **datos del negocio**, dejando afuera tablas auxiliares creadas automáticamente por frameworks.

---

## 3. Checklist Obligatorio de Requisitos Mínimos de Cátedra

Estos **6 requisitos mínimos** son obligatorios e indispensables para aprobar, y se **suman** a todos los requerimientos funcionales y no funcionales del informe del grupo:

1. **Módulo de Backups**
   - Interfaz gráfica **o consola** (CLI) para generar copias de seguridad de:
     - la **base de datos**, y
     - los **archivos de configuración** necesarios para levantar la instancia en producción ante una falla.
   - Recomendación: probar también la **restauración** completa antes de la defensa.
2. **Módulo de Reportes**
   - Al menos **3 reportes distintos** exportables a **Excel (`.xls`/`.xlsx`) o `.csv`** con **formato limpio y logo**.
   - En Ferretería POS (según informe): (1) Ventas por período, (2) Reposición a proveedores, (3) Inventario valorado.
   - *Nota técnica:* un `.csv` plano no incrusta imágenes; para cumplir literalmente con **"formato limpio y logo"**, exportar en **`.xlsx`** (con logo embebido, columnas formateadas y totales) y opcionalmente ofrecer también `.csv`.
3. **Módulo de Ayuda / Documentación**
   - **Guía funcional integrada dentro del sistema** (accesible desde la propia aplicación).
4. **Archivo `README.md`**
   - En el repositorio Git, explicando **paso a paso** la puesta en marcha en `DEV` (y `PROD` si aplica), variables de entorno, versiones de librerías/runtime, seeds y comandos.
5. **Datos de Prueba (Seeders / Scripts)**
   - **Inserción masiva y considerable** de datos realistas de ferretería (nunca `"aaaa"` ni `"prod1"`).
   - Debe permitir al docente probar **altas, bajas lógicas y modificaciones** en vivo durante la evaluación, con datos coherentes con cada campo de formulario y la temática del rubro.
6. **Subir el proyecto a Git de la cátedra**
   - Solicitar acceso al repositorio institucional de la cátedra (donde se alojan los proyectos promocionados) y subir el proyecto completo.
