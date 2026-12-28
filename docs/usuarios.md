# Gestión de Usuarios

Administra las cuentas de administradores, árbitros y representantes de equipo.

**Ruta:** Panel de Control → menú lateral → **Usuarios**

> Uso exclusivo del **Administrador de la Liga**.

---

## Vista general

Las pestañas superiores segmentan las cuentas por rol (**Todos**, **Admins**, **Árbitros** y **Representantes**):

![Gestión de Usuarios](assets/ligametepec/usuarios/01-gestion-usuarios.png)

1. **+ Administrador** — Crea una cuenta con acceso al Panel de Control.
2. **+ Árbitro** — Registra a un árbitro y genera su acceso al [Panel de Árbitro](arbitros.md).
3. **Buscador** — Filtra por nombre, `@usuario`, teléfono o equipo.
4. **Enviar Accesos** — Abre WhatsApp con el mensaje prearmado (usuario, contraseña y enlace de ingreso).
5. **Desactivar** — Suspende el acceso sin borrar el historial; puede reactivarse después.

---

## Alta de cuentas por rol

### Administrador
Pulsa **+ Administrador**, ingresa **Nombre completo** y **Teléfono** (10 dígitos), y guarda para generar sus credenciales.

### Árbitro
Pulsa **+ Árbitro** y llena la ventana **Registrar Nuevo Árbitro**:

![Ventana Registrar Nuevo Árbitro](assets/ligametepec/usuarios/02-nuevo-arbitro-modal.png)

* **Fotografía** *(opcional)* — PNG, JPG o WEBP, máximo 10 MB.
* **Nombre Completo** *(obligatorio)* — Ejemplo: `Juan Carlos Pérez Gómez`.
* **Teléfono (WhatsApp)** *(opcional)* — Habilita el botón **Enviar Accesos** en su tarjeta.
* Pulsa **Registrar Árbitro** para crear su usuario y contraseña.

### Representante de equipo
No se crea en esta pantalla: se genera automáticamente al dar de alta un club en [Equipos](equipos.md#alta-individual). Desde **Usuarios** únicamente administras su acceso.

---

## Compartir o restablecer credenciales

Cada tarjeta ofrece controles rápidos en el bloque **Acceso Plataforma**:

* **Copiar** (ícono junto al usuario o contraseña) — Copia el dato al portapapeles.
* **Mostrar contraseña** (ícono de ojo) — Revela la clave durante **10 segundos**.
* **Enviar Accesos** — Redacta automáticamente el mensaje de WhatsApp con rol, credenciales y enlace de la liga.
* **Restablecer contraseña** (ícono de llave, esquina superior derecha) — Genera una nueva clave temporal.

{% hint style="info" %}
Por seguridad, las contraseñas permanecen ocultas y vuelven a enmascararse tras 10 segundos de visualización.
{% endhint %}

