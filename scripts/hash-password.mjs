#!/usr/bin/env node
/**
 * Secure bcrypt password hash generator.
 * Reads password from TTY without echoing (or from piped stdin) and prints ONLY the hash to stdout.
 * Never logs or stores the plaintext password.
 */
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 12;

function readHiddenLine(promptText) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const stderr = process.stderr;

    if (!stdin.isTTY) {
      let data = '';
      stdin.setEncoding('utf8');
      stdin.on('data', (chunk) => {
        data += chunk;
      });
      stdin.on('end', () => {
        const line = data.split(/\r?\n/)[0] || '';
        resolve(line);
      });
      stdin.on('error', reject);
      return;
    }

    stderr.write(promptText);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let input = '';

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
    };

    const onData = (ch) => {
      for (const char of ch) {
        if (char === '\r' || char === '\n') {
          cleanup();
          stderr.write('\n');
          resolve(input);
          return;
        }
        if (char === '\u0003') {
          // Ctrl+C
          cleanup();
          stderr.write('\nCancelled.\n');
          process.exit(130);
        }
        if (char === '\u007f' || char === '\b') {
          // Backspace
          if (input.length > 0) {
            input = input.slice(0, -1);
          }
        } else if (char >= ' ') {
          input += char;
        }
      }
    };

    stdin.on('data', onData);
  });
}

async function main() {
  const password = await readHiddenLine('Enter admin password (input hidden): ');

  if (!password || password.length < 8) {
    process.stderr.write('Error: Password must be at least 8 characters long.\n');
    process.exit(1);
  }

  if (process.stdin.isTTY) {
    const confirm = await readHiddenLine('Confirm admin password (input hidden): ');
    if (password !== confirm) {
      process.stderr.write('Error: Passwords do not match.\n');
      process.exit(1);
    }
  }

  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  process.stdout.write(`${hash}\n`);
}

main().catch(() => {
  process.stderr.write('Error: Failed to generate password hash.\n');
  process.exit(1);
});
