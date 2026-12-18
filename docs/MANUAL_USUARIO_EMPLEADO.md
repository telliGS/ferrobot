# Manual de Usuario — Empleado / Vendedor (Mostrador)

> Aplicable al rol **`VENDEDOR`** en **Ferretería POS · Ferrobot**.  
> También accesible dentro del sistema en **`AYU` → Manual del Empleado (Mostrador)**.

---

## 1. Acceso y Cierre de Sesión

1. Abrí el sistema en el navegador local (`http://localhost:5173`).
2. Ingresá tu **usuario o email** y tu **contraseña personal**.
3. Al iniciar sesión, el sistema te lleva automáticamente al **Punto de Venta (`POS`)** y muestra el indicador **`MOSTRADOR · EMPLEADO`**.
4. **Recuperación de contraseña:** si olvidaste tu clave, pedile al administrador un **código temporal** (válido por 30 minutos y de un solo uso). En la pantalla de login hacé clic en **«Tengo un código de recuperación»**, pegá el código y definí tu nueva clave (mínimo 8 caracteres, letras y números).
5. **Al finalizar el turno:** hacé clic en **`Salir`** arriba a la derecha. La sesión se revoca en el servidor para que nadie opere a tu nombre.

---

## 2. Operar el Punto de Venta (`POS`)

### Buscar productos y elegir variantes
- Presioná **`F2`** para enfocar el buscador.
- Escribí nombre, código o medida (ej.: `clavo 2`, `5/16`, `cinta aisladora`).
- Usá **`↓` / `↑`** para moverte entre productos.
- En productos con escala de medidas, usá **`←` / `→`** para elegir la variante exacta (la marca activa se resalta y el precio se actualiza en vivo).
- Las variantes **sin stock** siguen visibles pero tachadas para que sepas que existen en catálogo pero no hay existencias para vender.

### Armar y editar la nota de venta
- Presioná **`Enter`** para agregar la variante seleccionada al ticket.
- Para cambiar la cantidad, hacé clic en el número de la línea: se selecciona automáticamente para reemplazarlo en un paso. **`Escape`** vuelve al valor anterior.
- El precio unitario queda congelado al agregar la línea.

---

## 3. Medios de Pago Internos y Remito `REM-XXXXXX`

> **Importante:** el sistema no usa Mercado Pago, Posnet ni facturación fiscal AFIP. Los cobros son **registro interno de mostrador** para calcular totales, descontar stock y cuadrar caja.

1. Elegí la forma de pago interna:
   - **Efectivo:** aplica el descuento interno vigente y permite ingresar el monto recibido para calcular el **vuelto**.
   - **Transferencia:** registro interno sin recargo.
   - **Tarjeta:** registro interno en **1, 3 o 6 cuotas** con el recargo configurado en el servidor.
2. Opcionalmente agregá una nota interna (ej.: referencia de mostrador).
3. Presioná **`Cobrar`** o **`Ctrl + Enter`**.
4. El sistema verifica stock, descuenta unidades de forma transaccional y muestra el comprobante interno no fiscal **`REM-XXXXXX`**. Podés **imprimirlo** o cerrarlo para seguir atendiendo.

---

## 4. Usar el Asistente de Mostrador (Ferrobot IA)

- Al iniciar sesión como empleado en escritorio (`> 900 px`), **Ferrobot IA abre acoplado automáticamente a la izquierda** (`IA → Catálogo → Nota de venta`), sin tapar los productos ni el ticket.
- Podés ocultarlo o volver a mostrarlo en cualquier momento con **`F5`**, el botón **`IA`** del riel izquierdo o el botón **`Ferrobot IA`** junto al buscador.
- Preguntá en lenguaje natural por medidas, alternativas o problemas comunes (ej.: *«tengo una gotera en la canilla, qué me sirve?»*). Si una búsqueda en el catálogo no arroja coincidencias, podés enviarla en un clic con **«Consultar … con Ferrobot IA →»**.
- Hacé clic en **«Ver en catálogo →»** en cualquier sugerencia para posicionar esa variante exacta en el catálogo central (en escritorio Ferrobot sigue abierto para seguir asistiendo).
- Tocá **`Nueva consulta`** en la cabecera de Ferrobot para limpiar la conversación al atender a un nuevo cliente.
- **Límites:** Ferrobot solo consulta el catálogo activo. No modifica la nota de venta, no expone costos internos y si no hay internet utiliza automáticamente **Ollama local**. Si incluso Ollama estuviera apagado, el POS sigue funcionando normalmente.

---

## 5. Consultar «Mi Caja» y Cierre Diario (`CAJA`)

1. Hacé clic en **`CAJA`** en el riel izquierdo.
2. Por seguridad, solo ves **tus propias ventas** y tu arqueo personal del período.
3. Podés filtrar por fechas (**`Desde` / `Hasta`**), **Medio interno** o **Estado** (`CONFIRMADA` / `ANULADA`).
4. Tocá **`Ver remito`** para reimprimir cualquier comprobante `REM-XXXXXX`.
5. Si detectás un error en una venta confirmada, avisale al administrador: solo el rol `ADMIN` puede anular ventas y reintegrar el stock.

---

## 6. Avisos Internos y Cambio de Contraseña

- **Bandeja de Avisos:** revisá el botón **`Avisos`** en la barra superior. Si tenés mensajes sin leer aparece resaltado como **`Avisos (N)`**. Abrilo y presioná **`Marcar leído`** para confirmar lectura.
- **Cambiar contraseña propia:** hacé clic en **`Clave`** en la barra superior, ingresá tu contraseña actual y la nueva (mín. 8 caracteres, letras y números). Al guardarla se cierra la sesión actual para volver a ingresar con la nueva clave.

---

## 7. Problemas Frecuentes en Mostrador

| Situación | Qué hacer |
|---|---|
| No hay internet | Seguí operando con normalidad: POS, caja y comprobantes funcionan 100% local. Ferrobot pasa automáticamente a Ollama local. |
| Ferrobot no responde (offline) | Buscá manualmente por nombre, código o medida con `F2`. La venta no depende de la IA. |
| Un producto figura sin stock | Verificá con el botón `IA` si hay una alternativa o consultá con el administrador por ingresos pendientes. |
| Olvidaste tu contraseña | Solicitá un código temporal de 30 minutos al administrador. |
