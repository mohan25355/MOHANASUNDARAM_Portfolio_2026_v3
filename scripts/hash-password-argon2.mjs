#!/usr/bin/env node
/**
 * Secure Argon2id password hash generator.
 * Prompts for password input without displaying characters and prints ONLY the resulting hash.
 * Never logs or stores the plaintext password.
 */
import argon2 from 'argon2';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 MiB
  timeCost: 3,       // 3 iterations
  parallelism: 1,
  hashLength: 32,
};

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

    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          cleanup();
          stderr.write('\n');
          resolve(input);
          return;
        }
        if (char === '\u0003') {
          cleanup();
          stderr.write('\nCancelled.\n');
          process.exit(130);
        }
        if (char === '\u007f' || char === '\b') {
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
  const password = await readHiddenLine('Enter password (characters hidden): ');

  if (!password || password.length < 8) {
    process.stderr.write('Error: Password must be at least 8 characters long.\n');
    process.exit(1);
  }

  if (process.stdin.isTTY) {
    const confirm = await readHiddenLine('Confirm password (characters hidden): ');
    if (password !== confirm) {
      process.stderr.write('Error: Passwords do not match.\n');
      process.exit(1);
    }
  }

  const hash = await argon2.hash(password, ARGON2_OPTIONS);
  process.stdout.write(`${hash}\n`);
}

main().catch(() => {
  process.stderr.write('Error: Failed to generate Argon2id hash.\n');
  process.exit(1);
});
