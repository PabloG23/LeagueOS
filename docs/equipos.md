# Gestión de Equipos

Da de alta los clubes de la liga, administra sus plantillas y genera credenciales en PDF.

**Ruta:** Panel de Control → menú lateral → **Equipos**

---

## Directorio general

La pantalla **Directorio General de Equipos** agrupa los clubes en dos bloques: **Activos** (habilitados para competir) e **Inactivos** (en pausa, con historial conservado y botón **Reactivar Equipo**).

![Directorio General de Equipos — Liga de Metepec](assets/ligametepec/equipos/02-directorio-equipos.png)

1. **+ Registrar Equipo** — Alta individual de un club.
2. **Carga Masiva** — Importación de varios clubes mediante Excel (`.xlsx`).
3. **Buscador** — Filtra por nombre del equipo o del representante.

---

## Alta individual

Pulsa **+ Registrar Equipo** y completa la ventana **Registrar Nuevo Equipo**:

![Ventana Registrar Nuevo Equipo](assets/ligametepec/equipos/03-registrar-equipo-modal.png)

1. **Escudo** *(opcional)* — Arrastra o selecciona una imagen (PNG, JPG, SVG o WebP, máximo 5 MB). Si omites este paso, el sistema genera un escudo genérico.
2. **Nombre del Equipo** *(obligatorio)* — Ejemplo: `Deportivo Metepec FC`.
3. **Representante** *(obligatorio)* — Nombre y apellido del encargado (solo letras y espacios).
4. **Teléfono / WhatsApp** *(obligatorio)* — Diez dígitos. Se usa para crear automáticamente la cuenta del representante en [Usuarios](usuarios.md) y compartirle sus claves.
5. **Registrar Equipo** — Guarda el club.

---

## Carga masiva desde Excel

Pulsa **Carga Masiva** para importar varios clubes en una sola operación:

![Ventana Carga Masiva de Equipos](assets/ligametepec/equipos/04-carga-masiva-modal.png)

1. **Descargar Formato Base** — Obtiene la plantilla `.xlsx` con las columnas requeridas (`Nombre de Equipo`, `Representante`, `Teléfono`).
2. **Seleccionar Archivo Excel** — Arrastra o carga el archivo completado. El sistema valida nombres duplicados y formato telefónico antes de importar.

---

## Gestión de plantilla

Selecciona la tarjeta de un equipo activo para abrir su plantilla. Desde ahí consultas el cupo disponible, filtras con el buscador por nombre y revisas tres grupos:

* **Activos** — Habilitados para participar en partidos.
* **Pendientes de verificación** — En espera de aprobación del administrador.
* **Inactivos** — Dados de baja temporalmente.

Para volver al directorio, usa **← Volver a Equipos** (esquina superior izquierda).

### Alta de jugadores en la plantilla

* **Agregar Jugador:** formulario individual para jugador nacional (con foto o documento INE) o extranjero, incluyendo nombre, apellidos, fecha de nacimiento, CURP y dorsal.
* **Carga Masiva:** importación de varios jugadores mediante plantilla Excel.

{% hint style="info" %}
Cada liga define un cupo máximo de jugadores activos por equipo. Al alcanzar el límite, debes inactivar o dar de baja a un jugador antes de registrar uno nuevo.
{% endhint %}

---

## Credenciales oficiales en PDF

Desde la plantilla del equipo, pulsa **Credenciales** (esquina superior derecha) y elige una opción:

* **Todos los activos:** genera el PDF con las credenciales de toda la plantilla activa.
* **Seleccionar jugadores:** activa el modo de selección para marcar únicamente los carnets que deseas descargar y confirmar la exportación.

{% hint style="warning" %}
Verifica que cada jugador tenga fotografía cargada antes de emitir sus credenciales.
{% endhint %}

