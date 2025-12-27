"""
MVP - Voice Cloning con Coqui XTTS v2
Backend FastAPI simple para clonar voz y generar TTS.
"""

import os
import uuid
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import torch

# Configuración de directorios
BASE_DIR = Path(__file__).parent
AUDIO_DIR = BASE_DIR / "audio"
OUTPUT_DIR = BASE_DIR / "output"

# Crear directorios si no existen
AUDIO_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)

# Path del archivo de voz clonada
SPEAKER_WAV_PATH = AUDIO_DIR / "speaker.wav"

# Inicializar FastAPI
app = FastAPI(
    title="Voice Cloning MVP",
    description="API para clonar voz usando Coqui XTTS v2",
    version="1.0.0"
)

# Configurar CORS para permitir requests desde el frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Variable global para el modelo TTS (se carga una sola vez)
tts_model = None


def get_tts_model():
    """Cargar el modelo XTTS v2 de forma lazy."""
    global tts_model
    if tts_model is None:
        print("🔄 Cargando modelo XTTS v2... (esto puede tardar unos minutos)")
        from TTS.api import TTS
        
        # Detectar dispositivo
        device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"📱 Usando dispositivo: {device}")
        
        # Cargar XTTS v2
        tts_model = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to(device)
        print("✅ Modelo XTTS v2 cargado correctamente")
    
    return tts_model


class TextRequest(BaseModel):
    """Schema para la petición de texto a sintetizar."""
    text: str
    language: str = "es"  # Español por defecto


@app.get("/")
async def root():
    """Endpoint de health check."""
    return {
        "status": "ok",
        "message": "Voice Cloning MVP API",
        "speaker_ready": SPEAKER_WAV_PATH.exists()
    }


@app.get("/health")
async def health_check():
    """Verificar estado del sistema."""
    return {
        "status": "healthy",
        "speaker_wav_exists": SPEAKER_WAV_PATH.exists(),
        "cuda_available": torch.cuda.is_available(),
        "device": "cuda" if torch.cuda.is_available() else "cpu"
    }


@app.post("/upload-voice")
async def upload_voice(file: UploadFile = File(...)):
    """
    Subir archivo de audio para usar como voz clonada.
    El archivo se guarda como speaker.wav y se usa para todas las síntesis.
    
    Recomendaciones de audio:
    - Duración: 6-15 segundos de voz clara
    - Sin ruido de fondo
    - Una sola persona hablando
    - Formato: WAV preferido
    """
    try:
        # Validar que sea un archivo de audio
        if not file.content_type or not file.content_type.startswith("audio/"):
            raise HTTPException(
                status_code=400, 
                detail="El archivo debe ser de audio (WAV, WebM, etc.)"
            )
        
        # Leer el contenido del archivo
        content = await file.read()
        
        if len(content) == 0:
            raise HTTPException(status_code=400, detail="El archivo está vacío")
        
        # Guardar archivo temporal
        temp_path = AUDIO_DIR / f"temp_{uuid.uuid4().hex[:8]}"
        with open(temp_path, "wb") as f:
            f.write(content)
        
        # Convertir a WAV usando pydub (maneja WebM, MP3, etc.)
        try:
            from pydub import AudioSegment
            
            # Cargar audio (pydub detecta el formato)
            audio = AudioSegment.from_file(str(temp_path))
            
            # Convertir a mono, 22050Hz (óptimo para XTTS)
            audio = audio.set_channels(1)
            audio = audio.set_frame_rate(22050)
            
            # Exportar como WAV PCM 16-bit
            audio.export(
                str(SPEAKER_WAV_PATH),
                format="wav",
                parameters=["-acodec", "pcm_s16le"]
            )
            
            # Calcular duración
            duration_seconds = len(audio) / 1000.0
            
            print(f"✅ Audio convertido: {duration_seconds:.1f}s, mono, 22050Hz")
            
        finally:
            # Limpiar archivo temporal
            if temp_path.exists():
                temp_path.unlink()
        
        file_size_kb = SPEAKER_WAV_PATH.stat().st_size / 1024
        
        return {
            "status": "success",
            "message": "Voz subida correctamente",
            "filename": "speaker.wav",
            "size_kb": round(file_size_kb, 2),
            "duration_seconds": round(duration_seconds, 2)
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al guardar el audio: {str(e)}")


@app.post("/synthesize")
async def synthesize_speech(request: TextRequest):
    """
    Sintetizar texto usando la voz clonada.
    
    Args:
        request: Objeto con el texto a sintetizar y el idioma
        
    Returns:
        Archivo WAV con el audio generado
    """
    # Verificar que existe el archivo de voz
    if not SPEAKER_WAV_PATH.exists():
        raise HTTPException(
            status_code=400,
            detail="No hay voz clonada. Primero sube un audio con /upload-voice"
        )
    
    # Validar texto
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="El texto no puede estar vacío")
    
    if len(text) > 1000:
        raise HTTPException(
            status_code=400, 
            detail="El texto es muy largo. Máximo 1000 caracteres."
        )
    
    try:
        # Obtener el modelo
        tts = get_tts_model()
        
        # Generar nombre único para el archivo de salida
        output_filename = f"output_{uuid.uuid4().hex[:8]}.wav"
        output_path = OUTPUT_DIR / output_filename
        
        print(f"🎤 Sintetizando: '{text[:50]}...' en idioma {request.language}")
        
        # Generar audio con XTTS v2
        tts.tts_to_file(
            text=text,
            file_path=str(output_path),
            speaker_wav=str(SPEAKER_WAV_PATH),
            language=request.language
        )
        
        print(f"✅ Audio generado: {output_filename}")
        
        # Devolver el archivo de audio
        return FileResponse(
            path=str(output_path),
            media_type="audio/wav",
            filename=output_filename,
            headers={
                "Content-Disposition": f"attachment; filename={output_filename}"
            }
        )
    
    except Exception as e:
        print(f"❌ Error en síntesis: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error al generar audio: {str(e)}")


@app.delete("/clear-voice")
async def clear_voice():
    """Eliminar la voz clonada actual."""
    if SPEAKER_WAV_PATH.exists():
        os.remove(SPEAKER_WAV_PATH)
        return {"status": "success", "message": "Voz eliminada"}
    return {"status": "info", "message": "No había voz guardada"}


@app.get("/speaker-status")
async def speaker_status():
    """Verificar si hay una voz clonada disponible."""
    exists = SPEAKER_WAV_PATH.exists()
    size_kb = 0
    if exists:
        size_kb = round(SPEAKER_WAV_PATH.stat().st_size / 1024, 2)
    
    return {
        "exists": exists,
        "size_kb": size_kb
    }


# Limpiar archivos de output antiguos al iniciar
@app.on_event("startup")
async def startup_event():
    """Limpiar archivos temporales antiguos al iniciar."""
    print("🚀 Iniciando Voice Cloning MVP...")
    
    # Limpiar outputs antiguos
    for file in OUTPUT_DIR.glob("output_*.wav"):
        try:
            os.remove(file)
        except:
            pass
    
    print(f"📁 Directorio de audio: {AUDIO_DIR}")
    print(f"📁 Directorio de output: {OUTPUT_DIR}")
    print(f"🎤 Speaker WAV existe: {SPEAKER_WAV_PATH.exists()}")
    print("✅ API lista en http://localhost:8000")
    print("📖 Documentación en http://localhost:8000/docs")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
