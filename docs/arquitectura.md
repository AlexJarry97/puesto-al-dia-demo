# Dónde vive cada pedido

[Volver al proyecto](../README.md) · [Repetir las pruebas](desarrollo.md)

El mostrador y la vista de cliente representan dos momentos de un pedido. En la página estática ambos comparten el almacenamiento de un navegador. En WordPress el plugin guarda el pedido y responde a las dos vistas dentro de la instalación de prueba.

```mermaid
flowchart TD
    A["Mostrador y vista de cliente"] --> B["Práctica en la página estática"]
    A --> C["Plugin en WordPress Playground"]
    B --> D["Menú y pedidos en localStorage"]
    C --> E["Menú del vendedor y tabla de ensayos en WordPress"]
    D --> F["Corte de pedidos confirmados"]
    E --> F
    G["Otros gastos en el navegador"] --> F
    F --> H["Resumen y CSV"]
```

## Cómo se conserva la receta

En [el mostrador](../index.html), el atributo `data-padmx` incluye el catálogo de ejemplo y activa `local`. En [puesto.js](../puesto-al-dia/puesto.js), `request()` usa `offline()` para crear, consultar y confirmar pedidos de práctica. La página guarda el menú y los pedidos en `localStorage` bajo el origen del sitio.

Al crear el pedido, el mostrador copia la preparación elegida y los importes unitarios del tamaño seleccionado. Así, si mañana cambia el precio del vaso grande, el corte de hoy conserva el precio y el costo originales. Cada pedido lleva un solo producto y una cantidad de 1 a 9 unidades.

| Dato | Uso en la práctica |
| --- | --- |
| `order_id` | Identifica el pedido. El enlace lleva el identificador completo en `#pedido=` y la pantalla muestra sus seis caracteres finales. |
| `item`, `size`, `quantity` | Conservan producto, ingredientes, tamaño y cantidad. El precio y el costo se expresan en centavos enteros. |
| `amount_cents`, `currency` | El total debe coincidir con precio unitario por cantidad en MXN. |
| `simulation`, `status` | La vista exige `simulation: true`. El estado interno `paid` significa que alguien confirmó el ensayo. |

Un pedido `pending` admite confirmación durante 15 minutos. Después pasa a `expired` si sigue pendiente. El QR que se muestra antes de crear el pedido incluye el aviso «Sin cobro», la cantidad, el producto y el total en texto. **Abrir como cliente** utiliza el enlace del pedido, que es distinto de esa ficha.

## Qué cambia en WordPress

El [Blueprint](../puesto-al-dia.json) contiene el ZIP del plugin **0.5.0**. Playground comprueba su SHA-256, instala el plugin, lo activa y crea la portada con el shortcode `[puesto_al_dia]`. La configuración solicita PHP 8.3, WordPress `latest` y red desactivada para el entorno de WordPress. El enlace de la demo abre una instalación temporal.

Dentro del ZIP, `puesto-al-dia/puesto-al-dia.php` procesa las solicitudes a `admin-ajax.php`. Guardar el menú, crear pedidos y consultar el historial requieren el permiso `manage_options`. El menú se guarda por vendedor y sitio. La tabla `padmx_ensayos`, con el prefijo de WordPress, conserva los pedidos.

Al crear un pedido, PHP verifica la preparación y los importes con el menú guardado. Si el nombre o el precio cambiaron, pide actualizar el mostrador. Al confirmar, solo actualiza una fila si sigue pendiente y dentro del plazo. La vista del cliente recibe los costos unitarios en cero cuando quien consulta no es el vendedor autorizado.

## Qué entra en el corte

`report()` agrupa por producto, unidad y tamaño. Usa la fecha de **confirmación** en la zona `America/Mexico_City`. Los pedidos en espera y vencidos quedan fuera. El historial se limita a los últimos 1,000 pedidos y el corte avisa cuando alcanza ese límite.

- El margen bruto resta a las ventas el costo de las unidades confirmadas.
- La ganancia estimada resta del margen los otros gastos registrados para esa fecha. Contar dos veces un insumo reduce la estimación.
- Los otros gastos y los sellos de **El Pilón** permanecen en el navegador incluso con el plugin. Cada pedido confirmado como cliente aporta un sello, hasta cinco. El premio es ilustrativo y carece de valor de canje.

## El centavo sigue otro recorrido

El [ensayo público de CoDi](../cobro/demo.html) funciona con [estados locales](../cobro/demo.js). La opción **Sin respuesta** deja el resultado pendiente de consulta. **Consultar estado** conduce a una confirmación programada. Reiniciar el ensayo vuelve al inicio. Ninguna transición alimenta el corte ni genera sellos.

El [video](../video.html) documenta por separado el piloto privado. El plugin solicitó desde AWS un QR de CoDi vía pey. Tras la autorización bancaria de **$0.01 MXN**, se comprobaron el folio, el importe y la moneda. AWS conservó una sola confirmación y al recargar apareció el mismo folio. El video protege el QR, abrevia la espera y recrea la autorización en el teléfono. Este repositorio público permite reproducir la práctica y consultar el relato de esa prueba.
