import { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import AppLayout from '../components/AppLayout.jsx';
import api from '../lib/api.js';
import logoLili from '../assets/LOGO_LILI.jpg';

const COMPANY = 'Lili y su Sazón Completa';
const CONTACT = '(+57) 317 771 9249';
const FONT_MAP = { Georgia: 'times', 'Times New Roman': 'times', Arial: 'helvetica', Verdana: 'helvetica' };
const today = () => new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });

const loadImage = (source) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = source;
});

function fitMessage(pdf, message, font, initialSize, width, maxHeight) {
  let size = initialSize;
  let lines = [];
  pdf.setFont(font, 'normal');
  do {
    pdf.setFontSize(size);
    lines = pdf.splitTextToSize(message, width);
    if (lines.length * size * 0.42 <= maxHeight || size <= 13) break;
    size -= 1;
  } while (size > 12);
  const maxLines = Math.max(1, Math.floor(maxHeight / (size * 0.42)));
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] = `${String(lines[maxLines - 1]).replace(/[.,;: ]+$/, '')}…`;
  }
  return { lines, size };
}

async function buildLetter(customer, settings) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter', compress: true });
  const backgroundFormat = settings.fondo_data.startsWith('data:image/png') ? 'PNG' : 'JPEG';
  pdf.addImage(settings.fondo_data, backgroundFormat, 0, 0, 216, 279);

  const font = FONT_MAP[settings.tipografia] || 'times';
  const centerX = 108;
  const messageWidth = 128;
  const textColor = settings.color.match(/^#[0-9a-f]{6}$/i) ? settings.color : '#476500';
  const rgb = textColor.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16));
  pdf.setTextColor(...rgb);
  pdf.setFont(font, 'normal');

  const logo = await loadImage(logoLili);
  pdf.addImage(logo, 'JPEG', centerX - 10, 52, 20, 20);
  pdf.setFontSize(13);
  pdf.text('Con cariño para', centerX, 81, { align: 'center' });

  let customerSize = 23;
  pdf.setFont(font, 'bold');
  let customerLines = pdf.splitTextToSize(customer.nombre, messageWidth);
  while (customerLines.length > 2 && customerSize > 15) {
    customerSize -= 1;
    pdf.setFontSize(customerSize);
    customerLines = pdf.splitTextToSize(customer.nombre, messageWidth);
  }
  pdf.setFontSize(customerSize);
  pdf.text(customerLines.slice(0, 2), centerX, 94, { align: 'center', lineHeightFactor: 1.1 });

  const message = fitMessage(pdf, settings.mensaje, font, Number(settings.tamano) || 25, messageWidth, 53);
  pdf.setFont(font, 'normal');
  pdf.setFontSize(message.size);
  pdf.text(message.lines, centerX, 112, { align: 'center', lineHeightFactor: 1.25 });

  pdf.setFont(font, 'bold');
  pdf.setFontSize(15);
  pdf.text(COMPANY, centerX, 183, { align: 'center' });
  pdf.setFont(font, 'normal');
  pdf.setFontSize(11);
  pdf.text(CONTACT, centerX, 190, { align: 'center' });
  pdf.text(today(), centerX, 198, { align: 'center' });
  return pdf;
}

export default function CartaNavidenaPage() {
  const [clients, setClients] = useState([]);
  const [settings, setSettings] = useState(null);
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/clientes', { params: { page: 1, limit: 1000 } }),
      api.get('/carta-navidena/plantilla'),
    ]).then(([clientsResponse, settingsResponse]) => {
      setClients(clientsResponse.data.data || []);
      setSettings(settingsResponse.data.data);
    }).catch((requestError) => {
      setError(requestError.response?.data?.message || 'No se pudieron cargar los datos de las cartas.');
    }).finally(() => setLoading(false));
  }, []);

  const visibleClients = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase('es');
    return clients.filter(client => client.nombre.toLocaleLowerCase('es').includes(normalized));
  }, [clients, search]);

  const selectedClients = useMemo(() => clients.filter(client => selected.includes(client.id_cliente)), [clients, selected]);

  const toggleClient = (id) => {
    setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    setGenerated([]);
  };

  const toggleVisibleClients = () => {
    const visibleIds = visibleClients.map(client => client.id_cliente);
    const allVisibleSelected = visibleIds.every(id => selected.includes(id));
    setSelected(current => allVisibleSelected
      ? current.filter(id => !visibleIds.includes(id))
      : [...new Set([...current, ...visibleIds])]);
    setGenerated([]);
  };

  const showPreview = async () => {
    if (!selectedClients.length || !settings) return;
    setError('');
    try {
      const pdf = await buildLetter(selectedClients[0], settings);
      setPreview({ customer: selectedClients[0], url: URL.createObjectURL(pdf.output('blob')) });
    } catch {
      setError('No se pudo preparar la vista previa de la carta.');
    }
  };

  const generateLetters = async () => {
    if (!selectedClients.length || !settings) return;
    setGenerating(true);
    setError('');
    setGenerated([]);
    try {
      const files = [];
      for (const customer of selectedClients) {
        const pdf = await buildLetter(customer, settings);
        const safeName = customer.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
        files.push({ name: `Carta-Navidena-${safeName || customer.id_cliente}.pdf`, url: URL.createObjectURL(pdf.output('blob')) });
      }
      setGenerated(files);
    } catch {
      setError('Ocurrió un error al generar las cartas seleccionadas.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <AppLayout activeKey="carta-navidad"><p style={{ padding: 24 }}>Cargando clientes y plantilla…</p></AppLayout>;

  return (
    <AppLayout activeKey="carta-navidad">
      <main style={{ padding: 24, maxWidth: 1050, margin: '0 auto', fontFamily: 'Manrope, sans-serif' }}>
        <header style={{ marginBottom: 22 }}>
          <h1 style={{ color: '#24291f', fontSize: 26, margin: 0 }}>🎄 Descargar Carta Navideña</h1>
          <p style={{ color: '#68715d', fontSize: 14, margin: '6px 0 0' }}>Selecciona clientes y genera un PDF personalizado para cada uno.</p>
        </header>

        {!settings ? <section role="status" style={{ padding: 18, borderLeft: '4px solid #c78d21', background: '#fff9e8', color: '#55451e' }}>
          Primero debe configurarse una plantilla navideña desde Configuración.
        </section> : <>
          <section style={{ background: '#fff', border: '1px solid #e2e3d6', borderRadius: 8, padding: 18, marginBottom: 18 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 14 }}>
              <input aria-label="Buscar clientes" value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar cliente…"
                style={{ flex: '1 1 220px', padding: '10px 12px', border: '1px solid #d7dbc9', borderRadius: 7, font: '14px Manrope, sans-serif' }} />
              <button onClick={toggleVisibleClients} style={{ padding: '9px 12px', border: '1px solid #d7dbc9', borderRadius: 7, background: '#fff', color: '#476500', fontWeight: 700, cursor: 'pointer' }}>
                {visibleClients.length && visibleClients.every(client => selected.includes(client.id_cliente)) ? 'Quitar visibles' : 'Seleccionar visibles'}
              </button>
              <span style={{ color: '#68715d', fontSize: 13 }}>{selected.length} seleccionados</span>
            </div>
            <div style={{ maxHeight: 330, overflowY: 'auto', borderTop: '1px solid #eef0e8' }}>
              {visibleClients.map(client => <label key={client.id_cliente} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 4px', borderBottom: '1px solid #eef0e8', color: '#30372b', fontSize: 14, cursor: 'pointer' }}>
                <input type="checkbox" checked={selected.includes(client.id_cliente)} onChange={() => toggleClient(client.id_cliente)} />
                <span style={{ flex: 1 }}>{client.nombre}</span>
                <span style={{ color: '#79816d', fontSize: 12 }}>{client.telefono || ''}</span>
              </label>)}
              {!visibleClients.length && <p style={{ color: '#68715d', fontSize: 13 }}>No hay clientes que coincidan.</p>}
            </div>
          </section>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <button onClick={showPreview} disabled={!selected.length || generating} style={{ padding: '10px 16px', border: '1px solid #476500', borderRadius: 7, background: '#fff', color: '#476500', fontWeight: 700, cursor: selected.length ? 'pointer' : 'not-allowed' }}>
              Vista previa{selected.length ? ` · ${selectedClients[0]?.nombre}` : ''}
            </button>
            <button onClick={generateLetters} disabled={!selected.length || generating} style={{ padding: '10px 16px', border: 0, borderRadius: 7, background: '#476500', color: '#fff', fontWeight: 700, cursor: selected.length && !generating ? 'pointer' : 'not-allowed' }}>
              {generating ? 'Generando…' : `Generar ${selected.length || ''} PDF${selected.length === 1 ? '' : 's'}`}
            </button>
            {error && <span role="alert" style={{ color: '#a83224', fontSize: 13 }}>{error}</span>}
          </div>

          {generated.length > 0 && <section style={{ marginTop: 22, padding: 16, border: '1px solid #d9e3ca', borderRadius: 8, background: '#f8fbf2' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 16, color: '#35451f' }}>{generated.length} carta{generated.length === 1 ? '' : 's'} lista{generated.length === 1 ? '' : 's'} para descargar</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {generated.map(file => <a key={file.name} href={file.url} download={file.name} style={{ padding: '8px 11px', border: '1px solid #b8c89c', borderRadius: 6, color: '#476500', background: '#fff', textDecoration: 'none', fontSize: 13, fontWeight: 700 }}>{file.name}</a>)}
            </div>
          </section>}
        </>}
      </main>

      {preview && <div onClick={event => { if (event.target === event.currentTarget) { URL.revokeObjectURL(preview.url); setPreview(null); } }}
        style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(20,25,17,.72)', display: 'grid', placeItems: 'center', padding: 18 }}>
        <section style={{ width: 'min(92vw, 520px)', height: 'min(90vh, 760px)', display: 'flex', flexDirection: 'column', background: '#fff', borderRadius: 8, overflow: 'hidden' }}>
          <header style={{ padding: '12px 16px', background: '#476500', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Vista previa · {preview.customer.nombre}</strong>
            <button onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null); }} aria-label="Cerrar vista previa" style={{ border: 0, background: 'transparent', color: '#fff', fontSize: 22, cursor: 'pointer' }}>×</button>
          </header>
          <iframe title={`Vista previa de carta para ${preview.customer.nombre}`} src={preview.url} style={{ border: 0, flex: 1, width: '100%' }} />
        </section>
      </div>}
    </AppLayout>
  );
}