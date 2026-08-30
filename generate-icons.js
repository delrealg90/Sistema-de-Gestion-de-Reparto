import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

// Archivo maestro (prioriza logo.png en raíz, o el icon.jpg del proyecto)
const possibleInputs = ['./logo.png', './public/icon.jpg', './public/icon-512.png'];
let inputFile = possibleInputs.find((f) => fs.existsSync(f));

if (!inputFile) {
  console.error('❌ Error: No se encontró ningún archivo de imagen maestro (logo.png o public/icon.jpg)');
  process.exit(1);
}

console.log(`🖼️ Usando imagen de origen: ${inputFile}`);

const dirs = [
  './public',
  './android/app/src/main/res/mipmap-mdpi',
  './android/app/src/main/res/mipmap-hdpi',
  './android/app/src/main/res/mipmap-xhdpi',
  './android/app/src/main/res/mipmap-xxhdpi',
  './android/app/src/main/res/mipmap-xxxhdpi',
  './ios/App/App/Assets.xcassets/AppIcon.appiconset'
];

dirs.forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const iconsToGenerate = [
  // PWA / Web / iOS Safari
  { output: './public/favicon.ico', size: 32 },
  { output: './public/favicon.png', size: 32 },
  { output: './public/apple-touch-icon.png', size: 180 },
  { output: './public/apple-touch-icon-precomposed.png', size: 180 },
  { output: './public/icon-192.png', size: 192 },
  { output: './public/icon-512.png', size: 512 },
  { output: './public/icon-maskable-192.png', size: 192 },
  { output: './public/icon-maskable-512.png', size: 512 },

  // Android mipmap (Icono estándar y redondo)
  { output: './android/app/src/main/res/mipmap-mdpi/ic_launcher.png', size: 48 },
  { output: './android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png', size: 48 },
  { output: './android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png', size: 108 },

  { output: './android/app/src/main/res/mipmap-hdpi/ic_launcher.png', size: 72 },
  { output: './android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png', size: 72 },
  { output: './android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png', size: 162 },

  { output: './android/app/src/main/res/mipmap-xhdpi/ic_launcher.png', size: 96 },
  { output: './android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png', size: 96 },
  { output: './android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png', size: 216 },

  { output: './android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png', size: 144 },
  { output: './android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png', size: 144 },
  { output: './android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png', size: 324 },

  { output: './android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', size: 192 },
  { output: './android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png', size: 192 },
  { output: './android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png', size: 432 },

  // iOS AppIcon
  { output: './ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-20x20@2x.png', size: 40 },
  { output: './ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-20x20@3x.png', size: 60 },
  { output: './ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-29x29@2x.png', size: 58 },
  { output: './ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-29x29@3x.png', size: 87 },
  { output: './ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-40x40@2x.png', size: 80 },
  { output: './ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-40x40@3x.png', size: 120 },
  { output: './ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-60x60@2x.png', size: 120 },
  { output: './ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-60x60@3x.png', size: 180 },
  { output: './ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', size: 1024 }
];

async function generate() {
  console.log('⚡ Generando todos los tamaños de íconos para Android, iOS y PWA...');
  for (const item of iconsToGenerate) {
    try {
      await sharp(inputFile)
        .resize(item.size, item.size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .toFile(item.output);
      console.log(`  ✓ Creado: ${item.output} (${item.size}x${item.size})`);
    } catch (err) {
      console.warn(`  ⚠️ No se pudo escribir en ${item.output}:`, err.message);
    }
  }
  console.log('✨ ¡Generación de íconos completada con éxito!');
}

generate().catch(console.error);
