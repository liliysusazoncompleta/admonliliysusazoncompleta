import { useEffect, useState } from 'react';
import AppLayout from '../components/AppLayout.jsx';
import api from '../lib/api.js';
import logoLili from '../assets/LOGO_LILI.jpg';

const FONT_OPTIONS = ['Georgia', 'Arial', 'Times New Roman', 'Verdana'];
const inputStyle = {
  width: '100%', boxSizing: 'border-box', border: '1px solid #d7dbc9', borderRadius: 7,
  padding: '10px 12px', font: '14px Manrope, sans-serif', color: '#283021', background: '#fff',
};

export default function PlantillaNavidenaPage() {
  const [settings, setSettings] = useState({ mensaje: '', tipografia: 'Georgia', tamano: 25, color: '#476500' });
  const [currentBackground, setCurrentBackground] = useState('');
  const [previewBackground, setPreviewBackground] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    api.get('/carta-navidena/plantilla')
      .then(({ data }) => {
        if (data.data) {
          setSettings({
            mensaje: data.data.mensaje,
            tipografia: data.data.tipografia,
            tamano: data.data.tamano,
            color: data.data.color,
          });
          setCurrentBackground(data.data.fondo_data);
          setPreviewBackground(data.data.fondo_data);
        }
      })
      .catch(() => setFeedback('No se pudo cargar la configuración.'))
      .finally(() => setLoading(false));
  }, []);

  const updateSetting = (key, value) => setSettings(current => ({ ...current, [key]: value }));

  const selectImage = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!['image/jpeg', 'image/png'].includes(selected.type)) {
      setFeedback('Selecciona una imagen JPG o PNG.');
      event.target.value = '';
      return;
    }
    if (selected.size > 12 * 1024 * 1024) {
      setFeedback('La imagen debe pesar 12 MB o menos.');
      event.target.value = '';
      return;
    }
    setFile(selected);
    setPreviewBackground(URL.createObjectURL(selected));
    setFeedback('');
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFeedback('');
    const payload = new FormData();
    payload.append('mensaje', settings.mensaje);
    payload.append('tipografia', settings.tipografia);
    payload.append('tamano', settings.tamano);
    payload.append('color', settings.color);
    if (file) payload.append('fondo', file);
    try {
      const { data } = await api.put('/carta-navidena/plantilla', payload);
      setCurrentBackground(data.data.fondo_data);
      setPreviewBackground(data.data.fondo_data);
      setFile(null);
      setFeedback('Plantilla navideña guardada.');
    } catch (error) {
      setFeedback(error.response?.data?.message || 'No se pudo guardar la plantilla.');
    } finally {
      setSaving(false);
    }
  };

  const hasBackground = Boolean(previewBackground);

  return (
    <AppLayout activeKey="configuracion">
      <main style={{ padding: 24, maxWidth: 1120, margin: '0 auto', fontFamily: 'Manrope, sans-serif' }}>
        <header style={{ marginBottom: 22 }}>
          <p style={{ color: '#68715d', fontSize: 13, margin: '0 0 6px' }}>Configuración / Plantillas Navideñas</p>
          <h1 style={{ fontSize: 26, color: '#24291f', margin: 0 }}>Plantillas Navideñas</h1>
        </header>

        {loading ? <p style={{ color: '#68715d' }}>Cargando configuración…</p> : (
          <form onSubmit={save} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 24, alignItems: 'start' }}>
            <section style={{ display: 'grid', gap: 16, background: '#fff', padding: 20, border: '1px solid #e2e3d6', borderRadius: 8 }}>
              <label style={{ display: 'grid', gap: 7, color: '#41483a', fontSize: 13, fontWeight: 700 }}>
                Imagen de fondo (JPG o PNG, máximo 12 MB)
                <input type="file" accept="image/jpeg,image/png" onChange={selectImage} style={{ ...inputStyle, padding: 8 }} />
              </label>
              <label style={{ display: 'grid', gap: 7, color: '#41483a', fontSize: 13, fontWeight: 700 }}>
                Mensaje predeterminado
                <textarea required rows={7} maxLength={1400} value={settings.mensaje}
                  onChange={event => updateSetting('mensaje', event.target.value)}
                  placeholder="Escribe el mensaje que recibirán tus clientes…" style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }} />
              </label>
              <label style={{ display: 'grid', gap: 7, color: '#41483a', fontSize: 13, fontWeight: 700 }}>
                Tipografía
                <select value={settings.tipografia} onChange={event => updateSetting('tipografia', event.target.value)} style={inputStyle}>
                  {FONT_OPTIONS.map(font => <option key={font} value={font}>{font}</option>)}
                </select>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label style={{ display: 'grid', gap: 7, color: '#41483a', fontSize: 13, fontWeight: 700 }}>
                  Tamaño: {settings.tamano} pt
                  <input type="range" min="14" max="52" value={settings.tamano}
                    onChange={event => updateSetting('tamano', Number(event.target.value))} />
                </label>
                <label style={{ display: 'grid', gap: 7, color: '#41483a', fontSize: 13, fontWeight: 700 }}>
                  Color del texto
                  <input type="color" value={settings.color} onChange={event => updateSetting('color', event.target.value)}
                    style={{ width: '100%', height: 40, border: '1px solid #d7dbc9', borderRadius: 7, background: '#fff' }} />
                </label>
              </div>
              <button type="submit" disabled={saving || !settings.mensaje.trim() || (!currentBackground && !file)}
                style={{ padding: '11px 16px', background: saving ? '#8a9b69' : '#476500', color: '#fff', border: 0, borderRadius: 7, fontWeight: 700, cursor: saving ? 'wait' : 'pointer' }}>
                {saving ? 'Guardando…' : 'Guardar plantilla'}
              </button>
              {feedback && <p role="status" style={{ margin: 0, color: feedback.includes('guardada') ? '#476500' : '#a83224', fontSize: 13 }}>{feedback}</p>}
            </section>

            <section>
              <h2 style={{ color: '#41483a', fontSize: 15, margin: '0 0 10px' }}>Vista previa</h2>
              <div style={{ aspectRatio: '768 / 1024', width: '100%', maxHeight: '75vh', position: 'relative', overflow: 'hidden', background: '#f7f4e9', border: '1px solid #e2e3d6', borderRadius: 6 }}>
                {hasBackground && <img src={previewBackground} alt="Fondo de la carta navideña" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }} />}
                {hasBackground && <div style={{ position: 'absolute', top: '18%', left: '16%', width: '68%', height: '63%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', color: settings.color, fontFamily: settings.tipografia, overflow: 'hidden', overflowWrap: 'anywhere' }}>
                  <img src={logoLili} alt="Logo de Lili y su Sazón" style={{ width: '15%', aspectRatio: '1', objectFit: 'cover', borderRadius: '50%', marginBottom: '3%' }} />
                  <span style={{ fontSize: 'clamp(10px, 1.6vw, 18px)', fontWeight: 700 }}>Con cariño para</span>
                  <strong style={{ fontSize: 'clamp(13px, 2.2vw, 25px)', margin: '3% 0' }}>Nombre del cliente</strong>
                  <span style={{ fontSize: `clamp(10px, ${Math.min(settings.tamano / 12, 3)}vw, 28px)`, lineHeight: 1.3, whiteSpace: 'pre-wrap' }}>{settings.mensaje || 'El mensaje navideño aparecerá aquí.'}</span>
                  <span style={{ fontSize: 'clamp(9px, 1.4vw, 15px)', marginTop: '5%', fontWeight: 700 }}>Lili y su Sazón Completa</span>
                  <span style={{ fontSize: 'clamp(8px, 1.1vw, 12px)' }}>(+57) 3177719249 · {new Date().toLocaleDateString('es-CO')}</span>
                </div>}
                {!hasBackground && <p style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#747967' }}>Selecciona un fondo para previsualizar.</p>}
              </div>
            </section>
          </form>
        )}
      </main>
    </AppLayout>
  );
}