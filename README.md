# Alejandra Roldán · Ingeniería Hídrica

Sitio web del portafolio de servicios de Alejandra Roldán: Ingeniería Civil, Hidrología, Hidráulica y Gestión de Recursos Hídricos.

## Contenido

- Intro animada: el imagotipo se construye línea a línea (una vez por sesión; se puede saltar)
- Portada con lluvia interactiva, olas animadas y capas en parallax
- Las 9 líneas de servicio se despliegan al hacer clic, cada una con un ícono animado; incluye buscador
- Vista 3D: cada uno de los 102 servicios abre una ventana emergente con su escena interactiva (Three.js), que se recorre paso a paso
- Sectores: PCH, minería, vías y puentes, industria y ambiental
- Contacto

## Imagotipo

`imagotipo.svg` (completo, con cotas) y `favicon.svg` (versión simplificada para tamaños pequeños) están dibujados en código.

## Uso

Es un sitio estático: sirve la carpeta con cualquier servidor local (por ejemplo `python -m http.server`) o publícalo en GitHub Pages. No requiere instalación.

## Laboratorio 3D

| Archivo | Contenido |
| --- | --- |
| `lab3d.js` | Utilidades de terreno e hidrología y las cinco escenas detalladas (topografía, cuencas SIG, mapas, informes, presupuestos) |
| `lab3d-kit.js` | Materiales, piezas y animación por pasos compartidos |
| `lab3d-graficos.js` | Gráficos hidrológicos en 3D y escenas de cuenca |
| `lab3d-rios.js` | Ríos, crecientes, inundaciones, socavación y captaciones |
| `lab3d-obras.js` | Obras hidráulicas, drenaje y minería |
| `lab3d-docs.js` | Revisión, auditoría, planos, criterios y coordinación |
| `lab3d-app.js` | Motor del visor y catálogo que asigna una escena a cada servicio |


## Pendiente

Reemplazar los datos de contacto de ejemplo (correo, teléfono y LinkedIn) en la sección `#contacto` de `index.html`.
