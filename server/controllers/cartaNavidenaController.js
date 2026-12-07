import { query } from '../config/db.js';

let tableReady;
const ensureTable = () => {
  if (!tableReady) {
    tableReady = query(`
      CREATE TABLE IF NOT EXISTS public.plantilla_carta_navidena (
        id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
        fondo_data TEXT NOT NULL,
        mensaje TEXT NOT NULL,
        tipografia VARCHAR(40) NOT NULL DEFAULT 'Georgia',
        tamano INTEGER NOT NULL DEFAULT 25,
        color VARCHAR(7) NOT NULL DEFAULT '#476500',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch((error) => {
      tableReady = null;
      throw error;
    });
  }
  return tableReady;
};

const readSettings = async () => {
  await ensureTable();
  const { rows } = await query('SELECT fondo_data, mensaje, tipografia, tamano, color FROM public.plantilla_carta_navidena WHERE id = 1');
  return rows[0] || null;
};

export const getPlantilla = async (_req, res) => {
  try {
    res.json({ success: true, data: await readSettings() });
  } catch (error) {
    console.error('[getPlantillaNavidena]', error.message);
    res.status(500).json({ success: false, message: 'No se pudo cargar la plantilla navideña.' });
  }
};

export const savePlantilla = async (req, res) => {
  try {
    const { mensaje, tipografia = 'Georgia', tamano = '25', color = '#476500' } = req.body;
    const previous = await readSettings();
    const fondoData = req.file
      ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
      : previous?.fondo_data;
    const fontSize = Number(tamano);
    const allowedFonts = ['Georgia', 'Arial', 'Times New Roman', 'Verdana'];

    if (!fondoData) return res.status(400).json({ success: false, message: 'Carga una imagen de fondo para activar la plantilla.' });
    if (typeof mensaje !== 'string' || !mensaje.trim()) return res.status(400).json({ success: false, message: 'El mensaje navideño es obligatorio.' });
    if (!allowedFonts.includes(tipografia)) return res.status(400).json({ success: false, message: 'La tipografía seleccionada no es válida.' });
    if (!Number.isInteger(fontSize) || fontSize < 14 || fontSize > 52) return res.status(400).json({ success: false, message: 'El tamaño debe estar entre 14 y 52 puntos.' });
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return res.status(400).json({ success: false, message: 'El color seleccionado no es válido.' });

    await ensureTable();
    const { rows } = await query(`
      INSERT INTO public.plantilla_carta_navidena (id, fondo_data, mensaje, tipografia, tamano, color)
      VALUES (1, $1, $2, $3, $4, $5)
      ON CONFLICT (id) DO UPDATE SET
        fondo_data = EXCLUDED.fondo_data,
        mensaje = EXCLUDED.mensaje,
        tipografia = EXCLUDED.tipografia,
        tamano = EXCLUDED.tamano,
        color = EXCLUDED.color,
        updated_at = NOW()
      RETURNING fondo_data, mensaje, tipografia, tamano, color
    `, [fondoData, mensaje.trim(), tipografia, fontSize, color]);

    res.json({ success: true, data: rows[0], message: 'Plantilla navideña guardada.' });
  } catch (error) {
    console.error('[savePlantillaNavidena]', error.message);
    res.status(500).json({ success: false, message: 'No se pudo guardar la plantilla navideña.' });
  }
};