/* Compatibilidade: clientes antigos chamam /api/presence;
   o handler real (memória, sem Blob) é o de online.js. */
export { default } from './online.js';
