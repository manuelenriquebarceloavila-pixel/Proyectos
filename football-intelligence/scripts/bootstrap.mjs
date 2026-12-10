import { randomBytes } from "node:crypto";
import { copyFile, readFile, writeFile } from "node:fs/promises";
import { access } from "node:fs/promises";

const envPath=new URL("../.env",import.meta.url);
const examplePath=new URL("../.env.example",import.meta.url);
try{
 await access(envPath);
 console.log(".env ya existe; no se modificó para proteger tus secretos.");
 process.exit(0);
}catch{}
const example=await readFile(examplePath,"utf8");
const key=randomBytes(48).toString("base64url");
const content=example.replace("APP_ACCESS_KEY=replace-with-a-long-random-private-key",`APP_ACCESS_KEY=${key}`);
await writeFile(envPath,content,{encoding:"utf8",mode:0o600,flag:"wx"});
console.log("Archivo .env creado con una clave privada aleatoria.");
console.log("Guarda el archivo en un lugar seguro. No lo subas a GitHub.");
