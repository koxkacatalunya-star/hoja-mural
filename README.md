# Mantenimiento por voz (Koxka)

App web para rellenar desde el móvil, hablando, las hojas de mantenimiento (murales, semimurales, cámaras, obrador, clima, central, condensador, máquina de hielo y autónomas) y sacarlas en Word con el formato original o en PDF.

- `index.html`: la app (un solo archivo).
- `fuente/`: código fuente, tipos de hoja (`types.json`) y plantillas Word. `python3 fuente/build.py` regenera `index.html`.

## Enlaces de tienda protegidos con clave

«Copiar enlace de esta tienda» pide una clave (mínimo 8 caracteres) y cifra los datos de la tienda dentro del enlace (AES-GCM, clave derivada con PBKDF2). Sin la clave, quien vea o reenvíe el enlace solo ve texto ilegible. El operario la escribe una vez y queda guardada en su móvil. Se puede usar una clave común o una por operario; la clave se da por otro camino, no en el mismo mensaje que el enlace. Los enlaces antiguos sin cifrar siguen abriéndose.

El código público solo lleva una «Tienda de ejemplo» inventada; las tiendas reales se cargan desde Word o con su enlace.
