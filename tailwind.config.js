/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
    theme: {
    extend: {
      colors: {
        // Couleurs inspirées de votre image (Style ERP Pro)
        brand: {
          50: '#f5f3ff',
          100: '#ede9fe',
          500: '#8b5cf6', // Violet principal (comme l'image)
          600: '#7c3aed', // Violet foncé au survol
          700: '#6d28d9',
          900: '#4c1d95',
        },
        // Mode Clair (Par défaut)
        background: '#f3f4f6', // Gris très clair pour le fond global
        surface: '#ffffff',    // Blanc pur pour les cartes/tableaux
        border: '#e5e7eb',     // Bordures grises subtiles
        textMain: '#111827',   // Noir presque pur pour le texte
        textMuted: '#6b7280',  // Gris pour les textes secondaires
        
        // Mode Sombre (Activé via la classe 'dark')
        dark: {
          bg: '#111827',       // Fond sombre profond
          surface: '#1f2937',  // Cartes sombres
          border: '#374151',   // Bordures sombres
          text: '#f9fafb',     // Texte clair
          muted: '#9ca3af',    // Texte secondaire sombre
        }
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};