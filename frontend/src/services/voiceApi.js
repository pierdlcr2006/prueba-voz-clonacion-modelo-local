/**
 * Servicio para comunicación con el backend de clonación de voz
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/**
 * Sube la grabación de voz del usuario al backend
 * Esta grabación se usará como speaker_wav para clonar la voz
 * 
 * @param {Blob} audioBlob - Blob con el audio grabado
 * @returns {Promise<Object>} - Respuesta del servidor
 */
export async function uploadVoice(audioBlob) {
  const formData = new FormData();
  formData.append('file', audioBlob, 'recording.wav');

  const response = await fetch(`${API_BASE_URL}/upload-voice`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
    throw new Error(error.detail || 'Error al subir la grabación');
  }

  return response.json();
}

/**
 * Sintetiza texto usando la voz clonada del usuario
 * 
 * @param {string} text - Texto a sintetizar
 * @param {string} language - Código de idioma (default: 'es')
 * @returns {Promise<Blob>} - Blob con el audio WAV generado
 */
export async function synthesizeSpeech(text, language = 'es') {
  const response = await fetch(`${API_BASE_URL}/synthesize`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text, language }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
    throw new Error(error.detail || 'Error al generar el audio');
  }

  return response.blob();
}

/**
 * Verifica si hay una grabación de voz guardada en el backend
 * 
 * @returns {Promise<Object>} - Estado del speaker (exists, duration_seconds)
 */
export async function getSpeakerStatus() {
  const response = await fetch(`${API_BASE_URL}/speaker-status`);
  
  if (!response.ok) {
    throw new Error('Error al verificar estado del speaker');
  }

  return response.json();
}

/**
 * Elimina la grabación de voz del backend
 * 
 * @returns {Promise<Object>} - Confirmación de eliminación
 */
export async function clearVoice() {
  const response = await fetch(`${API_BASE_URL}/clear-voice`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('Error al eliminar la grabación');
  }

  return response.json();
}

/**
 * Verifica la salud del backend
 * 
 * @returns {Promise<Object>} - Estado del servicio
 */
export async function healthCheck() {
  const response = await fetch(`${API_BASE_URL}/health`);
  
  if (!response.ok) {
    throw new Error('El servidor no está disponible');
  }

  return response.json();
}
