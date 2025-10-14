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

        // Use a dummy AudioContext to decode the data first to get its properties
        const initialContext = new (window.AudioContext || window.webkitAudioContext)();
        const decodedAudio = await initialContext.decodeAudioData(audioData.slice(0));
        await initialContext.close();
        onProgress(0.2);

        // Now create the OfflineAudioContext with the correct length and sample rate
        const offlineContext = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)({
            length: decodedAudio.length,
            sampleRate: decodedAudio.sampleRate
        });

        const source = offlineContext.createBufferSource();
        source.buffer = decodedAudio;

        // BiquadFilter to isolate the morse tone frequency
        const bandpass = offlineContext.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = 700; // Standard morse tone frequency
        bandpass.Q.value = 5; // A moderate Q value to capture slight variations

        // Correctly chain the nodes: source -> bandpass -> destination
        source.connect(bandpass);
        bandpass.connect(offlineContext.destination);
        
        source.start(0);
        onProgress(0.3);

        // Start rendering, which will process the audio offline
        const renderedBuffer = await offlineContext.startRendering();
        onProgress(0.5);
        
        const signals = detectSignalsFromBuffer(renderedBuffer, onProgress);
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

function detectSignalsFromBuffer(
  buffer: AudioBuffer,
  onProgress: (progress: number) => void
): Signal[] {
    const signals: Signal[] = [];
    const sampleRate = buffer.sampleRate;
    
    const channelData = buffer.getChannelData(0); // Assuming mono
    let lastSignal: 'on' | 'off' = 'off';
    let signalStartTime = 0;

    const CHUNK_SIZE = 256;
    const totalChunks = Math.floor(channelData.length / CHUNK_SIZE);
    
    for (let i = 0; i < totalChunks; i++) {
        const chunkStart = i * CHUNK_SIZE;
        const chunkEnd = chunkStart + CHUNK_SIZE;
        const chunk = channelData.slice(chunkStart, chunkEnd);

        let sumOfSquares = 0;
        for (let j = 0; j < chunk.length; j++) {
            sumOfSquares += chunk[j] * chunk[j];
        }
        const rms = Math.sqrt(sumOfSquares / chunk.length);
        const levelDb = 20 * Math.log10(rms || 1e-9); // Use a small floor to avoid log(0)
        
        const currentSignal: 'on' | 'off' = levelDb > MIN_SIGNAL_DB ? 'on' : 'off';
        const currentTime = chunkStart / sampleRate;

        if (currentSignal !== lastSignal) {
            const signalDuration = currentTime - signalStartTime;
            // Ignore very short glitches
            if (signalDuration > 0.015) { 
                 signals.push({ type: lastSignal, duration: signalDuration });
            }
            lastSignal = currentSignal;
            signalStartTime = currentTime;
        }
        
        if (i % 100 === 0) {
            // Update progress during this long-running loop
            onProgress(0.5 + (i/totalChunks) * 0.3); // Progress from 50% to 80%
        }
    }

    // Add the final signal at the end of the audio file
    const finalTime = channelData.length / sampleRate;
    const finalDuration = finalTime - signalStartTime;
    if (finalDuration > 0.015) {
      signals.push({ type: lastSignal, duration: finalDuration });
    }

    // Clean up the first signal if it's 'off', as it's just leading silence.
    if (signals.length > 0 && signals[0].type === 'off') {
        signals.shift();
    }

    return signals;
}


function signalsToMorse(signals: Signal[]): string {
  let morseString = '';
  const onSignals = signals.filter(s => s.type === 'on');
  
  if (onSignals.length === 0) {
      return '';
  }

  // Find the shortest 'on' signal duration to act as the base unit (dit)
  const sortedOnDurations = onSignals.map(s => s.duration).sort((a, b) => a - b);
  const ditLength = sortedOnDurations[0];
  
  if (ditLength < 0.02) { // Guard against impossibly short dits from noise
      const moreReasonableDit = sortedOnDurations.find(d => d > 0.02);
      if (!moreReasonableDit) return ''; // Can't establish a base unit
  }

  const dashThreshold = ditLength * DASH_TO_DIT_RATIO;
  const charSpaceThreshold = ditLength * CHAR_SPACE_TO_DIT_RATIO;
  const wordSpaceThreshold = ditLength * WORD_SPACE_TO_DIT_RATIO;
  
  for (let i = 0; i < signals.length; i++) {
    const signal = signals[i];

    if (signal.type === 'on') {
      morseString += signal.duration < dashThreshold ? '.' : '-';
    } else { // 'off' signal - this is a space
      const prevSignal = i > 0 ? signals[i-1] : null;
      const nextSignal = i < signals.length - 1 ? signals[i+1] : null;

      // Only consider spaces that are between two 'on' signals
      if (prevSignal && prevSignal.type === 'on' && nextSignal && nextSignal.type === 'on') {
        if (signal.duration > wordSpaceThreshold) {
          morseString += ' / '; // Word space
        } else if (signal.duration > charSpaceThreshold) {
          morseString += ' '; // Character space
        }
        // Shorter spaces are just separators between dits/dahs within a letter, so we do nothing.
      }
    }
  }

  // Clean up extra spaces that might have been formed.
  return morseString.replace(/\s\s+/g, ' ').trim();
}
