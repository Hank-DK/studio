const morseCodeMap: { [key: string]: string } = {
  '.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E',
  '..-.': 'F', '--.': 'G', '....': 'H', '..': 'I', '.---': 'J',
  '-.-': 'K', '.-..': 'L', '--': 'M', '-.': 'N', '---': 'O',
  '.--.': 'P', '--.-': 'Q', '.-.': 'R', '...': 'S', '-': 'T',
  '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X', '-.--': 'Y',
  '--..': 'Z', '-----': '0', '.----': '1', '..---': '2',
  '...--': '3', '....-': '4', '.....': '5', '-....': '6',
  '--...': '7', '---..': '8', '----.': '9', '.-.-.-': '.',
  '--..--': ',', '..--..': '?', '-..-.': '/', '-....-': '-',
  '-.--.': '(', '-.--.-': ')', '.--.-.': '@', '...-..-': '$',
  '.-...': '&', '---...': ':', '.-.-.': '+', '-...-': '=',
  '.----.': "'", '.-..-.': '"', '...---...': 'SOS'
};

/**
 * Decodes a morse code string into plaintext.
 * @param morse - The morse code string, with characters separated by spaces and words by '/'.
 * @returns The decoded plaintext string.
 */
export function decodeMorse(morse: string): string {
  // Replace word separators with something unique to handle them after character split
  const wordSeparator = ' / ';
  morse = morse.replace(/(\s*\/+\s*)/g, wordSeparator);

  const words = morse.trim().split(wordSeparator);
  const decodedWords = words.map(word => {
    return word
      .trim()
      .split(' ')
      .map(char => morseCodeMap[char] || '') // Return empty string for unknown codes
      .join('');
  });

  return decodedWords.join(' ');
}
