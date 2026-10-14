// Generates the shared password of the password login and its env vars: `npm run hash-password`
// Prints a new random password (to hand to the collaborators), its PASSWORD_LOGIN_HASH and a new SESSION_TOKEN_SECRET.
// Only the hash goes to the .env: the password itself is shown once and is not saved anywhere
import { randomBytes, randomInt } from "node:crypto";
import { hashPassword } from "../helpers/authHelper.js";

const LENGTH = 20;
// Letters and digits without the ones easy to mix up when copying (0/O, 1/l/I)
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

const password = Array.from({ length: LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

console.log("\nSenha compartilhada (repasse aos colaboradores por um canal seguro; ela não fica salva em lugar nenhum):\n");
console.log(`  ${password}`);
console.log("\nAdicione ao .env da API (trocar o SESSION_TOKEN_SECRET derruba todas as sessões abertas):\n");
console.log(`PASSWORD_LOGIN_HASH="${hashPassword(password)}"`);
console.log(`SESSION_TOKEN_SECRET="${randomBytes(48).toString("base64url")}"\n`);
