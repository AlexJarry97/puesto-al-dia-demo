# Desarrollo y verificación local

[Volver al proyecto](../README.md) · [Consultar la arquitectura](arquitectura.md)

## Abrir el mostrador

El sitio es HTML, CSS y JavaScript. Basta un servidor de archivos estáticos, un navegador con JavaScript y almacenamiento local. Si tienes Python 3, abre la carpeta que contiene [index.html](../index.html) y ejecuta este comando.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Entra en [el mostrador local](http://127.0.0.1:8000/). Mantén la misma dirección y el mismo navegador al pasar de vendedor a cliente. Usa datos ficticios y una sesión nueva para obtener las cifras de referencia sin alterar una práctica anterior. Para cerrar el servidor pulsa **Ctrl+C** en la terminal.

## Repetir el pedido del video

Empieza con el menú original y realiza las pruebas en orden, dentro del mismo día en León.

| Paso | Acción | Qué comprobar |
| --- | --- | --- |
| 1 | Elige **Caldo de oso**, **Grande** y dos unidades. Quita **Cebolla morada**. | El total sigue en $90.00 MXN. **Ver QR del pedido · Sin cobro** abre una ficha. Cierra la ficha para seguir. |
| 2 | Pulsa **Crear pedido** y **Abrir como cliente**. | La receta omite la cebolla. El importe sigue en $90.00 MXN. |
| 3 | Pulsa **Confirmar sin pagar** y recarga la vista del cliente. | El folio coincide, el pedido sigue confirmado y **El Pilón** conserva un sello. |
| 4 | Pulsa **Volver al puesto** y **Corte del día**. | Un pedido, dos vasos grandes, $90.00 de venta, $41.00 de costo y $49.00 de ganancia estimada. |
| 5 | Escribe **9.00** en **Otros gastos del día (MXN)**, pulsa **Guardar gastos** y **Descargar CSV**. | El margen bruto sigue en $49.00. El resultado estimado baja a $40.00 tanto en pantalla como en el CSV. |
| 6 | Vuelve al mostrador y crea otro pedido. Déjalo sin confirmar. | El corte conserva un pedido confirmado. Tras 15 minutos, al abrir el segundo enlace aparece **Enlace vencido**. |

Si aparecen más pedidos, comprueba la fecha del corte y si la sesión ya tenía actividad. Una sesión nueva aísla el ensayo sin borrar datos anteriores.

## Ensayar una respuesta incierta

Abre [el simulador local de CoDi](http://127.0.0.1:8000/cobro/demo.html). Todos sus importes son ficticios.

1. Pulsa **Preparar prueba**. Comprueba que **Simular emisión** permanece desactivado hasta marcar la casilla. Hay 90 segundos para continuar.
2. Marca la casilla, elige **Simular emisión** y pulsa **Sin respuesta**. Debe aparecer **Estado sin confirmar**.
3. Pulsa **Consultar estado** dos veces. Ambas consultas deben mostrar **Simulación confirmada** por $0.01 MXN ficticio.
4. Pulsa **Reiniciar demo** y repite la preparación. Esta vez elige **QR vencido**. Consultar el estado debe conservar el vencimiento.
5. Regresa al mostrador y comprueba que ni el corte ni los sellos han cambiado.

La [pantalla de práctica](../cobro/demo.html) declara `connect-src 'none'`. Las respuestas se generan en [demo.js](../cobro/demo.js). Esta prueba verifica la interfaz y sus estados.

## Repetir la práctica en WordPress Playground

**Abrir en WordPress** carga Playground y el [Blueprint publicado](https://alexjarry97.github.io/puesto-al-dia-demo/puesto-al-dia.json) desde internet, incluso si abriste el mostrador en tu equipo. WordPress se ejecuta localmente en el navegador durante esa sesión temporal. La instalación tiene su propio menú y sus propios pedidos.

Repite los pasos 1 a 4 en la nueva pestaña. En el plugin, el botón de la ficha dice **Ver ficha con QR**. La opción independiente **CoDi** pertenece al mostrador estático. Si editas el JavaScript local, la pestaña de Playground seguirá utilizando la copia incluida en el Blueprint publicado.

### Inspeccionar el paquete sin ejecutarlo

El archivo [puesto-al-dia.json](../puesto-al-dia.json) incluye el ZIP en el primer paso de preparación. Este fragmento opcional usa la biblioteca estándar de Python 3 para comprobar la suma del paquete, listar sus archivos principales y contrastar el catálogo con la página estática. Ejecútalo en una consola de Python desde la raíz del sitio. Trabaja en memoria.

```python
import base64
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path

blueprint = json.loads(Path("puesto-al-dia.json").read_text(encoding="utf-8"))
code = blueprint["steps"][0]["code"]
payload = re.search(r"base64_decode\('([^']+)'", code).group(1)
data = base64.b64decode(payload, validate=True)
digest = hashlib.sha256(data).hexdigest()
assert f"!== '{digest}'" in code
html = Path("index.html").read_text(encoding="utf-8")
items = json.loads(re.search(r"data-padmx='([^']+)'", html).group(1))["items"]
with zipfile.ZipFile(io.BytesIO(data)) as plugin:
    assert plugin.testzip() is None
    assert json.loads(plugin.read("puesto-al-dia/catalogo.json")) == items
    print([name for name in plugin.namelist() if name.count("/") == 1])
    print("Catálogos iguales. SHA-256", digest)
```

La suma comprueba la coherencia interna del archivo. La igualdad de los catálogos permite repetir el cálculo con los mismos precios iniciales. Las dos copias de [puesto.js](../puesto-al-dia/puesto.js) difieren en los textos de la ficha QR.

## Próximas mejoras

| Prioridad | Trabajo propuesto | Cómo comprobarlo |
| --- | --- | --- |
| 1 | Automatizar la prueba de los dos vasos en ambas versiones. | Al recargar hay un pedido, un sello y $49.00 de margen bruto. Al vencer otro enlace, el corte sigue igual. |
| 2 | Facilitar la revisión del plugin con el PHP y el catálogo como archivos fuente y una generación reproducible del Blueprint. | Comparar el contenido del ZIP con las fuentes y detectar diferencias de catálogo o de textos antes de publicar. |
| 3 | Aclarar el historial cuando un puesto supera los 1,000 pedidos. | Con 1,001 pedidos sintéticos, comprobar que la pantalla y el CSV identifican un corte parcial o incluyen el historial completo de la fecha elegida. |
