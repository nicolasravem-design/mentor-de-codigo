---
name: auditar-seguridad
description: Audita la seguridad del código combinando un escáner automático (secretos en el código, inyección SQL, eval, XSS, criptografía débil, TLS desactivado) con revisión manual basada en OWASP Top 10. Úsala cuando el usuario pida "revisa la seguridad", "es seguro mi login", "tiene vulnerabilidades" o antes de entregar un proyecto.
---

# Skill 2 · Auditar seguridad

Objetivo: detectar vulnerabilidades y enseñar **por qué** son peligrosas, relacionándolas con
OWASP Top 10, que es la referencia que se usa en el mundo profesional.

## Paso 1 · Escáner automático

Ejecuta el escáner incluido en esta skill (está en la carpeta `scripts/` del directorio base de
esta skill; solo usa la biblioteca estándar de Python):

```bash
python "${CLAUDE_SKILL_DIR}/scripts/escanear_seguridad.py" <archivo-o-carpeta>
# salida en JSON para procesarla:
python "${CLAUDE_SKILL_DIR}/scripts/escanear_seguridad.py" <archivo-o-carpeta> --json
```

Si `${CLAUDE_SKILL_DIR}` no se sustituye, usa la ruta absoluta del directorio base de esta skill.

El escáner busca, entre otros: contraseñas y claves API escritas en el código, claves privadas,
`eval`/`exec`, comandos de sistema con `shell=True`, SQL construido con f-strings o
concatenación, `pickle`/`yaml.load` inseguros, MD5/SHA1 para contraseñas, `innerHTML` y
`document.write` (XSS), `verify=False`, `DEBUG = True` y `random` para generar tokens.

## Paso 2 · Verificación manual (obligatoria)

Los escáneres por patrones dan **falsos positivos** y **falsos negativos**. Para cada hallazgo:

1. Abre el archivo en la línea indicada y confirma si es explotable (¿llega ahí una entrada del
   usuario? ¿es un ejemplo o un test?). Marca cada uno como ✅ Confirmado o ❌ Falso positivo.
2. Revisa lo que un escáner no puede ver:
   - **A01 Control de acceso:** ¿se comprueba que el usuario tiene permiso antes de cada acción?
   - **A03 Inyección:** ¿todas las entradas se validan? ¿consultas parametrizadas?
   - **A04 Diseño inseguro:** ¿límites de intentos de login? ¿datos sensibles en la URL?
   - **A05 Configuración:** modo debug, CORS abierto, mensajes de error con trazas internas.
   - **A07 Autenticación:** contraseñas sin hash fuerte (usa `bcrypt`/`argon2`), sesiones sin caducidad.
   - **A09 Registro:** ¿se registran datos sensibles (contraseñas, tarjetas) en los logs?

## Formato de salida

```markdown
| ID | Gravedad | OWASP | Ubicación | Problema | Estado |
|----|----------|-------|-----------|----------|--------|
| S1 | 🔴 Alta | A03 Inyección | `app.py:27` | SQL con f-string | ✅ Confirmado |
```

Después, para cada hallazgo confirmado: **cómo lo explotaría un atacante** (en una frase, sin
dar un exploit operativo), **impacto** y **corrección** con código. Las claves que aparezcan en
el código deben tratarse como comprometidas: recomienda revocarlas y moverlas a variables de
entorno (`os.environ`, `.env` fuera del repositorio). Nunca repitas el valor de un secreto en el
informe; muestra solo los primeros caracteres seguidos de `****`.
