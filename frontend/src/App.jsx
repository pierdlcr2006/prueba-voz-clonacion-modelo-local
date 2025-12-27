import { useState, useEffect } from 'react';
import { VoiceRecorder } from './components/VoiceRecorder';
import { TextToSpeech } from './components/TextToSpeech';
import { getSpeakerStatus, healthCheck } from './services/voiceApi';
import './App.css';

/**
 * MVP de Clonación de Voz con Coqui XTTS v2
 * 
 * Flujo:
 * 1. Usuario graba su voz desde el navegador
 * 2. La grabación se sube al backend como speaker_wav
 * 3. Usuario escribe texto
 * 4. Backend genera audio CLONANDO la voz del usuario con XTTS v2
 * 5. Usuario escucha el resultado
 */
function App() {
  const [isVoiceReady, setIsVoiceReady] = useState(false);
  const [backendStatus, setBackendStatus] = useState('checking');
  const [speakerDuration, setSpeakerDuration] = useState(null);

  // Verificar conexión con backend al cargar
  useEffect(() => {
    const checkBackend = async () => {
      try {
        await healthCheck();
        setBackendStatus('connected');
        
        // Verificar si ya hay una grabación guardada
        const status = await getSpeakerStatus();
        if (status.exists) {
          setIsVoiceReady(true);
          setSpeakerDuration(status.duration_seconds);
        }
      } catch (err) {
        console.error('Backend no disponible:', err);
        setBackendStatus('disconnected');
      }
    };

    checkBackend();
  }, []);

  const handleVoiceUploaded = (result) => {
    setIsVoiceReady(true);
    setSpeakerDuration(result.duration_seconds);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>🎤 Voice Clone MVP</h1>
        <p className="subtitle">
          Clona tu voz con <strong>Coqui XTTS v2</strong> y genera audio personalizado
        </p>
        
        <div className={`backend-status ${backendStatus}`}>
          {backendStatus === 'checking' && '🔄 Conectando con el servidor...'}
          {backendStatus === 'connected' && '✅ Servidor conectado'}
          {backendStatus === 'disconnected' && '❌ Servidor no disponible - Inicia el backend'}
        </div>
      </header>

      <main className="app-main">
        {backendStatus === 'disconnected' ? (
          <div className="connection-error">
            <h2>⚠️ No se puede conectar al servidor</h2>
            <p>Asegúrate de que el backend está corriendo:</p>
            <code>cd backend && python main.py</code>
            <button 
              className="btn btn-retry"
              onClick={() => window.location.reload()}
            >
              🔄 Reintentar conexión
            </button>
          </div>
        ) : (
          <>
            {isVoiceReady && speakerDuration && (
              <div className="voice-loaded-banner">
                ✅ Tu voz está lista ({speakerDuration.toFixed(1)}s de grabación)
              </div>
            )}
            
            <VoiceRecorder onVoiceUploaded={handleVoiceUploaded} />
            <TextToSpeech isVoiceReady={isVoiceReady} />
          </>
        )}
      </main>

      <footer className="app-footer">
        <div className="tech-stack">
          <span>🐸 Coqui XTTS v2</span>
          <span>⚡ FastAPI</span>
          <span>⚛️ React + Vite</span>
        </div>
        <p>
          <strong>Nota:</strong> Este es un MVP para validar clonación de voz. 
          La primera generación puede tardar más mientras se carga el modelo.
        </p>
      </footer>
    </div>
  );
}

export default App;
