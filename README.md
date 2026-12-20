# FarmaLab — Laboratorio de Creación de Medicinas

Aplicación web construida con **React 19 + Vite + TypeScript + Tailwind CSS**, lista para desplegarse como sitio estático en **Vercel** sin variables de entorno ni servidor backend.

## Despliegue en Vercel

### Opción 1: Desde GitHub (recomendada)
1. Sube este proyecto a un repositorio en GitHub.
2. En [Vercel](https://vercel.com/new), selecciona **Add New Project** e importa tu repositorio.
3. Vercel detectará automáticamente la configuración de `vercel.json`:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Haz clic en **Deploy**. No requiere variables de entorno.

### Opción 2: Con Vercel CLI
```bash
npm install
npm run build
npx vercel --prod
```

## Desarrollo local
```bash
npm install
npm run dev
```

## Persistencia
Los datos (fórmulas, reactivos, lotes de síntesis y ensayos in-vitro) se guardan automáticamente en el `localStorage` del navegador.
