# Torneos

Crea y administra las temporadas, categorías y calendarios de la liga.

**Ruta:** Panel de Control → menú lateral → **Torneos**

---

## Vista general

La pantalla **Torneos y Temporadas** reúne los torneos dados de alta en la liga:

![Lista de Torneos y Temporadas](assets/ligametepec/torneos/01-lista-torneos.png)

1. **+ Nuevo Torneo** — Abre el formulario de creación.
2. **Tarjeta del torneo** — Resume nombre, formato (*Liga* o *Copa*), periodo, categoría (por ejemplo, `1ra Fuerza`) y estado actual.

### Estados posibles

| Estado | Significado |
|---|---|
| **EN BORRADOR** | En preparación; aún admite eliminarse. |
| **REGISTROS CERRADOS** | Inscripción de equipos cerrada. |
| **EN CURSO** | Competencia activa. |
| **CONCLUIDO** | Torneo finalizado. |

---

## Crear un torneo

Haz clic en **+ Nuevo Torneo** y llena los campos del formulario **Crear Nuevo Torneo**:

![Formulario Crear Nuevo Torneo](assets/ligametepec/torneos/02-nuevo-torneo-modal.png)

* **Nombre del Torneo** *(obligatorio)* — Ejemplo: `Torneo Apertura 2026`.
* **Formato / Tipo de Torneo** *(obligatorio)*:
  * **Torneo de Liga:** fase regular todos contra todos, seguida de división en Campeonato / Permanencia.
  * **Torneo de Copa:** eliminación directa por llaves.
* **Categorías / Divisiones** *(opcional)* — Elige **1ra Fuerza**, **2da Fuerza** o **3ra Fuerza**.
  * Sin selección, se asigna la categoría **Única**.
  * Con varias selecciones, se crea un torneo independiente por cada división (por ejemplo, `Torneo Apertura 2026 - 1ra Fuerza`).
* **Fecha de Inicio** y **Fecha de Término** *(obligatorias)*.

Al terminar, confirma el guardado del formulario.

{% hint style="info" %}
Puedes crear el torneo antes de inscribir equipos. Para dar de alta equipos nuevos en la liga, consulta [Equipos](equipos.md).
{% endhint %}

---

## Detalle del torneo

Selecciona cualquier tarjeta para administrar ese torneo:

* Inscribir o retirar equipos participantes.
* Programar jornadas y partidos.
* Consultar el cuadro de eliminación directa (en torneos de copa o con liguilla).
* Actualizar el estado del torneo.

---

## Eliminar un torneo

Únicamente los torneos en **EN BORRADOR** muestran el ícono de papelera junto al estado:

1. Pulsa la papelera del torneo correspondiente.
2. Confirma la acción en el diálogo.

{% hint style="danger" %}
Esta operación es **irreversible**: borra las categorías y todos los datos vinculados al torneo.
{% endhint %}
