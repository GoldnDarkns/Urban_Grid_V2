/**
 * AI Voice Input Component
 * Beautiful animated voice input with visualizer
 */
import React, { useState, useEffect } from 'react';
import { Mic } from 'lucide-react';

export function AIVoiceInput({
  onStart,
  onStop,
  onTranscript,
  visualizerBars = 48,
  className = ''
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [time, setTime] = useState(0);
  const [barHeights, setBarHeights] = useState([]);
  const [recognition, setRecognition] = useState(null);
  const [transcript, setTranscript] = useState('');

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognitionInstance = new SpeechRecognition();
        recognitionInstance.continuous = true;
        recognitionInstance.interimResults = true;
        recognitionInstance.lang = 'en-US';

        recognitionInstance.onresult = (event) => {
          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }

          const currentTranscript = finalTranscript || interimTranscript;
          setTranscript(currentTranscript);
          
          if (finalTranscript && onTranscript) {
            onTranscript(finalTranscript);
          }
        };

        recognitionInstance.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          if (event.error !== 'no-speech') {
            setIsRecording(false);
          }
        };

        recognitionInstance.onend = () => {
          if (isRecording) {
            // Restart if still recording
            try {
              recognitionInstance.start();
            } catch (e) {
              // Already started
            }
          }
        };

        setRecognition(recognitionInstance);
      }
    }
  }, []);

  // Timer effect
  useEffect(() => {
    let intervalId;

    if (isRecording) {
      intervalId = setInterval(() => {
        setTime((t) => t + 1);
      }, 1000);
    } else {
      setTime(0);
    }

    return () => clearInterval(intervalId);
  }, [isRecording]);

  // Visualizer animation
  useEffect(() => {
    let animationId;

    if (isRecording) {
      const animate = () => {
        setBarHeights(
          Array.from({ length: visualizerBars }, () => 20 + Math.random() * 80)
        );
        animationId = requestAnimationFrame(animate);
      };
      
      // Slower animation
      const intervalId = setInterval(() => {
        setBarHeights(
          Array.from({ length: visualizerBars }, () => 20 + Math.random() * 80)
        );
      }, 100);

      return () => clearInterval(intervalId);
    } else {
      setBarHeights(Array.from({ length: visualizerBars }, () => 4));
    }

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [isRecording, visualizerBars]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleClick = () => {
    if (isRecording) {
      // Stop recording
      setIsRecording(false);
      if (recognition) {
        recognition.stop();
      }
      if (onStop) {
        onStop(time, transcript);
      }
      setTranscript('');
    } else {
      // Start recording
      setIsRecording(true);
      setTranscript('');
      if (recognition) {
        try {
          recognition.start();
        } catch (e) {
          console.error('Failed to start recognition:', e);
        }
      }
      if (onStart) {
        onStart();
      }
    }
  };

  return (
    <div className={`ai-voice-input ${className}`}>
      <div className="voice-input-container">
        {/* Main button */}
        <button
          type="button"
          className={`voice-button ${isRecording ? 'recording' : ''}`}
          onClick={handleClick}
        >
          {isRecording ? (
            <div className="stop-indicator" />
          ) : (
            <Mic className="mic-icon" size={28} />
          )}
        </button>

        {/* Timer */}
        <span className={`voice-timer ${isRecording ? 'active' : ''}`}>
          {formatTime(time)}
        </span>

        {/* Visualizer */}
        <div className="voice-visualizer">
          {barHeights.map((height, i) => (
            <div
              key={i}
              className={`visualizer-bar ${isRecording ? 'active' : ''}`}
              style={{
                height: `${height}%`,
                animationDelay: `${i * 0.02}s`
              }}
            />
          ))}
        </div>

        {/* Status text */}
        <p className="voice-status">
          {isRecording ? (
            transcript ? `"${transcript}"` : 'Listening...'
          ) : (
            'Click to speak'
          )}
        </p>
      </div>

      <style>{`
        .ai-voice-input {
          width: 100%;
          padding: 1rem 0;
        }

        .voice-input-container {
          position: relative;
          max-width: 400px;
          width: 100%;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.75rem;
        }

        .voice-button {
          position: relative;
          width: 72px;
          height: 72px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 212, 255, 0.1);
          border: 2px solid rgba(0, 212, 255, 0.3);
          cursor: pointer;
          transition: all 0.3s ease;
          overflow: hidden;
        }

        .voice-button::before {
          content: '';
          position: absolute;
          inset: -2px;
          border-radius: inherit;
          background: linear-gradient(135deg, #00d4ff, #00ff88, #00d4ff);
          opacity: 0;
          transition: opacity 0.3s ease;
          z-index: -1;
        }

        .voice-button:hover {
          background: rgba(0, 212, 255, 0.15);
          border-color: rgba(0, 212, 255, 0.5);
          transform: scale(1.05);
        }

        .voice-button:hover::before {
          opacity: 0.2;
        }

        .voice-button.recording {
          background: linear-gradient(135deg, rgba(0, 255, 136, 0.2), rgba(0, 212, 255, 0.2));
          border-color: #00ff88;
          animation: pulse-glow 2s ease-in-out infinite;
        }

        .voice-button.recording::before {
          opacity: 0.3;
          animation: rotate-gradient 3s linear infinite;
        }

        @keyframes pulse-glow {
          0%, 100% {
            box-shadow: 0 0 20px rgba(0, 255, 136, 0.3), 0 0 40px rgba(0, 212, 255, 0.2);
          }
          50% {
            box-shadow: 0 0 30px rgba(0, 255, 136, 0.5), 0 0 60px rgba(0, 212, 255, 0.3);
          }
        }

        @keyframes rotate-gradient {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .mic-icon {
          color: #00d4ff;
          transition: color 0.3s ease;
        }

        .voice-button:hover .mic-icon {
          color: #00ff88;
        }

        .stop-indicator {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          background: linear-gradient(135deg, #00ff88, #00d4ff);
          animation: spin-slow 3s linear infinite;
        }

        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .voice-timer {
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          font-size: 1rem;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.3);
          transition: color 0.3s ease;
        }

        .voice-timer.active {
          color: #00ff88;
          text-shadow: 0 0 10px rgba(0, 255, 136, 0.5);
        }

        .voice-visualizer {
          height: 40px;
          width: 280px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 2px;
        }

        .visualizer-bar {
          width: 3px;
          border-radius: 3px;
          background: rgba(255, 255, 255, 0.15);
          transition: height 0.1s ease, background 0.3s ease;
          min-height: 4px;
        }

        .visualizer-bar.active {
          background: linear-gradient(to top, #00d4ff, #00ff88);
          box-shadow: 0 0 8px rgba(0, 255, 136, 0.4);
        }

        .voice-status {
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.5);
          text-align: center;
          min-height: 1.5em;
          max-width: 300px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .voice-status:has(+ .recording) {
          color: #00ff88;
        }
      `}</style>
    </div>
  );
}

export default AIVoiceInput;
