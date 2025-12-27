import { useState } from 'react';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { uploadVoice } from '../services/voiceApi';
import './VoiceRecorder.css';

/**
 * Componente para grabar la voz del usuario
 * Esta grabación se usará como referencia para CLONAR la voz con XTTS
 */
export function VoiceRecorder({ onVoiceUploaded }) {
  const {
    isRecording,
    audioBlob,
    audioUrl,
    duration,
    error: recordError,
    startRecording,
    stopRecording,
    clearRecording,
  } = useAudioRecorder();

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const handleUpload = async () => {
    if (!audioBlob) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const result = await uploadVoice(audioBlob);
      setUploadSuccess(true);
      onVoiceUploaded?.(result);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleClear = () => {
    clearRecording();
    setUploadSuccess(false);
    setUploadError(null);
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="voice-recorder">
      <h2>🎙️ Paso 1: Graba tu voz</h2>
      
      <div className="recorder-tips">
        <h4>📝 Recomendaciones para una buena clonación:</h4>
        <ul>
          <li><strong>Duración:</strong> Entre 10 y 30 segundos</li>
          <li><strong>Contenido:</strong> Lee un texto variado (diferentes palabras y entonaciones)</li>
          <li><strong>Ambiente:</strong> Silencioso, sin eco ni ruido de fondo</li>
          <li><strong>Micrófono:</strong> A 15-20cm de tu boca</li>
          <li><strong>Habla:</strong> Natural, clara, sin prisa</li>
        </ul>
      </div>

      <div className="recorder-controls">
        {!isRecording && !audioBlob && (
          <button 
            className="btn btn-record"
            onClick={startRecording}
          >
            🎤 Iniciar Grabación
          </button>
        )}

        {isRecording && (
          <div className="recording-status">
            <div className="recording-indicator">
              <span className="pulse"></span>
              Grabando...
            </div>
            <div className="duration">{formatDuration(duration)}</div>
            <button 
              className="btn btn-stop"
              onClick={stopRecording}
            >
              ⏹️ Detener
            </button>
          </div>
        )}

        {audioBlob && !isRecording && (
          <div className="recording-preview">
            <div className="preview-header">
              <span>✅ Grabación lista ({formatDuration(duration)})</span>
            </div>
            
            <audio controls src={audioUrl} className="audio-preview" />

            <div className="preview-actions">
              <button 
                className="btn btn-secondary"
                onClick={handleClear}
                disabled={isUploading}
              >
                🗑️ Borrar
              </button>
              
              <button 
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={isUploading || uploadSuccess}
              >
                {isUploading ? '⏳ Subiendo...' : uploadSuccess ? '✅ Subido' : '📤 Usar esta voz'}
              </button>
            </div>
          </div>
        )}
      </div>

      {recordError && (
        <div className="error-message">
          ❌ Error: {recordError}
        </div>
      )}

      {uploadError && (
        <div className="error-message">
          ❌ Error al subir: {uploadError}
        </div>
      )}

      {uploadSuccess && (
        <div className="success-message">
          ✅ ¡Tu voz ha sido guardada! Ahora puedes escribir texto para escucharlo con tu voz clonada.
        </div>
      )}
    </div>
  );
}
