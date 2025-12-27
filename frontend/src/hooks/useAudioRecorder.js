import { useState, useRef, useCallback } from 'react';

/**
 * Hook personalizado para grabar audio desde el micrófono del navegador
 * Devuelve WAV para compatibilidad con Coqui XTTS
 */
export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const startTimeRef = useRef(null);
  const timerRef = useRef(null);

  /**
   * Inicia la grabación de audio
   */
  const startRecording = useCallback(async () => {
    try {
      setError(null);
      chunksRef.current = [];

      // Solicitar acceso al micrófono
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,        // Mono
          sampleRate: 22050,      // Frecuencia para XTTS
          echoCancellation: true,
          noiseSuppression: true,
        }
      });

      // Crear MediaRecorder
      // Intentamos usar WAV, pero si no está soportado, usamos lo que haya disponible
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/wav')) {
        mimeType = 'audio/wav';
      } else if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        // Crear blob con los chunks grabados
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        
        // Crear URL para reproducir
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);

        // Detener el stream
        stream.getTracks().forEach(track => track.stop());
      };

      // Iniciar grabación
      mediaRecorder.start(100); // Capturar cada 100ms
      startTimeRef.current = Date.now();
      setIsRecording(true);

      // Timer para actualizar duración
      timerRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 1000);

    } catch (err) {
      console.error('Error al iniciar grabación:', err);
      setError(err.message || 'No se pudo acceder al micrófono');
    }
  }, []);

  /**
   * Detiene la grabación de audio
   */
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [isRecording]);

  /**
   * Limpia la grabación actual
   */
  const clearRecording = useCallback(() => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setDuration(0);
    setError(null);
  }, [audioUrl]);

  return {
    isRecording,
    audioBlob,
    audioUrl,
    duration,
    error,
    startRecording,
    stopRecording,
    clearRecording,
  };
}
