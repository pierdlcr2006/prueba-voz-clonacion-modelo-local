import { useState } from 'react';
import { synthesizeSpeech } from '../services/voiceApi';
import './TextToSpeech.css';

/**
 * Componente para escribir texto y generar audio con la voz CLONADA
 * El audio se genera usando XTTS v2 con speaker_wav del usuario
 */
export function TextToSpeech({ isVoiceReady }) {
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('es');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!text.trim()) return;
    if (!isVoiceReady) {
      setError('Primero debes grabar y subir tu voz');
      return;
    }

    setIsGenerating(true);
    setError(null);

    // Limpiar audio anterior
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }

    try {
      // Llamar al backend para generar audio con la voz clonada
      const audioBlob = await synthesizeSpeech(text, language);
      const url = URL.createObjectURL(audioBlob);
      setAudioUrl(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClear = () => {
    setText('');
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setError(null);
  };

  const sampleTexts = [
    "Hola, esta es mi voz clonada usando inteligencia artificial.",
    "La tecnología de clonación de voz es impresionante.",
    "Bienvenidos a la plataforma de aprendizaje con voz personalizada.",
  ];

  return (
    <div className={`text-to-speech ${!isVoiceReady ? 'disabled' : ''}`}>
      <h2>✍️ Paso 2: Escribe el texto</h2>

      {!isVoiceReady && (
        <div className="warning-message">
          ⚠️ Primero graba y sube tu voz para poder usar la clonación
        </div>
      )}

      <form onSubmit={handleSubmit} className="tts-form">
        <div className="form-group">
          <label htmlFor="text-input">Texto a sintetizar:</label>
          <textarea
            id="text-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escribe aquí el texto que quieres escuchar con tu voz clonada..."
            rows={4}
            maxLength={1000}
            disabled={!isVoiceReady}
          />
          <div className="char-count">{text.length} / 1000 caracteres</div>
        </div>

        <div className="form-group">
          <label htmlFor="language-select">Idioma:</label>
          <select
            id="language-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={!isVoiceReady}
          >
            <option value="es">🇪🇸 Español</option>
            <option value="en">🇺🇸 English</option>
            <option value="pt">🇧🇷 Português</option>
            <option value="fr">🇫🇷 Français</option>
            <option value="de">🇩🇪 Deutsch</option>
            <option value="it">🇮🇹 Italiano</option>
          </select>
        </div>

        <div className="sample-texts">
          <span className="sample-label">Textos de ejemplo:</span>
          <div className="sample-buttons">
            {sampleTexts.map((sample, index) => (
              <button
                key={index}
                type="button"
                className="btn-sample"
                onClick={() => setText(sample)}
                disabled={!isVoiceReady}
              >
                📝 Ejemplo {index + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClear}
            disabled={!text && !audioUrl}
          >
            🗑️ Limpiar
          </button>
          
          <button
            type="submit"
            className="btn btn-generate"
            disabled={!isVoiceReady || !text.trim() || isGenerating}
          >
            {isGenerating ? (
              <>
                <span className="spinner"></span>
                Generando audio...
              </>
            ) : (
              '🔊 Generar con mi voz'
            )}
          </button>
        </div>
      </form>

      {error && (
        <div className="error-message">
          ❌ {error}
        </div>
      )}

      {audioUrl && (
        <div className="audio-result">
          <h3>🎧 Audio generado con tu voz clonada:</h3>
          <audio controls src={audioUrl} autoPlay className="audio-player" />
          <a 
            href={audioUrl} 
            download="mi_voz_clonada.wav" 
            className="btn btn-download"
          >
            💾 Descargar audio
          </a>
        </div>
      )}

      {isGenerating && (
        <div className="generating-info">
          <div className="loading-animation">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <p>Generando audio con XTTS v2...</p>
          <small>Esto puede tomar entre 5-30 segundos dependiendo del texto</small>
        </div>
      )}
    </div>
  );
}
