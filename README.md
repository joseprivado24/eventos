# Real Guadalhorce Club de Golf — Panel de Gestión 2026

Aplicación web para gestión de eventos, tareas y equipo.
Datos compartidos en tiempo real mediante Supabase.

---

## ⚙️ PASO 1 — Crear las tablas en Supabase

1. Ve a https://supabase.com y entra en tu proyecto
2. En el menú izquierdo: **SQL Editor** → **New Query**
3. Copia y pega todo el contenido del archivo `supabase_setup.sql`
4. Pulsa **Run** (botón verde)
5. Debería aparecer "Success" en verde

---

## 🔑 PASO 2 — Copiar tus credenciales de Supabase

1. En Supabase: menú izquierdo → **Project Settings** → **API**
2. Copia:
   - **Project URL** (algo como `https://abcdefgh.supabase.co`)
   - **anon / public key** (empieza por `eyJhbGci…`)

3. Abre el archivo `app.js` y edita las dos primeras líneas:

```js
const SUPABASE_URL = 'https://TU_PROYECTO.supabase.co';   // ← pega tu URL aquí
const SUPABASE_ANON_KEY = 'TU_CLAVE_ANONIMA_AQUI';        // ← pega tu clave aquí
```

---

## 🚀 PASO 3 — Subir a GitHub Pages (gratis, URL pública para todo el equipo)

### Primera vez:

1. Ve a https://github.com y crea un nuevo repositorio:
   - Nombre: `guadalhorce-gestion` (o el que quieras)
   - Visibilidad: **Private** (recomendado para datos del club)
   - No añadas README ni .gitignore

2. En tu ordenador, instala Git si no lo tienes: https://git-scm.com

3. Abre la terminal (símbolo del sistema / PowerShell en Windows) en la carpeta de estos archivos y ejecuta:

```bash
git init
git add .
git commit -m "Panel de gestión Guadalhorce 2026"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/guadalhorce-gestion.git
git push -u origin main
```

4. En GitHub, ve a tu repositorio → **Settings** → **Pages**
5. En "Source" selecciona: **Deploy from a branch**
6. Branch: **main** · Folder: **/ (root)**
7. Pulsa **Save**

En 1-2 minutos tendrás tu URL:
```
https://TU_USUARIO.github.io/guadalhorce-gestion/
```

### Para actualizar en el futuro:

```bash
git add .
git commit -m "Actualización"
git push
```

---

## 🔄 Cómo funciona para el equipo

- Carlos, María y Javi acceden a la **misma URL** desde cualquier dispositivo
- Los cambios se sincronizan **en tiempo real** (sin recargar la página)
- Los datos se guardan en Supabase (no en el navegador)
- Funciona en móvil, tablet y ordenador

---

## 📁 Archivos del proyecto

```
guadalhorce-gestion/
├── index.html          → Estructura de la app
├── styles.css          → Estilos y diseño
├── app.js              → Lógica y conexión con Supabase
├── supabase_setup.sql  → Script para crear las tablas (solo se ejecuta una vez)
└── README.md           → Esta guía
```

---

## ❓ Preguntas frecuentes

**¿Es seguro tener el proyecto en GitHub privado?**
Sí. Los repositorios privados solo son visibles para ti y quien invites.
GitHub Pages en repositorios privados requiere plan de pago — si esto es un problema, usa Netlify (gratis): arrastra la carpeta a https://netlify.com/drop

**¿Pueden entrar personas ajenas al club?**
Con la configuración actual, cualquiera que tenga la URL puede ver y editar.
Para añadir login, contacta con nosotros y lo implementamos.

**¿Puedo usar esto desde el móvil?**
Sí, la app es responsive y funciona en cualquier navegador moderno.

**¿Cuánto cuesta?**
- Supabase: gratis hasta 500MB de base de datos y 50.000 filas
- GitHub Pages: gratis para repositorios públicos
- Para repositorio privado + Pages: GitHub Pro (4€/mes) o usar Netlify (gratis)
