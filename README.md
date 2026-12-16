![Puesto de fruta con toldo a rayas y dos vasos de caldo de oso](docs/portada.svg)

# Puesto al Día

Un simulador para tomar pedidos en un puesto de comida, ajustar la receta y calcular cuánto queda al cerrar el día.

**[Probar el mostrador](https://alexjarry97.github.io/puesto-al-dia-demo/)** · [Ver el video y leer la transcripción · 1 min 24 s](https://alexjarry97.github.io/puesto-al-dia-demo/video.html) · [Ensayar CoDi sin dinero](https://alexjarry97.github.io/puesto-al-dia-demo/cobro/demo.html)

## Dos caldos de oso grandes, sin cebolla

En León, Vero prepara dos vasos de jícama y pepino con vinagre de piña. Su clienta quiere la misma receta de siempre, sin cebolla. Al cerrar el puesto, Vero necesita saber cuántos vasos vendió y cuánto le quedó después de los gastos.

Prueba el pedido del video en una sesión nueva, con el menú inicial y sin otros gastos.

1. Elige **Caldo de oso** y **Grande**. Desmarca **Cebolla morada** y sube la cantidad a **2**. El precio depende del tamaño.
2. Pulsa **Crear pedido** y **Abrir como cliente**. Revisa la receta y el total en el mismo navegador.
3. Pulsa **Confirmar sin pagar**. Verás un sello de **El Pilón** por el pedido completo.
4. Elige **Volver al puesto** y abre **Corte del día**. Comprueba las cuentas o descarga el CSV.

| Concepto | Cálculo | Resultado en MXN |
| --- | --- | ---: |
| Venta simulada | 2 vasos × $45.00 | $90.00 |
| Costo de lo vendido | 2 vasos × $20.50 | $41.00 |
| Margen bruto | $90.00 − $41.00 | **$49.00** |

Los importes son ejemplos del menú. El corte descuenta los demás gastos que registres para estimar la ganancia, sin calcular impuestos.

```mermaid
flowchart LR
    A["Mostrador"] --> B["Pedido en espera"]
    B --> C["Confirmar sin pagar"]
    C --> D["Un sello en El Pilón"]
    C --> E["Dos vasos en el corte"]
    B --> F["Sin confirmar en 15 minutos"]
    F --> G["Enlace vencido y fuera del corte"]
```

## Qué puedes probar

- **Navegador.** La práctica guarda el menú y los pedidos en este navegador. El QR del pedido contiene texto. El ensayo de CoDi permite explorar una confirmación, un vencimiento o una falta de respuesta sin generar un QR bancario.
- **WordPress Playground.** Pulsa **Abrir en WordPress** para repetir el pedido con el plugin en una instalación temporal dentro del navegador. Empiezas con una carta nueva. La práctica anterior queda en la pestaña original.
- **Piloto privado.** El video documenta un pago independiente de **$0.01 MXN** por CoDi vía pey. La grabación muestra el importe y el folio. Al recargar se conserva una sola confirmación. Los dos vasos del ejemplo nunca se cobraron. El piloto queda fuera de la demo pública.

## Guía del repositorio

| Para qué | Dónde |
| --- | --- |
| Entender el recorrido y qué se guarda | [Arquitectura](docs/arquitectura.md) |
| Trabajar en local y repetir las pruebas | [Desarrollo y verificación](docs/desarrollo.md) |
| Revisar la carta, las cuentas y el diseño | [Mostrador](index.html) · [Lógica](puesto-al-dia/puesto.js) · [Estilos](puesto-al-dia/puesto.css) |
| Inspeccionar el paquete de WordPress | [Blueprint de Playground](puesto-al-dia.json) |
| Revisar el ensayo de CoDi | [Pantalla](cobro/demo.html) · [Estados simulados](cobro/demo.js) |
| Consultar el video, la transcripción y los créditos | [Página del video](video.html) · [Archivo MP4](media/puesto-al-dia.mp4) |

## Trabajar en esta rama

[Arquitectura](docs/arquitectura.md) · [Próximos pasos](docs/desarrollo.md) · [Versión del hackatón](https://github.com/AlexJarry97/puesto-al-dia-demo/tree/b9ff66d11d7c049188a088aed96260c00091e3ba)

La documentación y el trabajo posterior viven en `continuidad`. Para aportar una mejora, crea una rama desde aquí y dirige la propuesta de cambio a `continuidad`. Incluye un ejemplo reproducible con datos ficticios, el resultado esperado y cómo comprobarlo sin hacer un pago.
