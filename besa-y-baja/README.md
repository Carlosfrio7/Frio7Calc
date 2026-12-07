# Operación Besa y Baja · Colegio Heidelberg (Remotion)

Port a Remotion del vídeo original (pycairo + ffmpeg). Misma animación, mismos tiempos, mismo audio,
más subtítulos y algunos retoques. Dos composiciones: `Horizontal` (1920×1080) y `Vertical` (1080×1920), 30 fps, 1:45.

## Uso
```bash
npm install
npm run studio        # vista previa en Remotion Studio
npm run render:h      # out/Operacion_Besa_y_Baja_horizontal.mp4
npm run render:v      # out/Operacion_Besa_y_Baja_vertical.mp4
```
Los subtítulos se pueden apagar en Studio (prop `subtitles`) o en la línea de comandos:
`npx remotion render src/index.ts Horizontal out/limpio.mp4 --props='{"vertical":false,"subtitles":false}'`

## Estructura
| Archivo | Qué hace |
|---|---|
| `src/cairo.ts` | Capa con la API de pycairo (`moveTo`, `fill`, `pushGroup`…) sobre Canvas 2D. Permite portar `anim.py` casi línea a línea. |
| `src/draw.ts` | Coches, personas, bocadillos, pitidos, fondo del mapa, `kf()` (fotogramas clave) y `walk()`. |
| `src/scenes.ts` | Las 12 escenas (`SCENES`), el panel lateral y el panel de la versión vertical. |
| `src/Video.tsx` | Dibuja cada escena en un `<canvas>` dentro de una `<Sequence>`, añade el audio y los subtítulos. |
| `src/captions.ts` | Guion hablado y reparto de tiempos por palabra dentro de cada clip de voz. |
| `src/Subtitles.tsx` | Subtítulos con la palabra actual resaltada. |
| `public/audio/mix.mp3` | Mezcla final (voz de ElevenLabs + música + efectos) generada con el pipeline Python original. |

## Qué cambia respecto al original
- **Subtítulos** sincronizados con la voz (horizontal abajo en el mapa; vertical bajo el logo).
- **Luces de freno** en los coches cuando frenan (`drive()` en `draw.ts`).
- **Reloj** que tiembla al pasar de las 8:30.
- **Viñeta** suave en el mapa para dar profundidad.
- Corregido «Jáidelberg» → «Heidelberg» en pantalla (la voz sigue diciendo «Jáidelberg» a propósito).

## Pendiente (heredado del original)
Las frases de las escenas 1 y 7 dicen «las nueve menos ocho» y «ya pasan de las nueve», pero la entrada es a las 8:30.
Hay que regenerar esos dos clips de voz y reemplazar `public/audio/mix.mp3`. Los subtítulos (`captions.ts`) reproducen
lo que se oye, así que habrá que actualizar también `LINES[1]` y `LINES[7]` y `src/vo_timing.json`.

## Notas
- El audio no se genera en Remotion: viene de `sound.py` del proyecto original (síntesis con numpy). Los efectos
  (pitidos, besos…) están sincronizados con los tiempos de `scenes.ts`; si cambias tiempos hay que regenerar el audio.
- Poppins se carga desde `public/fonts/` (paquete `@fontsource/poppins`, licencia OFL).
