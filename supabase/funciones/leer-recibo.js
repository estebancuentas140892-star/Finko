// leer-recibo: la Edge Function que lee la foto de un recibo con IA
// (LEC.8, ADR 241).
//
// Recibe { imagen: "data:image/jpeg;base64,..." } de una persona con sesión
// iniciada, se la manda a Qwen3.8-27B (modelo abierto de Qwen que lee
// imágenes) en el plan gratuito de Groq y devuelve { texto }. Finko interpreta ese texto con
// las mismas reglas de siempre (documentos/logic.js).
//
// Se crea en el panel de Supabase: Edge Functions > Deploy a new function >
// Via Editor, con el nombre `leer-recibo`, pegando este archivo completo.
// Necesita el secreto GROQ_API_KEY (Edge Functions > Secrets). El plan
// gratuito de Groq no pide tarjeta; al pasar su límite diario responde 429 y
// la app lee con Tesseract. La clave
// vive solo ahí: nunca en el repo ni en el teléfono.
//
// Es JavaScript simple a propósito: el editor de Supabase lo acepta tal cual.

const MODELO = 'qwen/qwen3.8-27b';
const API = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_CARACTERES = 4_000_000; // unos 3 MB de foto: la app manda menos de 1.

const INSTRUCCIONES = [
  'Eres el lector de recibos de una app de finanzas personales de Colombia.',
  'Transcribe el recibo de la foto línea por línea, en el mismo orden en que está impreso.',
  'Copia todos los bloques de texto, también los pequeños y los que van en columnas al lado del logo o del encabezado (nombre del dueño, NIT, régimen, resolución): escribe cada bloque completo, de arriba abajo y de izquierda a derecha.',
  'Copia los valores con el formato del papel (por ejemplo $10.800, 10,800 o 1\'000.000 con el apóstrofo de los millones).',
  'En un formulario o talonario escrito a mano, pon cada rótulo impreso en la misma línea que lo que se escribió en su casilla (por ejemplo "TOTAL $ 92.000" o "FECHA 02 08 23").',
  'No copies casillas vacías ni rayas o guiones de relleno.',
  'Copia cada número (NIT, teléfono, código, valor) carácter por carácter, tal como está impreso: nunca lo completes ni lo corrijas con dígitos de otra parte del recibo.',
  'Solo si un número está tachado, rayado con esfero o tapado, escribe el valor impreso que se alcanza a leer o que se deduce del resto del recibo (subtotal, IVA, total, cantidades).',
  'No agregues líneas que no estén en el papel, ni comentarios, ni explicaciones.',
  'Devuelve solo el texto del recibo.',
].join(' ');

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const responder = (estado, cuerpo) => new Response(JSON.stringify(cuerpo), {
  status: estado,
  headers: { ...CORS, 'Content-Type': 'application/json' },
});

/** Solo una persona con sesión de Finko puede gastar la clave. */
async function hayUsuario(req) {
  const autorizacion = req.headers.get('authorization') ?? '';
  if (!autorizacion.startsWith('Bearer ')) return false;
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { authorization: autorizacion, apikey: req.headers.get('apikey') ?? '' },
  });
  return r.ok;
}

/**
 * El texto sin lo que no es del recibo: lo que Qwen piensa entre <think> y
 * </think>, las líneas que son solo rayas o puntos y la tercera copia
 * seguida de una línea (a veces el modelo se queda copiando la misma raya hasta el
 * límite de tokens).
 */
function limpiar(texto) {
  const lineas = [];
  for (const l of texto.replace(/<think>[\s\S]*?<\/think>/g, '').split('\n')) {
    const t = l.replace(/[-_.=*~·]{4,}\s*$/, '').trimEnd();
    // Dos productos iguales seguidos pueden ser reales; tres ya es el bucle.
    if (t.trim() && !/^[\s\-_.=*~·|]*$/.test(t) && !(t === lineas.at(-1) && t === lineas.at(-2))) lineas.push(t);
  }
  return lineas.join('\n').trim();
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return responder(405, { message: 'Solo POST' });
  if (!(await hayUsuario(req))) return responder(401, { message: 'Inicia sesión para leer con IA' });

  let imagen = '';
  try {
    ({ imagen } = await req.json());
  } catch {
    return responder(400, { message: 'Cuerpo inválido' });
  }
  if (typeof imagen !== 'string' || !imagen.startsWith('data:image/') || imagen.length > MAX_CARACTERES) {
    return responder(400, { message: 'Imagen inválida' });
  }

  const clave = Deno.env.get('GROQ_API_KEY');
  if (!clave) return responder(500, { message: 'Falta GROQ_API_KEY' });

  const r = await fetch(API, {
    method: 'POST',
    headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODELO,
      temperature: 0,
      max_tokens: 2000,
      messages: [
        { role: 'system', content: INSTRUCCIONES },
        { role: 'user', content: [{ type: 'image_url', image_url: { url: imagen } }] },
      ],
    }),
  });
  if (!r.ok) return responder(502, { message: `El modelo respondió ${r.status}` });
  const datos = await r.json();
  // Qwen puede pensar en voz alta entre <think> y </think>: eso no es el recibo.
  const texto = limpiar(String(datos?.choices?.[0]?.message?.content ?? ''));
  if (!texto) return responder(502, { message: 'El modelo no devolvió texto' });
  return responder(200, { texto });
});
