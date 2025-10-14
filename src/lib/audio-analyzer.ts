/**
 * This is a revised audio analyzer for morse code.
 * It uses OfflineAudioContext for faster, non-real-time analysis and
 * dynamically determines timing units based on the audio signals.
 */

// Timing configuration multiples. The base unit will be determined dynamically.
const DASH_TO_DIT_RATIO = 2.5; // A dash is typically 3x a dit. We'll use a lower threshold to be safe.
const CHAR_SPACE_TO_DIT_RATIO = 2.5; // Space between characters is ~3 dits.
const WORD_SPACE_TO_DIT_RATIO = 5.0; // Space between words is ~7 dits.

const MIN_SIGNAL_DB = -45; // The minimum decibel level to be considered a signal
const TONE_FREQ_HZ = 700; // The expected frequency of the morse tone
const FREQ_TOLERANCE_HZ = 100; // Tolerance for the tone frequency

type Signal = { type: 'on' | 'off'; duration: number };

export function analyzeMorseAudio(
  file: File,
  onProgress: (progress: number) => void
): Promise<string> {
  return new Promise(async (resolve, reject) => {
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const audioData = e.target?.result as ArrayBuffer;
        if (!audioData) {
          return reject(new Error('無法讀取音訊檔案。'));
        }
        onProgress(0.1);

        // Use OfflineAudioContext for non-realtime processing
        const audioContext = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)({
            length: 1, // Will be overridden by decodeAudioData
            sampleRate: 44100 // Standard sample rate
        });
        
        const decodedAudio = await audioContext.decodeAudioData(audioData);
        onProgress(0.2);

        // Update context length to match the audio file
        const offlineContext = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)({
            length: decodedAudio.length,
            sampleRate: decodedAudio.sampleRate
        });

        const source = offlineContext.createBufferSource();
        source.buffer = decodedAudio;

        // BiquadFilter to isolate the morse tone frequency
        const bandpass = offlineContext.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = TONE_FREQ_HZ;
        bandpass.Q.value = 10;

        // Low-pass filter to smooth the signal after detection
        const lowpass = offlineContext.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 10; // Cut off high-frequency noise

        const analyzer = offlineContext.createAnalyser();
        analyzer.fftSize = 2048;
        analyzer.smoothingTimeConstant = 0.8; // Apply some smoothing

        source.connect(bandpass);
        bandpass.connect(analyzer);
        
        // We don't connect to destination, as we don't need to hear it.
        source.start(0);

        // Start rendering, which will process the audio offline
        const renderedBuffer = await offlineContext.startRendering();
        onProgress(0.5);

        const signals = detectSignals(analyzer, renderedBuffer, onProgress);
        if (signals.length === 0) {
            return reject(new Error("在音訊中偵測不到摩斯密碼訊號。請確認檔案內容或調整參數。"));
        }
        onProgress(0.8);

        const morseString = signalsToMorse(signals);
        onProgress(0.9);
        
        resolve(morseString);

      } catch (err) {
        reject(new Error('解碼或分析音訊失敗。檔案可能已損壞或格式不受支援。'));
      } finally {
        onProgress(1);
      }
    };
    reader.onerror = () => reject(new Error('讀取檔案時發生錯誤。'));
    reader.readAsArrayBuffer(file);
  });
}

function detectSignals(
  analyzer: AnalyserNode,
  buffer: AudioBuffer,
  onProgress: (progress: number) => void
): Signal[] {
    const signals: Signal[] = [];
    const sampleRate = buffer.sampleRate;
    const data = new Float32Array(analyzer.fftSize);
    
    // We can't get frequency data from an offline context directly in a loop.
    // A common workaround is to process the envelope of the signal.
    // The previous implementation was flawed. Here's a better approach:
    
    const channelData = buffer.getChannelData(0); // Assuming mono
    let lastSignal: 'on' | 'off' = 'off';
    let signalStartTime = 0;

    const CHUNK_SIZE = 512;
    const totalChunks = Math.floor(channelData.length / CHUNK_SIZE);
    
    for (let i = 0; i < totalChunks; i++) {
        const chunk = channelData.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        const maxAmp = chunk.reduce((max, val) => Math.max(max, Math.abs(val)), 0);
        
        // A very simplified dB calculation
        const levelDb = 20 * Math.log10(maxAmp);
        
        const currentSignal: 'on' | 'off' = levelDb > MIN_SIGNAL_DB ? 'on' : 'off';
        const currentTime = (i * CHUNK_SIZE) / sampleRate;

        if (currentSignal !== lastSignal) {
            const signalDuration = currentTime - signalStartTime;
            if (signalDuration > 0.02) { // Ignore very short glitches
                 signals.push({ type: lastSignal, duration: signalDuration });
            }
            lastSignal = currentSignal;
            signalStartTime = currentTime;
        }
        
        if (i % 100 === 0) {
            onProgress(0.5 + (i/totalChunks) * 0.3); // Progress from 50% to 80%
        }
    }

    // Add the final signal
    const finalTime = channelData.length / sampleRate;
    signals.push({ type: lastSignal, duration: finalTime - signalStartTime });

    return signals.filter(s => s.duration > 0.02); // Clean up tiny signals
}


function signalsToMorse(signals: Signal[]): string {
  let morseString = '';
  const onSignals = signals.filter(s => s.type === 'on');
  const offSignals = signals.filter(s => s.type === 'off' && s.duration > 0.05);

  if (onSignals.length === 0) {
      return '';
  }

  // Determine the dit length - it should be the shortest "on" signal
  const ditLength = onSignals.reduce((min, s) => Math.min(min, s.duration), onSignals[0].duration);

  const dashThreshold = ditLength * DASH_TO_DIT_RATIO;
  const charSpaceThreshold = ditLength * CHAR_SPACE_TO_DIT_RATIO;
  const wordSpaceThreshold = ditLength * WORD_SPACE_TO_DIT_RATIO;
  
  for (const signal of signals) {
    if (signal.type === 'on') {
      morseString += signal.duration < dashThreshold ? '.' : '-';
    } else { // 'off' signal
      if (signal.duration > wordSpaceThreshold) {
        morseString += ' / ';
      } else if (signal.duration > charSpaceThreshold) {
        morseString += ' ';
      }
      // Shorter spaces are just separators between dits/dahs within a letter, so we do nothing.
    }
  }

  // Clean up extra spaces
  return morseString.replace(/\s\s+/g, ' ').trim();
}
