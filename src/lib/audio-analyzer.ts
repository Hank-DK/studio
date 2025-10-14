/**
 * This is a simplified audio analyzer for morse code.
 * It makes several assumptions and may not work for all audio files.
 * - Assumes a clean signal with a consistent tone.
 * - Assumes a relatively standard timing for dits, dahs, and spaces.
 */

// Basic timing configuration (in seconds). These may need tweaking.
const DIT_THRESHOLD = 0.15; // Max length of a dit
const CHARACTER_SPACE_THRESHOLD = 0.4; // Max length of a space between dits/dahs
const WORD_SPACE_THRESHOLD = 0.8; // Min length of a space between words

const MIN_SIGNAL_DB = -50; // The minimum decibel level to be considered a signal
const TONE_FREQ_HZ = 700; // The expected frequency of the morse tone
const FREQ_TOLERANCE_HZ = 50; // Tolerance for the tone frequency

type Signal = { type: 'on' | 'off'; duration: number };

export function analyzeMorseAudio(
  file: File,
  onProgress: (progress: number) => void
): Promise<string> {
  return new Promise(async (resolve, reject) => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const audioData = e.target?.result as ArrayBuffer;
        if (!audioData) {
          return reject(new Error('Failed to read audio file.'));
        }
        onProgress(0.1);
        
        const decodedAudio = await audioContext.decodeAudioData(audioData);
        onProgress(0.2);

        const source = audioContext.createBufferSource();
        source.buffer = decodedAudio;

        const analyzer = audioContext.createAnalyser();
        analyzer.fftSize = 2048;
        analyzer.smoothingTimeConstant = 0;

        // BiquadFilter to isolate the morse tone frequency
        const bandpass = audioContext.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = TONE_FREQ_HZ;
        bandpass.Q.value = 10; // A narrow band

        source.connect(bandpass);
        bandpass.connect(analyzer);
        // We don't connect to destination, as we don't need to hear it.

        source.start(0);

        const signals = await detectSignals(analyzer, decodedAudio.duration, audioContext.sampleRate, onProgress);
        onProgress(0.8);

        const morseString = signalsToMorse(signals);
        onProgress(0.9);
        
        resolve(morseString);

      } catch (err) {
        reject(new Error('Failed to decode or analyze audio. The file might be corrupted or in an unsupported format.'));
      } finally {
        audioContext.close();
        onProgress(1);
      }
    };
    reader.onerror = () => reject(new Error('Error reading the file.'));
    reader.readAsArrayBuffer(file);
  });
}

async function detectSignals(
  analyzer: AnalyserNode,
  duration: number,
  sampleRate: number,
  onProgress: (progress: number) => void
): Promise<Signal[]> {
    const signals: Signal[] = [];
    let lastSignal: 'on' | 'off' = 'off';
    let signalStartTime = 0;
    
    // We check the audio in small chunks
    const timeResolution = 0.01; // seconds
    const totalSteps = duration / timeResolution;

    const frequencyData = new Uint8Array(analyzer.frequencyBinCount);
    const timeData = new Float32Array(analyzer.fftSize);

    // Calculate the target bin for our frequency
    const targetBin = Math.round(TONE_FREQ_HZ * analyzer.fftSize / sampleRate);
    const binTolerance = Math.round(FREQ_TOLERANCE_HZ * analyzer.fftSize / sampleRate);

    for (let i = 0; i < totalSteps; i++) {
        const currentTime = i * timeResolution;
        
        // This is a simplified way to get data at a specific time.
        // A real implementation would process a continuous stream.
        // Here we're just "sampling" the analyzer's state.
        await new Promise(res => setTimeout(res, timeResolution * 900)); // slow down to allow analysis
        analyzer.getFloatTimeDomainData(timeData); // needed for some browsers to push data
        analyzer.getByteFrequencyData(frequencyData);

        // Check the energy around our target frequency
        let signalEnergy = 0;
        for (let j = targetBin - binTolerance; j <= targetBin + binTolerance; j++) {
            signalEnergy = Math.max(signalEnergy, frequencyData[j]);
        }
        
        // Convert from 0-255 scale to dBFS
        const levelDb = (signalEnergy / 255) * (analyzer.maxDecibels - analyzer.minDecibels) + analyzer.minDecibels;

        const currentSignal: 'on' | 'off' = levelDb > MIN_SIGNAL_DB ? 'on' : 'off';

        if (currentSignal !== lastSignal) {
            const signalDuration = currentTime - signalStartTime;
            if (signalDuration > 0.01) { // Ignore very short glitches
                 signals.push({ type: lastSignal, duration: signalDuration });
            }
            lastSignal = currentSignal;
            signalStartTime = currentTime;
        }

        if (i % 10 === 0) {
            onProgress(0.2 + (i/totalSteps) * 0.6); // Progress from 20% to 80%
        }
    }

    // Add the final signal
    signals.push({ type: lastSignal, duration: duration - signalStartTime });

    return signals.filter(s => s.duration > 0.02); // Clean up tiny signals
}


function signalsToMorse(signals: Signal[]): string {
  let morseString = '';
  
  for (const signal of signals) {
    if (signal.type === 'on') {
      morseString += signal.duration < DIT_THRESHOLD ? '.' : '-';
    } else { // 'off' signal
      if (signal.duration > WORD_SPACE_THRESHOLD) {
        morseString += ' / ';
      } else if (signal.duration > CHARACTER_SPACE_THRESHOLD) {
        morseString += ' ';
      }
      // Shorter spaces are just separators between dits/dahs within a letter, so we do nothing.
    }
  }

  // Clean up extra spaces
  return morseString.replace(/\s\s+/g, ' ').trim();
}
