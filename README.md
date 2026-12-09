# Mantenimiento por voz (Koxka)

App web para rellenar desde el móvil, hablando, las hojas de mantenimiento (murales, semimurales, cámaras, obrador, clima, central, condensador, máquina de hielo y autónomas) y sacarlas en Word con el formato original o en PDF.

- `index.html`: la app (un solo archivo).
- `fuente/`: código fuente, tipos de hoja (`types.json`) y plantillas Word. `python3 fuente/build.py` regenera `index.html`.
